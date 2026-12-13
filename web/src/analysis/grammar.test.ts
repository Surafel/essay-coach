import { describe, expect, it } from "vitest";
import { AGE_BANDS } from "../../../shared/types";
import { BANDS } from "../rubrics/ageBands";
import { SAMPLES } from "./__fixtures__/samples";
import { grammarIssues } from "./grammar";
import { segment } from "./metrics";

const check = (text: string) => {
  const issues = grammarIssues(text, segment(text).flatMap((p) => p.sentences), BANDS["11-13"]);
  return issues.map((i) => ({ flagged: text.slice(i.start, i.end), suggestion: i.suggestion }));
};

describe("grammar: catches real words used wrongly", () => {
  const cases: [string, string, RegExp][] = [
    ["Their is a shop near the beach.", "Their is", /There is/],
    ["My friends forgot there homework.", "there homework", /their homework/],
    ["Their going to the park later.", "Their going", /They're going/],
    ["Your going to love it.", "Your going", /You're going/],
    ["Its a sunny day today.", "Its a", /It's a/],
    ["The dog wagged it's tail.", "it's tail", /its tail/],
    ["It costs to much money.", "to much", /too much/],
    ["She likes pizza and I like it to.", "to", /too/],
    ["I want too go home.", "too", /"to"/],
    ["My cat is bigger then yours.", "then", /than/],
    ["We could of won the game.", "of", /have/],
    ["We was so happy.", "We was", /We were/],
    ["She were late again.", "She were", /She was/],
    ["He don't like broccoli.", "He don't", /He doesn't/],
    ["They doesn't know the answer.", "They doesn't", /They don't/],
    ["She have a new bike.", "She have", /She has/],
    ["I has two brothers.", "I has", /I have/],
    ["It are very cold outside.", "It are", /It is/],
    ["They is my best friends.", "They is", /They are/],
    ["I ate a apple.", "a apple", /an apple/],
    ["We saw an dog.", "an dog", /a dog/],
    ["Kids can learn to use them good.", "good", /well/],
    ["Our team played good today.", "good", /well/],
    ["Don't loose your keys.", "loose", /lose/],
    ["Me and my brother went fishing.", "Me and", /and I/],
  ];
  for (const [text, flagged, suggestion] of cases) {
    it(`flags "${flagged}" in: ${text}`, () => {
      const found = check(text);
      expect(found.map((f) => f.flagged)).toContain(flagged);
      expect(found.find((f) => f.flagged === flagged)!.suggestion).toMatch(suggestion);
    });
  }
});

describe("grammar: leaves correct writing alone", () => {
  const correct = [
    "There is a shop near the beach.",
    "Is there homework tonight?",
    "There being no school today, we played outside.",
    "They forgot their homework.",
    "You can keep your very own copy.",
    "You should of course check your work.",
    "It's a lovely day and the dog wagged its tail.",
    "We went to the park too.",
    "I gave it to them.",
    "First we ate, and then we played.",
    "If she were taller, she could reach it.",
    "Does he have a pencil? Let it have some water.",
    "She has a new bike and they have two.",
    "An hour later, an honest man found an umbrella and a uniform.",
    "He is a useful player and a one-time champion with an FBI badge.",
    "She took an x-ray and ate a euro-sized biscuit.",
    "They did good things for the town.",
    "People who do good are kind.",
    "The knot was not loose.",
    "My brother and I went fishing.",
    "That was so much fun.",
  ];
  for (const text of correct) {
    it(`no flags in: ${text}`, () => expect(check(text)).toEqual([]));
  }

  for (const band of AGE_BANDS) {
    it(`no flags in the strong ${band} sample essay`, () => expect(check(SAMPLES[band].strong)).toEqual([]));
  }
});

describe("grammar: catches what the AI review found in the test essays", () => {
  it("phones essay", () => {
    const text =
      "You can call your parents if their is a problem. They say kids spend to much time on them. This is true sometimes but kids can learn to use them good.";
    expect(check(text).map((f) => f.flagged)).toEqual(["their is", "to much", "good"]);
  });

  it("summer holiday essay", () => {
    const text =
      "Their is a small shop near the beach. We was so happy that we stayed untill the sun went down. My mum says it costs to much money";
    expect(check(text).map((f) => f.flagged)).toEqual(["Their is", "We was", "to much"]);
  });
});
