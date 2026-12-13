import type { BandTargets } from "../rubrics/ageBands";
import type { Issue, Sentence } from "./types";

let counter = 0;
const issue = (kind: string, start: number, end: number, message: string, suggestion?: string): Issue => ({
  id: `conv-${++counter}`,
  skill: "conventions",
  kind,
  start,
  end,
  message,
  suggestion,
});

/** Capitalisation, end punctuation and spacing checks. */
export function conventionIssues(text: string, sentences: Sentence[], band: BandTargets): Issue[] {
  const issues: Issue[] = [];

  for (const s of sentences) {
    const first = s.text.match(/[A-Za-z]/);
    if (first && /[a-z]/.test(first[0])) {
      const at = s.start + first.index!;
      issues.push(
        issue(
          "capital",
          at,
          at + 1,
          band.young ? "Sentences start with a capital letter." : "Sentence should begin with a capital letter.",
          `Change "${first[0]}" to "${first[0].toUpperCase()}".`,
        ),
      );
    }
    if (!/[.!?]["'”’)\]]*$/.test(s.text) && s.words.length > 3) {
      issues.push(
        issue(
          "endPunctuation",
          Math.max(s.start, s.end - 1),
          s.end,
          band.young ? "Don't forget the full stop at the end!" : "Missing end punctuation.",
          "End the sentence with a period, question mark or exclamation mark.",
        ),
      );
    }
  }

  for (const m of text.matchAll(/(?<=^|\s)i(?=\s|'|’|$)/g)) {
    issues.push(issue("lowercaseI", m.index!, m.index! + 1, 'The word "I" is always a capital letter.', 'Write "I".'));
  }
  for (const m of text.matchAll(/[,;:](?=[A-Za-z])/g)) {
    issues.push(issue("spaceAfterPunct", m.index!, m.index! + 1, "Add a space after this punctuation mark."));
  }
  for (const m of text.matchAll(/\s+[,.;:!?]/g)) {
    if (m[0].includes("\n")) continue;
    issues.push(issue("spaceBeforePunct", m.index!, m.index! + m[0].length, "Remove the space before this punctuation."));
  }
  for (const m of text.matchAll(/[!?]{2,}|\.{4,}/g)) {
    issues.push(
      issue("repeatedPunct", m.index!, m.index! + m[0].length, "Use one punctuation mark here.", "One ! or ? is enough."),
    );
  }
  return issues;
}
