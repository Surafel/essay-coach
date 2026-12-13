import writeGood from "write-good";
import type { Skill } from "../../../shared/types";
import type { BandTargets } from "../rubrics/ageBands";
import type { Issue, Sentence } from "./types";
import { TRANSITIONS, VAGUE_WORDS } from "./wordlists";

type CheckName = "passive" | "weasel" | "adverb" | "tooWordy" | "cliches" | "so" | "thereIs" | "illusion";

const CHECKS: Record<CheckName, { skill: Skill; message: (s: string, young: boolean) => string; suggestion?: string }> = {
  passive: {
    skill: "fluency",
    message: (s, young) =>
      young
        ? `"${s}" hides who did the action. Try saying who did it first.`
        : `"${s}" may be passive voice. Active voice is usually clearer and more direct.`,
    suggestion: "Rewrite so the person or thing doing the action comes first.",
  },
  weasel: {
    skill: "wordChoice",
    message: (s, young) =>
      young ? `"${s}" doesn't add much. Can you use a stronger word?` : `"${s}" is a weak or vague qualifier.`,
    suggestion: "Remove it, or replace it with a precise word or a specific detail.",
  },
  adverb: {
    skill: "wordChoice",
    message: (s, young) =>
      young ? `"${s}" — could a stronger verb do this job?` : `The adverb "${s}" can weaken the sentence.`,
    suggestion: "Try a stronger verb instead (e.g. 'ran quickly' → 'sprinted').",
  },
  tooWordy: {
    skill: "wordChoice",
    message: (s) => `"${s}" is wordy. A shorter phrase says the same thing.`,
    suggestion: "Cut or simplify the phrase.",
  },
  cliches: {
    skill: "voice",
    message: (s, young) =>
      young ? `"${s}" is a saying lots of people use. Try your own words!` : `"${s}" is a cliché.`,
    suggestion: "Describe the idea in your own fresh words.",
  },
  so: {
    skill: "fluency",
    message: () => `Starting with "So" adds little meaning here.`,
    suggestion: "Delete 'So' or use a clearer linking word.",
  },
  thereIs: {
    skill: "fluency",
    message: (s) => `"${s}" is a slow way to begin a sentence.`,
    suggestion: "Start with the real subject: 'There are many dogs that bark' → 'Many dogs bark'.",
  },
  illusion: {
    skill: "conventions",
    message: (s) => `"${s}" — the same word appears twice in a row.`,
    suggestion: "Delete the repeated word.",
  },
};

// write-good's dependencies use `while (match = re.exec(text))` without declaring `match`. That works in
// Node's sloppy-mode CommonJS but throws in the browser bundle, which runs in strict mode. Giving the
// global object a `match` property turns those assignments into ordinary property writes.
(globalThis as { match?: unknown }).match ??= null;

const ALL_OFF = Object.fromEntries(
  [...Object.keys(CHECKS), "eprime"].map((k) => [k, false]),
) as Record<string, boolean>;

let counter = 0;
const nextId = (kind: string) => `${kind}-${++counter}`;

/** Transitions are encouraged in essays, so write-good's "wordy"/"adverb" flags on them are dropped. */
const TRANSITION_SET = new Set(TRANSITIONS);
/** write-good's weasel list includes neutral quantifiers ("many", "few"); only flag empty intensifiers. */
const WEASELS = new Set([
  "very", "really", "extremely", "quite", "fairly", "mostly", "largely", "somewhat", "rather",
  "totally", "completely", "basically", "actually", "literally", "pretty", "so", "too", "just",
]);

export function styleIssues(text: string, sentences: Sentence[], band: BandTargets): Issue[] {
  const issues: Issue[] = [];
  for (const name of Object.keys(CHECKS) as CheckName[]) {
    const check = CHECKS[name];
    const found = writeGood(text, { ...ALL_OFF, [name]: true });
    for (const f of found) {
      const s = text.slice(f.index, f.index + f.offset);
      const lower = s.toLowerCase();
      if ((name === "tooWordy" || name === "adverb") && TRANSITION_SET.has(lower)) continue;
      if (name === "weasel" && !WEASELS.has(lower)) continue;
      issues.push({
        id: nextId(name),
        skill: check.skill,
        kind: name,
        start: f.index,
        end: f.index + f.offset,
        message: check.message(s, band.young),
        suggestion: check.suggestion,
      });
    }
  }

  // Run-on / overly long sentences, judged against the age band.
  for (const s of sentences) {
    if (s.words.length > band.maxSentence) {
      issues.push({
        id: nextId("long"),
        skill: "fluency",
        kind: "longSentence",
        start: s.start,
        end: s.end,
        message: band.young
          ? `This sentence has ${s.words.length} words. That's a lot to read in one go!`
          : `This sentence is ${s.words.length} words long, which may be hard to follow.`,
        suggestion: "Split it into two or three sentences, or cut unnecessary words.",
      });
    }
  }

  // Repeated sentence openers (three or more consecutive sentences starting with the same word).
  for (let i = 2; i < sentences.length; i++) {
    const first = (k: number) => sentences[k].words[0]?.text.toLowerCase();
    if (first(i) && first(i) === first(i - 1) && first(i) === first(i - 2)) {
      const w = sentences[i].words[0];
      issues.push({
        id: nextId("starts"),
        skill: "fluency",
        kind: "repeatedStart",
        start: w.start,
        end: w.end,
        message: band.young
          ? `Three sentences in a row start with "${w.text}". Mix up how your sentences begin.`
          : `Several consecutive sentences open with "${w.text}". Vary your sentence openings.`,
        suggestion: "Begin with a time phrase, a describing word, or a linking word instead.",
      });
    }
  }

  // Vague words with stronger alternatives.
  const lower = text.toLowerCase();
  for (const [word, alts] of Object.entries(VAGUE_WORDS)) {
    const needle = word.replace("_", " ");
    const re = new RegExp(`\\b${needle}\\b`, "g");
    for (const m of lower.matchAll(re)) {
      issues.push({
        id: nextId("vague"),
        skill: "wordChoice",
        kind: "vagueWord",
        start: m.index!,
        end: m.index! + needle.length,
        message: band.young
          ? `"${text.slice(m.index!, m.index! + needle.length)}" is a bit plain. Can you pick a more exact word?`
          : `"${text.slice(m.index!, m.index! + needle.length)}" is vague.`,
        suggestion: alts[0].startsWith("(") ? alts[0].slice(1, -1) : `Try: ${alts.join(", ")}`,
      });
    }
  }
  return dedupe(issues);
}

/** write-good and the vague-word list can flag the same span (e.g. "very"); keep the first. */
function dedupe(issues: Issue[]): Issue[] {
  const seen = new Set<string>();
  return issues.filter((i) => {
    const key = `${i.start}:${i.end}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
