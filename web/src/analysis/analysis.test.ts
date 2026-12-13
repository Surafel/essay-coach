import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { AGE_BANDS, SKILLS } from "../../../shared/types";
import { BANDS } from "../rubrics/ageBands";
import { SAMPLES } from "./__fixtures__/samples";
import { analyze } from "./analyze";
import { conventionIssues } from "./conventions";
import { fleschKincaidGrade, mattr, segment, syllables } from "./metrics";
import { createSpellChecker, type SpellChecker } from "./spelling";
import { styleIssues } from "./style";

let speller: SpellChecker;
beforeAll(() => {
  const dictDir = dirname(fileURLToPath(import.meta.resolve("dictionary-en")));
  speller = createSpellChecker(
    readFileSync(join(dictDir, "index.aff"), "utf8"),
    readFileSync(join(dictDir, "index.dic"), "utf8"),
  );
});

const avg = (scores: Record<string, number>) => SKILLS.reduce((a, s) => a + scores[s], 0) / SKILLS.length;

describe("metrics", () => {
  it("counts syllables reasonably", () => {
    expect(syllables("cat")).toBe(1);
    expect(syllables("happy")).toBe(2);
    expect(syllables("beautiful")).toBe(3);
    expect(syllables("communication")).toBeGreaterThanOrEqual(4);
  });

  it("segments paragraphs and sentences with correct offsets", () => {
    const text = "Hello there. Dr. Smith is here!\n\nSecond paragraph? Yes.";
    const paras = segment(text);
    expect(paras).toHaveLength(2);
    expect(paras[0].sentences.map((s) => s.text)).toEqual(["Hello there.", "Dr. Smith is here!"]);
    expect(paras[1].sentences).toHaveLength(2);
    for (const s of paras.flatMap((p) => p.sentences)) expect(text.slice(s.start, s.end)).toBe(s.text);
    for (const w of paras[0].sentences[1].words) expect(text.slice(w.start, w.end)).toBe(w.text);
  });

  it("computes a higher grade for more complex text", () => {
    expect(fleschKincaidGrade(100, 10, 120)).toBeLessThan(fleschKincaidGrade(100, 4, 170));
  });

  it("MATTR is lower for repetitive text", () => {
    const repetitive = Array(100).fill("dog cat").join(" ").split(" ");
    const varied = Array.from({ length: 200 }, (_, i) => `w${i}`);
    expect(mattr(repetitive)).toBeLessThan(mattr(varied));
  });
});

describe("issue detection", () => {
  const band = BANDS["11-13"];

  it("flags capitalisation, lowercase i and missing end punctuation", () => {
    const text = "my friend and i went to the park and played all day";
    const kinds = conventionIssues(text, segment(text)[0].sentences, band).map((i) => i.kind);
    expect(kinds).toContain("capital");
    expect(kinds).toContain("lowercaseI");
    expect(kinds).toContain("endPunctuation");
  });

  it("flags passive voice, vague words and repeated words", () => {
    const text = "The ball was kicked by the boy. It was a very good game. The the end.";
    const kinds = styleIssues(text, segment(text)[0].sentences, band).map((i) => i.kind);
    expect(kinds).toContain("passive");
    expect(kinds).toContain("vagueWord");
    expect(kinds).toContain("illusion");
  });

  it("flags misspellings with suggestions", () => {
    const e = analyze("I like my dog becuse he is fun.", "8-10", speller);
    const spell = e.issues.filter((i) => i.kind === "spelling");
    expect(spell.map((i) => i.end - i.start)).toEqual([6]);
    expect(spell[0].suggestion).toMatch(/because/);
    expect(analyze("I like it alot.", "8-10", speller).issues.find((i) => i.kind === "spelling")?.suggestion).toMatch(/a lot/);
  });

  it("does not let inline highlights overlap", () => {
    const e = analyze(SAMPLES["14-16"].weak, "14-16", speller);
    const inline = e.issues.filter((i) => i.inline);
    for (let i = 1; i < inline.length; i++) expect(inline[i].start).toBeGreaterThanOrEqual(inline[i - 1].end);
  });
});

describe("scoring sample essays", () => {
  for (const band of AGE_BANDS) {
    it(`ranks weak below strong for ages ${band}`, () => {
      const weak = analyze(SAMPLES[band].weak, band, speller);
      const strong = analyze(SAMPLES[band].strong, band, speller);
      expect(avg(weak.scores)).toBeLessThanOrEqual(2.3);
      expect(avg(strong.scores)).toBeGreaterThanOrEqual(3);
      expect(avg(strong.scores) - avg(weak.scores)).toBeGreaterThanOrEqual(1);
      expect(weak.improvements.length).toBeGreaterThan(0);
      expect(strong.strengths.length).toBeGreaterThan(0);
    });
  }

  it("never rates a very short essay 'strong' (except conventions) and doesn't over-praise it", () => {
    const short = "Uniforms are bad. They are really bad and nice.\n\nThey cost alot. Kids hate them because they are bad.\n\nIn conclusion uniforms should be banned.";
    const e = analyze(short, "11-13", speller);
    for (const s of SKILLS) if (s !== "conventions") expect(e.scores[s]).toBeLessThanOrEqual(3);
    expect(e.strengths.join(" ")).not.toMatch(/interesting words/);
  });

  it("judges the same essay more strictly for older writers", () => {
    const text = SAMPLES["8-10"].strong;
    expect(avg(analyze(text, "8-10", speller).scores)).toBeGreaterThan(avg(analyze(text, "17+", speller).scores));
  });
});
