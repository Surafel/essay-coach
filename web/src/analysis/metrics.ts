import type { Paragraph, Sentence, Span } from "./types";

const ABBREVIATIONS = new Set([
  "mr", "mrs", "ms", "dr", "prof", "sr", "jr", "st", "vs", "etc", "e.g", "i.e", "mt", "no",
]);

const WORD_RE = /[A-Za-z][A-Za-z'’-]*|\d+(?:[.,]\d+)*/g;

export function words(text: string, offset = 0): Span[] {
  const out: Span[] = [];
  for (const m of text.matchAll(WORD_RE)) {
    const start = offset + (m.index ?? 0);
    out.push({ start, end: start + m[0].length, text: m[0] });
  }
  return out;
}

/**
 * Splits text into paragraphs and sentences, keeping character offsets.
 * Every non-empty line is a paragraph: pasted essays use either blank lines or single newlines
 * between paragraphs, and both cases are handled by this rule.
 */
export function segment(text: string): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  for (const line of text.matchAll(/[^\n]+/g)) {
    if (line[0].trim().length === 0) continue;
    const start = line.index!;
    const sentences = sentencesIn(line[0], start, paragraphs.length);
    if (sentences.length === 0) continue;
    paragraphs.push({ start, end: start + line[0].length, text: line[0], sentences });
  }
  return paragraphs;
}

function sentencesIn(text: string, offset: number, paragraph: number): Sentence[] {
  const out: Sentence[] = [];
  let start = 0;
  const re = /[.!?]+["'”’)\]]*(?=\s|$)/g;
  for (const m of text.matchAll(re)) {
    const endIdx = m.index! + m[0].length;
    if (m[0].startsWith(".") && m[0].length === 1) {
      const before = text.slice(start, m.index!).match(/([A-Za-z.]+)$/);
      if (before && ABBREVIATIONS.has(before[1].toLowerCase())) continue;
      if (before && /^[A-Z]$/.test(before[1])) continue; // initials like "J. K."
    }
    push(start, endIdx);
    start = endIdx;
  }
  if (start < text.length) push(start, text.length);
  return out;

  function push(s: number, e: number) {
    const raw = text.slice(s, e);
    const lead = raw.length - raw.trimStart().length;
    const trimmed = raw.trim();
    if (!trimmed) return;
    const absStart = offset + s + lead;
    const ws = words(trimmed, absStart);
    if (ws.length === 0) return;
    out.push({ start: absStart, end: absStart + trimmed.length, text: trimmed, words: ws, paragraph });
  }
}

export function syllables(word: string): number {
  let w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/eau/g, "o").replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const groups = w.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

export function fleschKincaidGrade(wordCount: number, sentenceCount: number, syllableCount: number): number {
  if (wordCount === 0 || sentenceCount === 0) return 0;
  return 0.39 * (wordCount / sentenceCount) + 11.8 * (syllableCount / wordCount) - 15.59;
}

/** Moving-average type-token ratio: robust to essay length, unlike plain TTR. */
export function mattr(tokens: string[], window = 50): number {
  if (tokens.length === 0) return 0;
  if (tokens.length <= window) return new Set(tokens).size / tokens.length;
  const counts = new Map<string, number>();
  for (let i = 0; i < window; i++) counts.set(tokens[i], (counts.get(tokens[i]) ?? 0) + 1);
  let total = counts.size / window;
  let n = 1;
  for (let i = window; i < tokens.length; i++) {
    const out = tokens[i - window];
    const c = counts.get(out)! - 1;
    if (c === 0) counts.delete(out);
    else counts.set(out, c);
    counts.set(tokens[i], (counts.get(tokens[i]) ?? 0) + 1);
    total += counts.size / window;
    n++;
  }
  return total / n;
}

export function mean(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}

export function stdDev(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
}
