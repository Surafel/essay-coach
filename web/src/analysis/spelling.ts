import nspell from "nspell";
import type { BandTargets } from "../rubrics/ageBands";
import type { Issue, Sentence } from "./types";

export interface SpellChecker {
  correct(word: string): boolean;
  suggest(word: string): string[];
}

/** Accepts a word if any of the dictionaries does, so US and UK spellings are both correct. */
export function createSpellChecker(...dictionaries: { aff: string; dic: string }[]): SpellChecker {
  const checkers = dictionaries.map((d) => nspell(d));
  return {
    correct: (word) => checkers.some((c) => c.correct(word)),
    suggest: (word) => checkers[0].suggest(word),
  };
}

/** Loads the dictionaries copied to /dict by scripts/copy-dict.mjs (cached by the service worker). */
export async function loadSpellChecker(base = "/dict/"): Promise<SpellChecker> {
  const text = (f: string) => fetch(`${base}${f}`).then((r) => {
    if (!r.ok) throw new Error(`Couldn't load ${f}`);
    return r.text();
  });
  const [usAff, usDic, gbAff, gbDic] = await Promise.all(["en-us.aff", "en-us.dic", "en-gb.aff", "en-gb.dic"].map(text));
  return createSpellChecker({ aff: usAff, dic: usDic }, { aff: gbAff, dic: gbDic });
}

let counter = 0;

/** Common modern words missing from the Hunspell dictionary. */
const EXTRA_WORDS = new Set(["wellbeing", "autoplay", "online", "offline", "email", "website", "smartphone", "selfie", "livestream", "youtube"]);

const PREFIXES = new Set(["pre", "post", "non", "anti", "re", "co", "multi", "semi", "sub", "inter", "mid", "ex", "pro", "un", "mis", "over", "under", "e"]);

/** Frequent student misspellings where Hunspell's edit-distance suggestions are unhelpful. */
const COMMON_FIXES: Record<string, string> = {
  alot: "a lot", dont: "don't", cant: "can't", wont: "won't", didnt: "didn't", doesnt: "doesn't",
  isnt: "isn't", wasnt: "wasn't", im: "I'm", ive: "I've", thats: "that's", theyre: "they're",
  youre: "you're", whats: "what's", couldnt: "couldn't", shouldnt: "shouldn't",
  wouldnt: "wouldn't", arent: "aren't", havent: "haven't", becuase: "because", beacuse: "because",
  definately: "definitely", untill: "until", recieve: "receive", beleive: "believe", freind: "friend",
  wierd: "weird", tommorow: "tomorrow", goverment: "government", enviroment: "environment",
  seperate: "separate", occured: "occurred", thier: "their", truely: "truly",
};

function isCorrect(word: string, checker: SpellChecker): boolean {
  if (EXTRA_WORDS.has(word.toLowerCase())) return true;
  if (checker.correct(word) || checker.correct(word.toLowerCase())) return true;
  // Hyphenated compounds ("self-worth", "long-term", "pre-industrial") are fine when every part is a
  // word or a common prefix.
  if (word.includes("-")) return word.split("-").every((p) => p === "" || PREFIXES.has(p.toLowerCase()) || isCorrect(p, checker));
  return false;
}

export function spellingIssues(sentences: Sentence[], checker: SpellChecker, band: BandTargets): Issue[] {
  const issues: Issue[] = [];
  for (const s of sentences) {
    s.words.forEach((w, i) => {
      const word = w.text.replace(/[’]/g, "'").replace(/'s$/i, "").replace(/['-]+$/, "");
      if (/\d/.test(word) || word.length < 2) return;
      // Capitalised words mid-sentence are probably names; don't flag them.
      if (i > 0 && /^[A-Z]/.test(word)) return;
      const known = COMMON_FIXES[word.toLowerCase()];
      if (!known && isCorrect(word, checker)) return;
      const suggestions = known ? [known] : checker.suggest(word).slice(0, 3);
      issues.push({
        id: `spell-${++counter}`,
        skill: "conventions",
        kind: "spelling",
        start: w.start,
        end: w.end,
        message: band.young ? `Check the spelling of "${w.text}".` : `"${w.text}" may be misspelled.`,
        suggestion: suggestions.length ? `Did you mean: ${suggestions.join(", ")}?` : undefined,
      });
    });
  }
  return issues;
}
