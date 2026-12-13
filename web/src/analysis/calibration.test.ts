import { beforeAll, describe, expect, it } from "vitest";
import { SKILLS } from "../../../shared/types";
import { REFERENCES } from "./__fixtures__/calibration";
import { nodeSpellChecker } from "./__fixtures__/nodeSpeller";
import { analyze } from "./analyze";
import type { SpellChecker } from "./spelling";

/**
 * Keeps the offline scorer agreeing with real Claude reviews of the reference essays.
 * If a change breaks this, run `npx tsx scripts/calibrate.ts` to see which essays and skills moved.
 */
describe("agreement with AI reference scores", () => {
  let speller: SpellChecker;
  const diffs: number[] = [];

  beforeAll(() => {
    speller = nodeSpellChecker();
    for (const ref of REFERENCES) {
      const e = analyze(ref.text, ref.band, speller);
      for (const s of SKILLS) diffs.push(e.scores[s] - ref.ai[s]);
    }
  });

  it("is never more than one point away from the AI", () => {
    expect(Math.max(...diffs.map(Math.abs))).toBeLessThanOrEqual(1);
  });

  it("matches the AI exactly on at least 75% of skill scores", () => {
    expect(diffs.filter((d) => d === 0).length / diffs.length).toBeGreaterThanOrEqual(0.75);
  });

  it("is not systematically more generous or harsher than the AI", () => {
    const bias = diffs.reduce((a, b) => a + b, 0) / diffs.length;
    expect(Math.abs(bias)).toBeLessThanOrEqual(0.2);
  });
});
