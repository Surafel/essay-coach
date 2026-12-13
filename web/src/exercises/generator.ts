import { SKILLS, type AgeBand, type AiReview, type Exercise, type Skill } from "../../../shared/types";
import { segment } from "../analysis/metrics";
import type { Evaluation, Issue } from "../analysis/types";
import { BANK } from "./bank";

/** Builds a practice exercise from the writer's own flagged sentence, when the issue type supports it. */
function fromIssue(issue: Issue, sentence: string, young: boolean): Exercise | null {
  const flagged = sentence;
  const base = { id: `essay-${issue.id}`, skill: issue.skill, text: flagged };
  switch (issue.kind) {
    case "longSentence":
      return { ...base, type: "rewrite", title: "Split your long sentence",
        prompt: young ? "This sentence from your essay is very long. Break it into 2 or 3 shorter sentences." : "Rewrite this sentence from your essay as two or three clearer sentences.",
        checklist: ["Is each new sentence complete?", "Did you keep all the important ideas?", "Did you add linking words where needed?"] };
    case "passive":
      return { ...base, type: "fix", title: "Make your sentence active",
        prompt: `Rewrite your sentence so the doer comes first (the flagged part is "${issue.message.match(/"([^"]+)"/)?.[1] ?? "passive"}").`,
        checklist: ["Does the person or thing doing the action come first?", "Is the meaning the same?"] };
    case "vagueWord":
    case "weasel":
    case "overused":
      return { ...base, type: "rewrite", title: "Choose a sharper word",
        prompt: `Rewrite your sentence with a more precise word than the highlighted one. ${issue.suggestion ?? ""}`.trim(),
        checklist: ["Did you replace the vague word?", "Does the new word fit the meaning exactly?"] };
    case "cliches":
      return { ...base, type: "rewrite", title: "Say it your own way",
        prompt: "Rewrite your sentence without the cliché. Use your own fresh words or comparison.",
        checklist: ["Is the cliché gone?", "Is your version original and clear?"] };
    case "repeatedStart":
      return { ...base, type: "rewrite", title: "Start this sentence differently",
        prompt: "Several sentences in a row start the same way. Rewrite this one with a different opening (a time phrase, a describing word or a linking word).",
        checklist: ["Does it start with a different word now?", "Is it still a complete sentence?"] };
    case "spelling":
    case "grammar":
    case "capital":
    case "lowercaseI":
    case "endPunctuation":
    case "spaceAfterPunct":
      return { ...base, type: "fix", title: "Proofread your sentence",
        prompt: young ? "Find and fix the mistake in this sentence from your essay." : "Correct the spelling, grammar, capitalization or punctuation error in this sentence from your essay.",
        modelAnswer: issue.suggestion, checklist: ["Did you check every word's spelling?", "Capital letter at the start? Punctuation at the end?"] };
    default:
      return null;
  }
}

export interface ExerciseSet {
  fromEssay: Exercise[];
  practice: Exercise[];
}

/**
 * Picks exercises for the weakest skills: up to two built from the essay itself and two from the
 * bank per skill, preferring bank exercises the learner hasn't completed yet.
 */
export function buildExercises(text: string, evaluation: Evaluation, done: Set<string>, ai?: AiReview): ExerciseSet {
  const scores = ai?.scores ?? evaluation.scores;
  const young = evaluation.ageBand === "8-10" || evaluation.ageBand === "11-13";
  const weakest = [...SKILLS].sort((a, b) => scores[a] - scores[b]).filter((s) => scores[s] <= 3).slice(0, 3);
  const focus: Skill[] = weakest.length ? weakest : [[...SKILLS].sort((a, b) => scores[a] - scores[b])[0]];

  const sentences = segment(text).flatMap((p) => p.sentences);
  const sentenceAt = (pos: number) => sentences.find((s) => s.start <= pos && pos < s.end)?.text;

  const fromEssay: Exercise[] = [];
  const usedSentences = new Set<string>();
  for (const skill of focus) {
    let n = 0;
    for (const issue of evaluation.issues.filter((i) => i.skill === skill)) {
      const s = sentenceAt(issue.start);
      if (!s || usedSentences.has(s)) continue;
      const ex = fromIssue(issue, s, young);
      if (!ex) continue;
      usedSentences.add(s);
      fromEssay.push(ex);
      if (++n >= 2) break;
    }
  }
  ai?.exercises.forEach((e, i) =>
    fromEssay.push({
      id: `ai-${i}-${e.title}`,
      skill: e.skill,
      type: e.type,
      title: e.title,
      prompt: e.prompt,
      text: e.text || undefined,
      options: e.options.length ? e.options : undefined,
      answerIndex: e.options.length ? e.answerIndex : undefined,
      modelAnswer: e.modelAnswer || undefined,
      explanation: e.options.length ? e.modelAnswer : undefined,
    }),
  );

  const practice = focus.flatMap((skill) => pickFromBank(skill, evaluation.ageBand, done, 2));
  return { fromEssay, practice };
}

export function pickFromBank(skill: Skill, band: AgeBand, done: Set<string>, count: number): Exercise[] {
  const pool = BANK.filter((e) => e.skill === skill && e.bands.includes(band));
  const fresh = pool.filter((e) => !done.has(e.id));
  return [...fresh, ...pool.filter((e) => done.has(e.id))].slice(0, count);
}

export function exercisesFor(band: AgeBand, skill?: Skill): Exercise[] {
  return BANK.filter((e) => e.bands.includes(band) && (!skill || e.skill === skill));
}
