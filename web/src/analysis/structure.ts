import type { BandTargets } from "../rubrics/ageBands";
import type { Issue, Paragraph } from "./types";
import { CONCLUSION_MARKERS, EXAMPLE_MARKERS, STOPWORDS, TRANSITIONS } from "./wordlists";

export interface StructureFeatures {
  transitions: number;
  distinctTransitions: number;
  hasIntro: boolean;
  hasConclusion: boolean;
  exampleMarkers: number;
  /** 0..1 — how much the body/conclusion's key words overlap with the opening paragraph's. */
  topicConsistency: number;
  issues: Issue[];
}

const countPhrases = (lower: string, phrases: string[]) =>
  phrases.reduce((n, p) => n + (lower.match(new RegExp(`\\b${p}\\b`, "g"))?.length ?? 0), 0);

const contentWords = (text: string) =>
  new Set(
    (text.toLowerCase().match(/[a-z]{4,}/g) ?? [])
      .filter((w) => !STOPWORDS.has(w))
      .map((w) => w.replace(/(ing|ed|es|s)$/, "")),
  );

export function analyzeStructure(text: string, paragraphs: Paragraph[], band: BandTargets): StructureFeatures {
  const lower = text.toLowerCase();
  const issues: Issue[] = [];
  const transitions = countPhrases(lower, TRANSITIONS);
  const distinctTransitions = TRANSITIONS.filter((t) => new RegExp(`\\b${t}\\b`).test(lower)).length;
  const exampleMarkers = countPhrases(lower, EXAMPLE_MARKERS);

  const first = paragraphs[0];
  const last = paragraphs[paragraphs.length - 1];
  // An introduction is a short-ish opening paragraph that is followed by at least one more paragraph.
  const hasIntro = paragraphs.length >= 2 && first.sentences.length >= 1;
  const lastLower = last?.text.toLowerCase() ?? "";
  const hasConclusion =
    paragraphs.length >= 3 && (CONCLUSION_MARKERS.some((m) => lastLower.includes(m)) || last.sentences.length <= 4);

  let topicConsistency = 1;
  if (paragraphs.length >= 2) {
    // Topic = the intro's key words plus the essay's most frequent content words.
    const topic = contentWords(first.text);
    const freq = new Map<string, number>();
    for (const p of paragraphs) for (const w of contentWords(p.text)) freq.set(w, (freq.get(w) ?? 0) + 1);
    [...freq.entries()]
      .filter(([, n]) => n >= 2)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .forEach(([w]) => topic.add(w));
    const rest = paragraphs.slice(1);
    const scores = rest.map((p) => {
      const w = contentWords(p.text);
      if (topic.size === 0 || w.size === 0) return 0;
      let shared = 0;
      for (const x of w) if (topic.has(x)) shared++;
      return Math.min(1, shared / 2); // two shared key words is enough to count as on-topic
    });
    topicConsistency = scores.reduce((a, b) => a + b, 0) / scores.length;
  }

  if (paragraphs.length === 1 && text.split(/\s+/).length > band.minWords * 0.6) {
    issues.push({
      id: "struct-single-paragraph",
      skill: "organization",
      kind: "singleParagraph",
      start: first.start,
      end: Math.min(first.end, first.start + (first.sentences[0]?.text.length ?? 40)),
      message: band.young
        ? "Your essay is all one big paragraph. Start a new paragraph for each new idea."
        : "The essay is a single block of text. Break it into paragraphs, one main idea each.",
      suggestion: "Use: introduction → body paragraphs → conclusion.",
    });
  }

  // Body paragraphs that are a single sentence are usually underdeveloped.
  paragraphs.slice(1, -1).forEach((p, i) => {
    if (p.sentences.length === 1 && p.sentences[0].words.length < 25) {
      issues.push({
        id: `struct-thin-${i}`,
        skill: "ideas",
        kind: "thinParagraph",
        start: p.start,
        end: p.end,
        message: band.young
          ? "This paragraph only has one sentence. Add a reason or an example."
          : "This body paragraph has only one sentence; develop it with evidence or explanation.",
        suggestion: "Add a supporting detail, an example, and a sentence explaining why it matters.",
      });
    }
  });

  return { transitions, distinctTransitions, hasIntro, hasConclusion, exampleMarkers, topicConsistency, issues };
}
