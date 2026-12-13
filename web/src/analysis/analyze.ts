import { SKILLS, SKILL_LABELS, type AgeBand, type Skill } from "../../../shared/types";
import { BANDS } from "../rubrics/ageBands";
import { conventionIssues } from "./conventions";
import { grammarIssues } from "./grammar";
import { fleschKincaidGrade, mean, segment, stdDev } from "./metrics";
import { scoreEssay } from "./score";
import { spellingIssues, type SpellChecker } from "./spelling";
import { analyzeStructure } from "./structure";
import { styleIssues } from "./style";
import type { Evaluation, Issue, Metrics, Paragraph } from "./types";
import { analyzeVocabulary } from "./vocabulary";

/** The offline evaluator only approximates these two skills. */
export const ESTIMATED_SKILLS: Skill[] = ["ideas", "voice"];

const STRENGTH_TEXT: Record<Skill, [young: string, older: string]> = {
  ideas: ["You have plenty of ideas and you explain them well!", "Ideas are well developed and supported."],
  organization: ["Your essay has a clear beginning, middle and end.", "The essay is clearly organized with good flow between parts."],
  fluency: ["Your sentences are easy and enjoyable to read.", "Sentences read smoothly and vary in length and structure."],
  wordChoice: ["You use lots of interesting words!", "Vocabulary is varied and precise."],
  conventions: ["Great spelling and punctuation!", "Spelling, punctuation and capitalization are accurate."],
  voice: ["Your writing sounds like you, and it keeps the reader interested.", "The writing has a confident, engaging voice."],
};

export function analyze(text: string, ageBand: AgeBand, speller?: SpellChecker): Evaluation {
  const band = BANDS[ageBand];
  const paragraphs = withoutTitle(segment(text));
  const sentences = paragraphs.flatMap((p) => p.sentences);
  const words = sentences.flatMap((s) => s.words);

  const structure = analyzeStructure(text, paragraphs, band);
  const vocab = analyzeVocabulary(text, words, band);
  const style = styleIssues(text, sentences, band);
  const conv = conventionIssues(text, sentences, band);
  const spelling = speller ? spellingIssues(sentences, speller, band) : [];
  const grammar = grammarIssues(text, sentences, band);

  const issues = markInline([...spelling, ...grammar, ...conv, ...style, ...vocab.issues, ...structure.issues]);
  const lens = sentences.map((s) => s.words.length);

  const metrics: Metrics = {
    words: words.length,
    sentences: sentences.length,
    paragraphs: paragraphs.length,
    avgSentenceLen: mean(lens),
    sentenceLenStdDev: stdDev(lens),
    fkGrade: fleschKincaidGrade(words.length, sentences.length, vocab.syllableCount),
    mattr: vocab.mattr,
    complexWordRate: vocab.complexWordRate,
    transitionRate: sentences.length ? structure.transitions / sentences.length : 0,
    distinctTransitions: structure.distinctTransitions,
    vagueWordRate: vocab.vagueWordRate,
    passiveRate: sentences.length ? issues.filter((i) => i.kind === "passive").length / sentences.length : 0,
    spellingErrors: spelling.length,
    conventionErrors: conv.length + grammar.length + issues.filter((i) => i.kind === "illusion").length,
    repeatedStarts: issues.filter((i) => i.kind === "repeatedStart").length,
    hasIntro: structure.hasIntro,
    hasConclusion: structure.hasConclusion,
    exampleMarkers: structure.exampleMarkers,
    topicConsistency: structure.topicConsistency,
    questionsOrExclamations: sentences.filter((s) => /[?!]["'”’)]*$/.test(s.text)).length,
  };

  const results = scoreEssay(metrics, issues, band);
  const scores = Object.fromEntries(SKILLS.map((s) => [s, results[s].score])) as Record<Skill, number>;

  const ranked = [...SKILLS].sort((a, b) => scores[b] - scores[a]);
  // Only praise a skill when nothing in it was flagged as weak (or it scored the top level).
  const strengths = ranked
    .filter((s) => scores[s] === 4 || (scores[s] === 3 && results[s].tips.length === 0))
    .slice(0, 3)
    .map((s) => STRENGTH_TEXT[s][band.young ? 0 : 1]);
  if (strengths.length === 0 && metrics.words > 0) {
    strengths.push(
      band.young
        ? `You finished a piece of writing with ${metrics.words} words — well done for getting your ideas down!`
        : `Your strongest area is ${SKILL_LABELS[ranked[0]].toLowerCase()}; build on it.`,
    );
  }

  const weakest = [...SKILLS].sort((a, b) => scores[a] - scores[b]).filter((s) => scores[s] <= 3);
  const improvements = weakest
    .slice(0, 3)
    .flatMap((s) => results[s].tips.slice(0, 2).map((message) => ({ skill: s, message })));

  return {
    ageBand,
    source: "rules",
    scores,
    estimated: ESTIMATED_SKILLS,
    issues,
    metrics,
    strengths,
    improvements,
  };
}

/**
 * A short first line with no end punctuation, followed by more text, is the essay's title.
 * It isn't judged as a sentence or paragraph (no "missing full stop", no "one-sentence paragraph").
 */
function withoutTitle(paragraphs: Paragraph[]): Paragraph[] {
  const [first, ...rest] = paragraphs;
  const looksLikeTitle =
    rest.length > 0 &&
    first.sentences.length === 1 &&
    first.sentences[0].words.length <= 12 &&
    !/[.!?]["'”’)]*$/.test(first.text.trim());
  return looksLikeTitle ? rest : paragraphs;
}

const WIDE_KINDS = new Set(["longSentence", "thinParagraph", "singleParagraph"]);

/**
 * Every issue counts for scoring, but inline highlights can't overlap. Word-level issues are placed
 * first (in priority order); a wide issue (whole sentence/paragraph) is highlighted inline only when
 * nothing else falls inside it, otherwise it is listed below the essay instead.
 */
function markInline(issues: Issue[]): Issue[] {
  const placed: Issue[] = [];
  const ordered = [...issues.filter((i) => !WIDE_KINDS.has(i.kind)), ...issues.filter((i) => WIDE_KINDS.has(i.kind))];
  const out = ordered.map((i) => {
    const inline = !placed.some((k) => i.start < k.end && k.start < i.end);
    if (inline) placed.push(i);
    return { ...i, inline };
  });
  return out.sort((a, b) => a.start - b.start);
}
