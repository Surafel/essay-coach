// On-device text recognition (Tesseract.js). Loaded lazily: the engine (~4 MB) and English model
// (~3 MB) are only downloaded the first time someone reads a photo, then cached for offline use.
import { createWorker, OEM } from "tesseract.js";

export interface OcrProgress {
  stage: "loading" | "reading";
  page: number;
  pages: number;
  /** 0–1 within the current stage/page. */
  progress: number;
}

export interface OcrResult {
  text: string;
  /** Mean word confidence across pages, 0–100. */
  confidence: number;
}

const ASSETS = `${import.meta.env.BASE_URL}tesseract`;
/** Tesseract reads best when letters are ~20–40px tall; phone photos of a page need little or no scaling. */
const MAX_EDGE = 2400;

/**
 * Applies the camera's rotation and caps the size; nothing else. Benchmarks showed that greyscale
 * tricks and contrast stretching made recognition worse, while Tesseract's own adaptive (Sauvola)
 * thresholding copes with shadows, pencil and ruled paper (see THRESHOLDING below).
 */
async function preprocess(file: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

/**
 * Tesseract's thresholding_method 2 = Sauvola (local/adaptive). On a test page with a shadow across it,
 * word recall went from 2% with the default global (Otsu) method to 99%, with no loss on clean pages.
 */
const THRESHOLDING = "2";

/**
 * Turns Tesseract's line-by-line output into essay paragraphs: lines that only wrapped at the page
 * edge are joined, words split with a hyphen across lines are rejoined, blank lines stay paragraph breaks.
 */
export function linesToParagraphs(raw: string): string {
  return raw
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((para) =>
      para
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .reduce((acc, line) => (acc.endsWith("-") && /^[a-z]/.test(line) ? acc.slice(0, -1) + line : acc ? `${acc} ${line}` : line), ""),
    )
    .filter(Boolean)
    .join("\n\n");
}

interface OcrLine {
  text: string;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

/**
 * Tesseract's plain-text output loses the blank lines between paragraphs on handwritten pages, so
 * rebuild them from geometry: a gap between lines clearly bigger than the usual line spacing, or an
 * indented first line, starts a new paragraph.
 */
export function withParagraphBreaks(lines: OcrLine[]): string {
  const kept = lines.filter((l) => l.text.trim());
  if (kept.length < 2) return kept.map((l) => l.text.trim()).join("\n");
  const steps = kept.slice(1).map((l, i) => l.bbox.y0 - kept[i].bbox.y0).filter((d) => d > 0);
  const typical = [...steps].sort((a, b) => a - b)[Math.floor(steps.length / 2)] || 1;
  const left = Math.min(...kept.map((l) => l.bbox.x0));
  const width = Math.max(...kept.map((l) => l.bbox.x1)) - left || 1;
  return kept
    .map((l, i) => {
      if (i === 0) return l.text.trim();
      const gap = l.bbox.y0 - kept[i - 1].bbox.y0;
      const indented = l.bbox.x0 - left > width * 0.04;
      return (gap > typical * 1.5 || indented ? "\n\n" : "\n") + l.text.trim();
    })
    .join("");
}

/** Fixes OCR artefacts that would otherwise look like the writer's mistakes. */
function cleanUp(text: string): string {
  return text
    .replace(/(^|\s)\|(?=\s)/g, "$1I") // a lone "|" is almost always the word "I"
    .replace(/(^|\s)[~=_—–|\\/]+(?=\s|$)/gm, "$1") // stray marks from ruled lines and page edges
    .replace(/[ \t]{2,}/g, " ");
}

/** Reads one or more page photos on this device. Nothing is uploaded. */
export async function recognize(files: Blob[], onProgress?: (p: OcrProgress) => void): Promise<OcrResult> {
  let page = 0;
  onProgress?.({ stage: "loading", page: 0, pages: files.length, progress: 0 });
  const worker = await createWorker("eng", OEM.LSTM_ONLY, {
    workerPath: `${ASSETS}/worker.min.js`,
    corePath: `${ASSETS}/core`,
    langPath: `${ASSETS}/lang`,
    workerBlobURL: false,
    logger: (m: { status: string; progress: number }) => {
      if (m.status === "recognizing text") onProgress?.({ stage: "reading", page, pages: files.length, progress: m.progress });
      else onProgress?.({ stage: "loading", page: 0, pages: files.length, progress: m.progress ?? 0 });
    },
  });
  try {
    await worker.setParameters({ thresholding_method: THRESHOLDING });
    const texts: string[] = [];
    const confidences: number[] = [];
    for (const file of files) {
      page++;
      const { data } = await worker.recognize(await preprocess(file), {}, { text: true, blocks: true });
      const lines = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines));
      texts.push(cleanUp(linesToParagraphs(lines.length ? withParagraphBreaks(lines) : data.text)));
      confidences.push(data.confidence);
    }
    return {
      text: texts.filter(Boolean).join("\n\n"),
      confidence: confidences.reduce((a, b) => a + b, 0) / Math.max(1, confidences.length),
    };
  } finally {
    await worker.terminate();
  }
}
