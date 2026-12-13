import { useEffect, useState } from "react";
import { AGE_BANDS, type AgeBand } from "../../../shared/types";
import { analysisWorker } from "../analysis/client";
import { PhotoCapture } from "../components/PhotoCapture";
import { getSetting, saveEssay, setSetting } from "../db/db";
import { navigate } from "../hooks";
import { BANDS } from "../rubrics/ageBands";

const DRAFT_KEY = "essay-coach-draft";

function loadDraft(): { title: string; text: string } {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "") as { title: string; text: string };
  } catch {
    return { title: "", text: "" };
  }
}

export function WritePage() {
  const [ageBand, setAgeBand] = useState<AgeBand>("11-13");
  const [{ title, text }, setDraft] = useState(loadDraft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Set after a photo is transcribed: null = no photo used, "" = no extra note from the AI. */
  const [photoNote, setPhotoNote] = useState<string | null>(null);

  useEffect(() => {
    getSetting<AgeBand>("ageBand", "11-13").then(setAgeBand);
    analysisWorker().warmUp(); // start loading the dictionary while the user types
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ title, text }));
    } catch {
      /* storage unavailable — drafts just won't persist */
    }
  }, [title, text]);

  const words = text.match(/[A-Za-z0-9'’-]+/g)?.length ?? 0;
  const band = BANDS[ageBand];

  async function onFile(file: File) {
    if (!/\.(txt|md)$/i.test(file.name) && file.type !== "text/plain") {
      setError("Please choose a plain text (.txt) file, or paste your essay into the box.");
      return;
    }
    const content = await file.text();
    setDraft({ title: title || file.name.replace(/\.\w+$/, ""), text: content });
    setError(null);
  }

  async function check() {
    setBusy(true);
    setError(null);
    try {
      const evaluation = await analysisWorker().analyze(text, ageBand);
      const id = crypto.randomUUID();
      await saveEssay({
        id,
        title: title.trim() || text.trim().split(/\s+/).slice(0, 6).join(" ") + "…",
        text,
        ageBand,
        createdAt: Date.now(),
        evaluation,
      });
      // Clear the saved draft directly: navigating unmounts this page before the draft-saving
      // effect would run for the emptied state, which left the old essay in the box.
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        /* storage unavailable */
      }
      navigate(`/results/${id}`);
    } catch (e) {
      setError(`Something went wrong while checking your essay. ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="stack">
      <div>
        <h1>Check your essay</h1>
        <p className="muted">
          Get instant feedback on your writing — it's checked right here on your device, even offline.
        </p>
      </div>

      <div className="card stack">
        <label className="field">
          <span>Writer's age</span>
          <div className="segmented" role="radiogroup" aria-label="Writer's age">
            {AGE_BANDS.map((b) => (
              <button
                key={b}
                type="button"
                role="radio"
                aria-checked={ageBand === b}
                className={ageBand === b ? "on" : ""}
                onClick={() => {
                  setAgeBand(b);
                  void setSetting("ageBand", b);
                }}
              >
                {b}
              </button>
            ))}
          </div>
        </label>

        <label className="field">
          <span>Title (optional)</span>
          <input value={title} onChange={(e) => setDraft({ title: e.target.value, text })} placeholder="My essay" />
        </label>

        <div className="field">
          <span>Written on paper?</span>
          <PhotoCapture
            onText={(read, note) => {
              // Append so a second batch of pages doesn't wipe what's already there.
              setDraft((d) => ({ title: d.title, text: d.text.trim() ? `${d.text.trimEnd()}\n\n${read}` : read }));
              setPhotoNote(note);
            }}
          />
        </div>

        {photoNote !== null && (
          <div className="photo-note" role="status">
            <strong>Check the text below matches the writing.</strong> Fix any words the AI read wrongly (marked{" "}
            <code>[?]</code> if it couldn't read them), but leave the writer's own mistakes. Those are what the feedback is for.
            {photoNote && <p className="small">{photoNote}</p>}
          </div>
        )}

        <label className="field">
          <span>Your essay</span>
          <textarea
            className="essay-input"
            value={text}
            onChange={(e) => setDraft({ title, text: e.target.value })}
            placeholder={
              band.young
                ? "Type or paste your writing here. Press Enter twice to start a new paragraph."
                : "Paste or type your essay here. Separate paragraphs with a line break."
            }
            rows={14}
            spellCheck={false}
          />
        </label>

        <div className="row between wrap">
          <span className={`muted ${words < band.minWords ? "warn-text" : ""}`}>
            {words} words · aim for {band.minWords}+ for {band.label.toLowerCase()}
          </span>
          <label className="btn btn-ghost btn-small file-btn">
            Upload .txt
            <input type="file" accept=".txt,.md,text/plain" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
          </label>
        </div>

        {error && <p className="error" role="alert">{error}</p>}

        <button className="btn btn-primary btn-large" disabled={busy || words < 20} onClick={check}>
          {busy ? "Checking…" : "Check my essay"}
        </button>
        {words < 20 && text.length > 0 && <p className="muted small">Write at least 20 words to get feedback.</p>}
      </div>
    </section>
  );
}
