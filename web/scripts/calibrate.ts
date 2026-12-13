// Compares the offline scorer with the AI reference scores.  Run: npx tsx scripts/calibrate.ts
import { SKILLS } from "../../shared/types";
import { REFERENCES } from "../src/analysis/__fixtures__/calibration";
import { analyze } from "../src/analysis/analyze";
import { scoreEssay } from "../src/analysis/score";
import { BANDS } from "../src/rubrics/ageBands";
import { nodeSpellChecker } from "../src/analysis/__fixtures__/nodeSpeller";

const speller = nodeSpellChecker();

const pad = (s: string | number, n: number) => String(s).padEnd(n);
const errs = Object.fromEntries(SKILLS.map((s) => [s, [] as number[]]));

console.log(pad("essay", 16), SKILLS.map((s) => pad(s.slice(0, 5), 7)).join(""), " (quick/ai)");
for (const ref of REFERENCES) {
  const e = analyze(ref.text, ref.band, speller);
  const cells = SKILLS.map((s) => {
    errs[s].push(e.scores[s] - ref.ai[s]);
    const mark = e.scores[s] === ref.ai[s] ? " " : e.scores[s] > ref.ai[s] ? "+" : "-";
    return pad(`${e.scores[s]}/${ref.ai[s]}${mark}`, 7);
  });
  console.log(pad(ref.id, 16), cells.join(""));
  // --issues SKILL lists what the scorer flagged for that skill, to see where a disagreement comes from.
  const skillArg = process.argv[process.argv.indexOf("--issues") + 1];
  if (process.argv.includes("--issues")) {
    const flagged = e.issues.filter((i) => i.skill === skillArg).map((i) => `${i.kind}:${ref.text.slice(i.start, i.end).slice(0, 25)}`);
    if (flagged.length) console.log("   ", flagged.join(" | "));
  }
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
console.log("\nskill         MAE   bias  exact");
for (const s of SKILLS) {
  const d = errs[s];
  console.log(
    pad(s, 13),
    pad(mean(d.map(Math.abs)).toFixed(2), 5),
    pad((mean(d) >= 0 ? "+" : "") + mean(d).toFixed(2), 6),
    `${d.filter((x) => x === 0).length}/${d.length}`,
  );
}
const all = SKILLS.flatMap((s) => errs[s]);
console.log(pad("OVERALL", 13), pad(mean(all.map(Math.abs)).toFixed(2), 5), pad((mean(all) >= 0 ? "+" : "") + mean(all).toFixed(2), 6), `${all.filter((x) => x === 0).length}/${all.length}`);

// --q prints each skill's raw quality next to the AI score, to choose score thresholds.
if (process.argv.includes("--q")) {
  for (const s of SKILLS) {
    const pts = REFERENCES.map((ref) => {
      const e = analyze(ref.text, ref.band, speller);
      return { ai: ref.ai[s], q: scoreEssay(e.metrics, e.issues, BANDS[ref.band])[s].q };
    }).sort((a, b) => a.q - b.q);
    console.log(pad(s, 13), pts.map((p) => `${p.q.toFixed(2)}→${p.ai}`).join(" "));
  }
}
