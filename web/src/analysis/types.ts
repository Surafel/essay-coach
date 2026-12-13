import type { AgeBand, Skill } from "../../../shared/types";

export interface Span {
  start: number;
  end: number;
  text: string;
}

export interface Sentence extends Span {
  words: Span[];
  paragraph: number;
}

export interface Paragraph extends Span {
  sentences: Sentence[];
}

/** A highlighted problem in the essay text. */
export interface Issue {
  id: string;
  skill: Skill;
  kind: string;
  start: number;
  end: number;
  message: string;
  suggestion?: string;
  /** False when another highlight overlaps it; such issues are listed below the essay instead. */
  inline?: boolean;
}

export interface Metrics {
  words: number;
  sentences: number;
  paragraphs: number;
  avgSentenceLen: number;
  sentenceLenStdDev: number;
  fkGrade: number;
  mattr: number;
  complexWordRate: number;
  transitionRate: number;
  /** Number of different linking words/phrases used. */
  distinctTransitions: number;
  vagueWordRate: number;
  passiveRate: number;
  spellingErrors: number;
  conventionErrors: number;
  repeatedStarts: number;
  hasIntro: boolean;
  hasConclusion: boolean;
  exampleMarkers: number;
  topicConsistency: number;
  questionsOrExclamations: number;
}

export interface Evaluation {
  ageBand: AgeBand;
  source: "rules" | "ai";
  scores: Record<Skill, number>;
  /** Skills the offline engine can only estimate. */
  estimated: Skill[];
  issues: Issue[];
  metrics: Metrics;
  strengths: string[];
  improvements: { skill: Skill; message: string }[];
  summary?: string;
}
