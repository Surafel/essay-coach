import type { BandTargets } from "../rubrics/ageBands";
import type { Issue, Span } from "./types";
import { mattr, syllables } from "./metrics";
import { STOPWORDS, VAGUE_WORDS } from "./wordlists";

export interface VocabularyFeatures {
  mattr: number;
  complexWordRate: number;
  vagueWordRate: number;
  syllableCount: number;
  issues: Issue[];
}

export function analyzeVocabulary(text: string, words: Span[], band: BandTargets): VocabularyFeatures {
  const tokens = words.map((w) => w.text.toLowerCase());
  const syl = words.map((w) => syllables(w.text));
  const syllableCount = syl.reduce((a, b) => a + b, 0);
  const complex = syl.filter((s) => s >= 3).length;
  const lower = text.toLowerCase();
  const vague = Object.keys(VAGUE_WORDS).reduce(
    (n, w) => n + (lower.match(new RegExp(`\\b${w.replace("_", " ")}\\b`, "g"))?.length ?? 0),
    0,
  );

  // Overused content words: used far more often than you'd expect in an essay of this length.
  const counts = new Map<string, Span[]>();
  words.forEach((w) => {
    const t = w.text.toLowerCase();
    if (t.length < 4 || STOPWORDS.has(t) || t in VAGUE_WORDS) return;
    counts.set(t, [...(counts.get(t) ?? []), w]);
  });
  const limit = Math.max(4, Math.round(words.length / 60));
  const issues: Issue[] = [];
  for (const [word, spans] of counts) {
    if (spans.length <= limit) continue;
    // Highlight only the later uses; the first few are fine.
    spans.slice(limit).forEach((s, i) =>
      issues.push({
        id: `overused-${word}-${i}`,
        skill: "wordChoice",
        kind: "overused",
        start: s.start,
        end: s.end,
        message: band.young
          ? `You've used "${word}" ${spans.length} times. Can you use a different word here?`
          : `"${word}" appears ${spans.length} times; vary your wording or use a synonym or pronoun.`,
        suggestion: "Try a synonym, a pronoun, or restructure the sentence.",
      }),
    );
  }

  return {
    mattr: mattr(tokens),
    complexWordRate: words.length ? complex / words.length : 0,
    vagueWordRate: words.length ? vague / words.length : 0,
    syllableCount,
    issues,
  };
}
