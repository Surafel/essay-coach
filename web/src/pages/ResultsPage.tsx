import { useEffect, useRef, useState } from "react";
import { SKILL_LABELS } from "../../../shared/types";
import { SERVER_AVAILABLE, getApiKey, requestAiReview } from "../ai/client";
import { EssayView } from "../components/EssayView";
import { RubricChart } from "../components/RubricChart";
import { getEssay, saveEssay, type EssayRecord } from "../db/db";
import { useOnline } from "../hooks";
import { BANDS } from "../rubrics/ageBands";

export function ResultsPage({ id }: { id?: string }) {
  const [essay, setEssay] = useState<EssayRecord | null | undefined>(undefined);
  const [aiState, setAiState] = useState<"idle" | "loading" | "error">("idle");
  const [aiError, setAiError] = useState("");
  const [consent, setConsent] = useState(false);
  const [hasKey, setHasKey] = useState(false);
  const online = useOnline();
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    if (id) getEssay(id).then((e) => setEssay(e ?? null));
    getApiKey().then((k) => setHasKey(!!k));
    return () => abort.current?.abort();
  }, [id]);

  if (essay === undefined) return <p className="muted">Loading…</p>;
  if (essay === null) return <p>That essay wasn't found. <a href="#/history">See your essays</a></p>;

  const { evaluation: ev, aiReview: ai } = essay;
  const band = BANDS[essay.ageBand];
  const m = ev.metrics;
  const listed = ev.issues.filter((i) => i.inline === false);

  async function getAiReview() {
    if (!essay) return;
    setAiState("loading");
    setAiError("");
    abort.current = new AbortController();
    try {
      const review = await requestAiReview(essay.text, essay.ageBand, abort.current.signal);
      const updated = { ...essay, aiReview: review, aiReviewedAt: Date.now() };
      await saveEssay(updated);
      setEssay(updated);
      setAiState("idle");
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setAiError((e as Error).message);
      setAiState("error");
    }
  }

  return (
    <section className="stack">
      <div>
        <p className="muted small">{band.label} · {new Date(essay.createdAt).toLocaleString()}</p>
        <h1>{essay.title}</h1>
      </div>

      <div className="card stack">
        <h2>Your scores</h2>
        <RubricChart scores={ev.scores} compare={ai?.scores} estimated={ev.estimated} />
        <dl className="stats">
          <div><dt>Words</dt><dd>{m.words}</dd></div>
          <div><dt>Sentences</dt><dd>{m.sentences}</dd></div>
          <div><dt>Paragraphs</dt><dd>{m.paragraphs}</dd></div>
          <div><dt>Avg. sentence</dt><dd>{m.avgSentenceLen.toFixed(1)} words</dd></div>
          <div><dt>Reading grade</dt><dd>{Math.max(0, m.fkGrade).toFixed(1)}</dd></div>
        </dl>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>⭐ What you did well</h2>
          <ul className="feedback-list">{ev.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
        <div className="card">
          <h2>🎯 What to work on</h2>
          {ev.improvements.length ? (
            <ul className="feedback-list">
              {ev.improvements.map((i) => (
                <li key={i.message}>
                  <span className={`chip chip-${i.skill}`}>{SKILL_LABELS[i.skill]}</span> {i.message}
                </li>
              ))}
            </ul>
          ) : (
            <p>No major weaknesses found. Try the AI review for detailed, personal feedback.</p>
          )}
          <a className="btn btn-primary" href={`#/practice/${essay.id}`}>Practise these skills →</a>
        </div>
      </div>

      <div className="card stack">
        <h2>Your essay</h2>
        <p className="muted small">Tap a highlighted part to see what to fix.</p>
        <EssayView text={essay.text} issues={ev.issues} />
        {listed.length > 0 && (
          <details>
            <summary>{listed.length} more note{listed.length > 1 ? "s" : ""} on longer passages</summary>
            <ul className="feedback-list">
              {listed.map((i) => (
                <li key={i.id}>
                  <span className={`chip chip-${i.skill}`}>{SKILL_LABELS[i.skill]}</span> {i.message}
                  <blockquote className="source small">{essay.text.slice(i.start, i.end)}</blockquote>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      <div className="card stack ai-card">
        <h2>🤖 Full AI feedback</h2>
        {ai ? (
          <>
            <p className="muted small">Reviewed {new Date(essay.aiReviewedAt!).toLocaleString()}</p>
            <p>{ai.summary}</p>
            <h3>Strengths</h3>
            <ul className="feedback-list">{ai.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
            <h3>Improvements</h3>
            <ul className="feedback-list">
              {ai.improvements.map((i, k) => (
                <li key={k}>
                  <span className={`chip chip-${i.skill}`}>{SKILL_LABELS[i.skill]}</span>
                  <blockquote className="source small">{i.quote}</blockquote>
                  <p>{i.explanation}</p>
                  <p className="issue-suggestion">💡 {i.suggestion}</p>
                </li>
              ))}
            </ul>
            <a className="btn" href={`#/practice/${essay.id}`}>Practise with AI exercises →</a>
          </>
        ) : !hasKey && !SERVER_AVAILABLE ? (
          <>
            <p>
              For deeper feedback on ideas, argument and voice, an AI writing coach (Claude) can review this essay. To
              turn it on, add an Anthropic API key in Settings.
            </p>
            <a className="btn" href="#/settings">Add an API key in Settings →</a>
            <p className="muted small">The quick check above works without a key, even offline.</p>
          </>
        ) : (
          <>
            <p>
              The quick check above runs on your device. For deeper feedback on your ideas, argument and voice,
              you can ask an AI writing coach to review this essay.
            </p>
            <label className="consent">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              I understand my essay will be sent over the internet to Anthropic's AI (Claude) for review.
            </label>
            <button
              className="btn btn-primary"
              disabled={!online || !consent || aiState === "loading"}
              onClick={getAiReview}
            >
              {aiState === "loading" ? "Reviewing… (this can take a minute)" : "Get full AI feedback (sends your essay online)"}
            </button>
            {!online && <p className="muted small">You're offline. Connect to the internet to use AI feedback.</p>}
            {aiState === "error" && <p className="error" role="alert">{aiError}</p>}
          </>
        )}
      </div>
    </section>
  );
}
