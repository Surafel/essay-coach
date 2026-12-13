import type { AgeBand } from "../../../shared/types";

export interface BandTargets {
  label: string;
  /** Below this word count, ideas are underdeveloped. */
  minWords: number;
  /** At or above this, length is fully satisfactory. */
  goodWords: number;
  /** Comfortable average sentence length range (words). */
  sentenceLen: [number, number];
  /** Sentences longer than this are flagged as possible run-ons. */
  maxSentence: number;
  /** Flesch–Kincaid grade range expected for this age. */
  grade: [number, number];
  /** Expected paragraph count for a full essay. */
  paragraphs: number;
  /** Transition words per sentence that reads as well connected. */
  transitionRate: number;
  /** Moving-average type-token ratio (50-word window) that shows a varied vocabulary. */
  mattr: number;
  /** Share of words with 3+ syllables that signals mature word choice. */
  complexWordRate: number;
  /** Spelling/punctuation errors per 100 words at which conventions bottom out. */
  errorTolerance: number;
  /** Simpler, warmer wording for younger writers. */
  young: boolean;
}

export const BANDS: Record<AgeBand, BandTargets> = {
  "8-10": {
    label: "Ages 8–10",
    minWords: 80,
    goodWords: 180,
    sentenceLen: [7, 14],
    maxSentence: 25,
    grade: [2, 5],
    paragraphs: 3,
    transitionRate: 0.08,
    mattr: 0.62,
    complexWordRate: 0.05,
    errorTolerance: 8,
    young: true,
  },
  "11-13": {
    label: "Ages 11–13",
    minWords: 180,
    goodWords: 350,
    sentenceLen: [9, 17],
    maxSentence: 30,
    grade: [5, 8],
    paragraphs: 4,
    transitionRate: 0.12,
    mattr: 0.66,
    complexWordRate: 0.08,
    errorTolerance: 6,
    young: true,
  },
  "14-16": {
    label: "Ages 14–16",
    minWords: 250,
    goodWords: 450,
    sentenceLen: [11, 20],
    maxSentence: 35,
    grade: [8, 11],
    paragraphs: 5,
    transitionRate: 0.15,
    mattr: 0.7,
    complexWordRate: 0.11,
    errorTolerance: 4,
    young: false,
  },
  "17+": {
    label: "Ages 17+ / adult",
    minWords: 300,
    goodWords: 600,
    sentenceLen: [13, 24],
    maxSentence: 40,
    grade: [10, 14],
    paragraphs: 5,
    transitionRate: 0.18,
    mattr: 0.72,
    complexWordRate: 0.14,
    errorTolerance: 2.5,
    young: false,
  },
};
