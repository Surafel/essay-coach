import { useEffect, useRef, useState } from "react";
import { getApiKey } from "../ai/client";
import { prepareImage, type PreparedImage } from "../ai/images";
import { useOnline } from "../hooks";
import type { OcrProgress } from "../ocr/ocr";

const MAX_PAGES = 5;
/** Below this mean Tesseract confidence, warn that many words may be misread. */
const LOW_CONFIDENCE = 70;

type Method = "device" | "ai";

interface Props {
  /** Receives the transcribed essay (and an optional note about how well it could be read). */
  onText: (text: string, note: string) => void;
}

/**
 * Photograph a handwritten or printed essay (one or more pages) and turn it into text.
 * Reading happens on this device by default (free, private, works offline after first use); with an
 * API key saved, the writer can choose Claude instead, which is much better with handwriting.
 */
export function PhotoCapture({ onText }: Props) {
  const [hasKey, setHasKey] = useState(false);
  const [method, setMethod] = useState<Method>("device");
  const [pages, setPages] = useState<PreparedImage[]>([]);
  const [busy, setBusy] = useState<"" | "preparing" | "reading">("");
  const [progress, setProgress] = useState<OcrProgress | null>(null);
  const [error, setError] = useState("");
  const online = useOnline();
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  // Thumbnails use object URLs; release whatever is still shown when the component goes away.
  const pagesRef = useRef(pages);
  pagesRef.current = pages;
  useEffect(() => {
    getApiKey().then((k) => {
      setHasKey(!!k);
      if (k) setMethod("ai"); // AI reads handwriting far better; the writer can still switch
    });
    return () => pagesRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl));
  }, []);

  function onPicked(e: React.ChangeEvent<HTMLInputElement>) {
    void addFiles(e.target.files).finally(() => {
      e.target.value = ""; // allow picking the same photo again
    });
  }

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    setBusy("preparing");
    try {
      const room = MAX_PAGES - pages.length;
      const chosen = [...files].filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
      if (chosen.length > room) setError(`Up to ${MAX_PAGES} pages at a time; extra photos were skipped.`);
      const prepared = await Promise.all(chosen.slice(0, room).map(prepareImage));
      setPages((p) => [...p, ...prepared]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  }

  function removePage(i: number) {
    setPages((p) => {
      URL.revokeObjectURL(p[i].previewUrl);
      return p.filter((_, k) => k !== i);
    });
  }

  async function readOnDevice(): Promise<{ text: string; note: string }> {
    const { recognize } = await import("../ocr/ocr");
    const result = await recognize(
      pages.map((p) => p.file),
      setProgress,
    );
    if (!result.text.trim()) {
      throw new Error("No writing could be read from these photos. Try a flatter, brighter, sharper photo.");
    }
    const note =
      result.confidence < LOW_CONFIDENCE
        ? "Many words may have been misread. On-device reading works best with printed or very neat writing, so check every line carefully" +
          (hasKey ? ", or switch to AI reading, which handles handwriting much better." : ".")
        : "Read on this device. Check for misread words, especially in handwriting.";
    return { text: result.text, note };
  }

  async function readWithAi(): Promise<{ text: string; note: string }> {
    const key = await getApiKey();
    if (!key) throw new Error("Add your Anthropic API key in Settings to use AI reading.");
    const { transcribeWithKey } = await import("../ai/browser");
    const result = await transcribeWithKey(key, pages);
    if (result.legibility === "no_writing" || !result.text.trim()) {
      throw new Error(result.note || "No essay writing was found in these photos.");
    }
    const note = result.legibility === "hard_to_read" ? `Some of the writing was hard to read. ${result.note}`.trim() : result.note;
    return { text: result.text, note };
  }

  async function read() {
    setBusy("reading");
    setError("");
    setProgress(null);
    try {
      const { text, note } = method === "ai" ? await readWithAi() : await readOnDevice();
      onText(text.trim(), note);
      pages.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      setPages([]);
    } catch (e) {
      const msg = (e as Error).message;
      setError(
        method === "device" && !navigator.onLine && /fetch|network|load/i.test(msg)
          ? "The on-device reader needs to download once (about 7 MB). Connect to the internet and try again; after that it works offline."
          : msg,
      );
    } finally {
      setBusy("");
      setProgress(null);
    }
  }

  const offlineAi = method === "ai" && !online;
  const progressText =
    progress?.stage === "reading"
      ? `Reading page ${progress.page} of ${progress.pages}… ${Math.round(progress.progress * 100)}%`
      : "Getting the on-device reader ready… (first time only: about 7 MB)";

  return (
    <div className="photo-capture stack">
      {/* Real buttons that open visually hidden file inputs: more reliable on mobile browsers than
          labels wrapping display:none inputs. */}
      <input ref={cameraInput} className="sr-only" type="file" accept="image/*" capture="environment" tabIndex={-1} aria-hidden onChange={onPicked} />
      <input ref={galleryInput} className="sr-only" type="file" accept="image/*" multiple tabIndex={-1} aria-hidden onChange={onPicked} />
      <div className="row wrap">
        <button type="button" className="btn btn-small" onClick={() => cameraInput.current?.click()} disabled={!!busy}>
          📷 Take a photo
        </button>
        <button type="button" className="btn btn-small btn-ghost" onClick={() => galleryInput.current?.click()} disabled={!!busy}>
          🖼️ Choose photos
        </button>
        <span className="muted small">Handwritten or printed — one photo per page.</span>
      </div>

      {pages.length > 0 && (
        <div className="card stack photo-pages">
          <div className="thumbs">
            {pages.map((p, i) => (
              <figure key={p.previewUrl} className="thumb">
                <img src={p.previewUrl} alt={`Page ${i + 1}`} />
                <figcaption>
                  Page {i + 1}
                  <button className="btn btn-small btn-ghost" onClick={() => removePage(i)} aria-label={`Remove page ${i + 1}`} disabled={!!busy}>
                    ✕
                  </button>
                </figcaption>
              </figure>
            ))}
          </div>

          {hasKey && (
            <fieldset className="read-method" disabled={!!busy}>
              <legend className="small">How should the writing be read?</legend>
              <label>
                <input type="radio" name="read-method" checked={method === "ai"} onChange={() => setMethod("ai")} />
                <span>
                  <strong>AI (Claude)</strong> — best for handwriting. Sends the photos to Anthropic; uses your API key.
                </span>
              </label>
              <label>
                <input type="radio" name="read-method" checked={method === "device"} onChange={() => setMethod("device")} />
                <span>
                  <strong>On this device</strong> — free and private, works offline. Best for printed or very neat writing.
                </span>
              </label>
            </fieldset>
          )}

          <p className="muted small">
            Make sure each page is flat, well lit and in focus.{" "}
            {method === "device"
              ? "The photos stay on this device."
              : "Your spelling and mistakes are kept exactly as written so the feedback is accurate."}
          </p>
          <button className="btn btn-primary" onClick={read} disabled={!!busy || offlineAi}>
            {busy === "reading"
              ? "Reading your writing…"
              : method === "ai"
                ? `Read my writing (sends ${pages.length} photo${pages.length > 1 ? "s" : ""} to Anthropic)`
                : "Read my writing (on this device)"}
          </button>
          {busy === "reading" && method === "device" && (
            <p className="muted small" role="status">{progressText}</p>
          )}
          {offlineAi && <p className="muted small">You're offline. Choose “On this device”, or connect to the internet.</p>}
          {!hasKey && (
            <p className="muted small">
              Tip: for messy handwriting, <a href="#/settings">add an Anthropic API key in Settings</a> to use AI reading.
            </p>
          )}
        </div>
      )}

      {busy === "preparing" && <p className="muted small">Preparing photos…</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
