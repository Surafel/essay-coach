import { SKILLS, type Skill } from "../../../shared/types";
import type { BandTargets } from "../rubrics/ageBands";
import type { Issue, Metrics } from "./types";

/** 0 at lo, 1 at hi, linear in between (works for lo > hi too). */
export const ramp = (x: number, lo: number, hi: number) =>
  Math.max(0, Math.min(1, (x - lo) / (hi - lo)));

/** 1 inside [a,b], falling linearly to 0 at `tol` outside the range. */
export const inRange = (x: number, [a, b]: [number, number], tol: number) =>
  x < a ? ramp(x, a - tol, a) : x > b ? ramp(x, b + tol, b) : 1;

const toScore = (q: number) => Math.max(1, Math.min(4, Math.round(1 + 3 * q)));

interface Part {
  weight: number;
  q: number;
  /** Advice shown when this part drags the score down. */
  tip: (young: boolean) => string;
}

export interface SkillResult {
  score: number;
  /** Advice for the weakest parts, worst first. */
  tips: string[];
}

export function scoreEssay(m: Metrics, issues: Issue[], band: BandTargets): Record<Skill, SkillResult> {
  const per = (skill: Skill, kinds?: string[]) =>
    issues.filter((i) => i.skill === skill && (!kinds || kinds.includes(i.kind))).length;
  const sentences = Math.max(1, m.sentences);
  const thin = issues.filter((i) => i.kind === "thinParagraph").length;

  const parts: Record<Skill, Part[]> = {
    ideas: [
      {
        weight: 0.45,
        q: 0.75 * ramp(m.words, band.minWords * 0.4, band.minWords) + 0.25 * ramp(m.words, band.minWords, band.goodWords),
        tip: (y) =>
          y
            ? `Write more! Aim for at least ${band.minWords} words so you can explain your ideas.`
            : `Develop your ideas further — aim for ${band.minWords}–${band.goodWords}+ words.`,
      },
      {
        weight: 0.3,
        q: Math.min(1, m.exampleMarkers / Math.max(2, band.paragraphs - 2)) * (thin ? 0.6 : 1),
        tip: (y) =>
          y
            ? "Give reasons and examples. Use words like 'because' and 'for example'."
            : "Support each main point with evidence, examples or reasoning.",
      },
      {
        weight: 0.25,
        q: m.topicConsistency,
        tip: (y) =>
          y
            ? "Make sure every paragraph talks about your main topic."
            : "Some paragraphs drift from the topic set out in your introduction — link them back.",
      },
    ],
    organization: [
      {
        weight: 0.3,
        q: Math.min(1, m.paragraphs / band.paragraphs),
        tip: (y) =>
          y
            ? `Split your writing into about ${band.paragraphs} paragraphs: a beginning, middle and end.`
            : `Organize the essay into around ${band.paragraphs} paragraphs, one main idea per paragraph.`,
      },
      {
        weight: 0.15,
        q: m.hasIntro ? 1 : 0,
        tip: (y) =>
          y ? "Start with an opening paragraph that tells the reader your topic." : "Add a clear introduction with a thesis statement.",
      },
      {
        weight: 0.2,
        q: m.hasConclusion ? 1 : 0,
        tip: (y) =>
          y ? "Finish with an ending paragraph that sums up your ideas." : "Add a conclusion that draws your argument together.",
      },
      {
        weight: 0.35,
        q: ramp(m.transitionRate, 0, band.transitionRate),
        tip: (y) =>
          y
            ? "Use linking words like 'first', 'next', 'also' and 'finally' to connect ideas."
            : "Use more transitions (however, therefore, in addition) to connect sentences and paragraphs.",
      },
    ],
    fluency: [
      {
        weight: 0.3,
        q: inRange(m.avgSentenceLen, band.sentenceLen, 7),
        tip: (y) =>
          m.avgSentenceLen > band.sentenceLen[1]
            ? y
              ? "Your sentences are quite long. Try breaking some into shorter ones."
              : "Average sentence length is high; split long sentences for clarity."
            : y
              ? "Try joining some short sentences with 'and', 'but' or 'because'."
              : "Many sentences are short; combine some to show how ideas relate.",
      },
      {
        weight: 0.25,
        q: ramp(m.sentenceLenStdDev, 2, 6),
        tip: (y) =>
          y ? "Mix short and long sentences to make your writing more interesting." : "Vary sentence length and structure for better rhythm.",
      },
      {
        weight: 0.45,
        q: 1 - Math.min(1, (per("fluency") / sentences) * 2.5),
        tip: (y) =>
          y
            ? "Look at the highlighted sentences and try to make them smoother."
            : "Fix the flagged sentences: passive voice, run-ons and repeated openings.",
      },
    ],
    wordChoice: [
      {
        weight: 0.35,
        q: ramp(m.mattr, band.mattr - 0.15, band.mattr),
        tip: (y) =>
          y ? "Try not to repeat the same words. Use different words that mean the same thing." : "Broaden your vocabulary; several words are repeated often.",
      },
      {
        weight: 0.3,
        q: ramp(m.complexWordRate, band.complexWordRate * 0.3, band.complexWordRate),
        tip: (y) =>
          y ? "Use some exciting, grown-up words to describe things." : "Use more precise, sophisticated vocabulary where it fits.",
      },
      {
        weight: 0.35,
        q: 1 - Math.min(1, m.vagueWordRate * 20 + (per("wordChoice", ["weasel", "adverb", "tooWordy"]) / sentences) * 0.8),
        tip: (y) =>
          y ? "Swap plain words like 'good', 'nice' and 'thing' for more exact ones." : "Replace vague words and weak qualifiers with specific language.",
      },
    ],
    conventions: [
      {
        weight: 1,
        q: 1 - ramp(((m.spellingErrors + m.conventionErrors) / Math.max(1, m.words)) * 100, 0, band.errorTolerance),
        tip: (y) =>
          m.spellingErrors >= m.conventionErrors
            ? y
              ? "Check your spelling. Look at the words highlighted in red."
              : "Proofread for spelling errors."
            : y
              ? "Remember capital letters and full stops."
              : "Proofread for capitalization and punctuation errors.",
      },
    ],
    voice: [
      {
        weight: 0.4,
        q: 1 - Math.min(1, m.passiveRate * 3),
        tip: (y) => (y ? "Say who is doing the action to make your writing lively." : "Prefer active voice to sound more confident and direct."),
      },
      {
        weight: 0.3,
        q: Math.min(1, 0.5 + 0.25 * m.questionsOrExclamations) * (per("voice") ? 0.6 : 1),
        tip: (y) =>
          y
            ? "Talk to your reader — try a question or an exciting sentence, and use your own words instead of sayings."
            : "Engage the reader: vary sentence types and avoid clichés.",
      },
      {
        weight: 0.3,
        q: 1 - Math.min(1, m.vagueWordRate * 15),
        tip: (y) => (y ? "Show your personality with vivid, exact words." : "Use specific, vivid language to give the essay a distinct voice."),
      },
    ],
  };

  // A very short text gives too little evidence for a "strong" rating in anything but conventions.
  const tooShort = m.words < band.minWords * 0.6;

  return Object.fromEntries(
    SKILLS.map((s) => {
      const ps = parts[s];
      const q = ps.reduce((a, p) => a + p.weight * p.q, 0);
      const score = tooShort && s !== "conventions" ? Math.min(3, toScore(q)) : toScore(q);
      const tips = ps
        .filter((p) => p.q < 0.75)
        .sort((a, b) => b.weight * (1 - b.q) - a.weight * (1 - a.q))
        .map((p) => p.tip(band.young));
      return [s, { score, tips }];
    }),
  ) as Record<Skill, SkillResult>;
}
