import { useEffect, useRef, useState } from "react";
import { getApiKey } from "../ai/client";
import { prepareImage, type PreparedImage } from "../ai/images";
import { useOnline } from "../hooks";

const MAX_PAGES = 5;

interface Props {
  /** Receives the transcribed essay (and an optional note about legibility). */
  onText: (text: string, note: string) => void;
}

/**
 * Lets the writer photograph a handwritten or printed essay (one or more pages). The photos are only
 * sent to Anthropic when they press "Read my writing", using the API key from Settings.
 */
export function PhotoCapture({ onText }: Props) {
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const [pages, setPages] = useState<PreparedImage[]>([]);
  const [busy, setBusy] = useState<"" | "preparing" | "reading">("");
  const [error, setError] = useState("");
  const online = useOnline();

  // Thumbnails use object URLs; release whatever is still shown when the component goes away.
  const pagesRef = useRef(pages);
  pagesRef.current = pages;
  useEffect(() => {
    getApiKey().then((k) => setHasKey(!!k));
    return () => pagesRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl));
  }, []);

  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const [needsKey, setNeedsKey] = useState(false);

  /** Opens the camera or photo picker, or explains why it can't (no key saved on this device). */
  function open(input: React.RefObject<HTMLInputElement | null>) {
    setError("");
    if (!hasKey) {
      setNeedsKey(true);
      return;
    }
    input.current?.click();
  }

  function onPicked(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    void addFiles(files).finally(() => {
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

  async function read() {
    setBusy("reading");
    setError("");
    try {
      const key = await getApiKey();
      if (!key) throw new Error("Add your Anthropic API key in Settings to read photos.");
      const { transcribeWithKey } = await import("../ai/browser");
      const result = await transcribeWithKey(key, pages);
      if (result.legibility === "no_writing" || !result.text.trim()) {
        throw new Error(result.note || "No essay writing was found in these photos.");
      }
      const note =
        result.legibility === "hard_to_read"
          ? `Some of the writing was hard to read. ${result.note}`.trim()
          : result.note;
      onText(result.text.trim(), note);
      pages.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      setPages([]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  }

  if (hasKey === null) return null;

  return (
    <div className="photo-capture stack">
      {/* Real buttons that open visually hidden file inputs: more reliable on mobile browsers than
          labels wrapping display:none inputs, and they always respond to a tap. */}
      <input
        ref={cameraInput}
        className="sr-only"
        type="file"
        accept="image/*"
        capture="environment"
        tabIndex={-1}
        aria-hidden
        onChange={onPicked}
      />
      <input ref={galleryInput} className="sr-only" type="file" accept="image/*" multiple tabIndex={-1} aria-hidden onChange={onPicked} />
      <div className="row wrap">
        <button type="button" className="btn btn-small" onClick={() => open(cameraInput)} disabled={!!busy}>
          📷 Take a photo
        </button>
        <button type="button" className="btn btn-small btn-ghost" onClick={() => open(galleryInput)} disabled={!!busy}>
          🖼️ Choose photos
        </button>
        <span className="muted small">Handwritten or printed — one photo per page.</span>
      </div>

      {needsKey ? (
        <div className="photo-note" role="alert">
          <strong>Reading photos needs an Anthropic API key on this device.</strong> Keys are saved per device, so a key
          added on another phone or computer isn't available here. <a href="#/settings">Add your key in Settings →</a>
        </div>
      ) : (
        !hasKey && (
          <p className="muted small">
            Reading photos uses AI. <a href="#/settings">Add your Anthropic API key in Settings</a> to turn it on.
          </p>
        )
      )}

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
          <p className="muted small">
            Make sure each page is flat, well lit and in focus. The photos will be sent to Anthropic's AI (Claude) to
            read the writing. Your spelling and mistakes are kept exactly as written so the feedback is accurate.
          </p>
          <button className="btn btn-primary" onClick={read} disabled={!!busy || !online}>
            {busy === "reading" ? "Reading your writing…" : `Read my writing (sends ${pages.length} photo${pages.length > 1 ? "s" : ""} to Anthropic)`}
          </button>
          {!online && <p className="muted small">You're offline. Connect to the internet to read photos.</p>}
        </div>
      )}

      {busy === "preparing" && <p className="muted small">Preparing photos…</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
