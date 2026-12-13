import type { BandTargets } from "../rubrics/ageBands";
import type { Issue, Sentence, Span } from "./types";

/**
 * Real words used wrongly: the mistakes a spell checker can't see ("their is", "we was", "to much").
 * Every rule looks at a word and its neighbours and only fires on patterns that are almost always wrong,
 * because a false alarm teaches a child the wrong thing.
 */

interface Ctx {
  words: Span[];
  /** Index of the current word in the sentence. */
  i: number;
  /** Lowercased word at offset k from the current one ("" past either end). */
  w: (k: number) => string;
  /** Character after the current word, e.g. "." when it ends the sentence. */
  after: string;
}

interface Hit {
  /** Number of words (starting at the current one) to highlight. */
  span?: number;
  fix: string;
  young: string;
  older: string;
}

type Rule = (c: Ctx) => Hit | null;

const set = (s: string) => new Set(s.split(" "));
const BE = set("is are was were");
// Not "being"/"having": "there being no school" is correct.
const ING_AFTER_THEYRE = set("going coming playing doing trying getting making running");
const POSSESSED = set(
  "own house home friends friend parents mom mum dad family car dog dogs cat cats teacher teachers room rooms homework phones phone names name bags bag lives life toys clothes money school bikes bike",
);
// Not "very"/"really": "your very own" is correct.
const YOURE_NEXT = set("going welcome right wrong not being doing coming always never lucky amazing so");
const ITS_NEXT = set("a an not been going raining time important hard easy fun really always never too so very my");
const ITS_OWNER_NEXT = set("own tail paw paws fur color colour name wings eyes legs head body leaves shape size");
const TOO_ADJ = set(
  "much many late early big small hard fast slow long hot cold loud far young old tired scared busy short difficult expensive",
);
const TO_VERB = set("go be see play eat get make have do help buy find take give keep watch learn");
const COMPARATIVE = set(
  "more less better worse rather bigger smaller faster slower older younger taller shorter longer harder easier happier nicer stronger higher lower greater larger cheaper quicker smarter funnier safer warmer colder",
);
const MODAL = set("could would should must might");
const HAS_SUBJ = set("he she it");
const HAVE_SUBJ = set("i we you they");
const AUX_BEFORE_BASE = set("did does do will would can could should might may must to 'll let make made help");
const GOOD_THEN = set("and but on in at today yesterday because so too with for when this last");
// Not "do/does/done": "people who do good" is correct.
const ACTION_VERBS = set(
  "did played play plays went go goes works worked work use used ran run runs sing sang write wrote writes read learn learned learns swim swam swims",
);
/** Vowel letters with a consonant sound: "a one", "a euro", "a uniform", "a useful" (u + consonant + vowel). */
const A_EXCEPTIONS = /^(one|once|eu|u[^aeiou][aeiou]|ufo)/;
/** Consonant letters with a vowel sound: "an hour", "an honest", "an x-ray", "an herb". */
const AN_EXCEPTIONS = /^(hour|honest|honou?r|heir|herb|x)/;
// Not "not": "the knot was not loose" is correct.
const LOSE_BEFORE = set("to will might could would don't didn't can't won't");

/** "FBI", "MP3": read letter by letter, so the a/an rules can't judge them. */
const isAcronym = (w?: Span) => !!w && w.text.length > 1 && w.text === w.text.toUpperCase();

const cap = (fix: string, original: string) => (/^[A-Z]/.test(original) ? fix[0].toUpperCase() + fix.slice(1) : fix);

const RULES: Rule[] = [
  // their / there / they're
  ({ w }) =>
    w(0) === "their" && BE.has(w(1))
      ? { span: 2, fix: `there ${w(1)}`, young: `Use "there" here, not "their". "Their" means it belongs to them.`, older: `"Their" shows possession; this needs "there" (e.g. "there ${w(1)}").` }
      : null,
  ({ w }) =>
    // Skip questions like "Is there homework?" where "there" is correct.
    w(0) === "there" && POSSESSED.has(w(1)) && !BE.has(w(-1)) && !set("isn't aren't any no").has(w(-1))
      ? { span: 2, fix: `their ${w(1)}`, young: `Use "their" (belongs to them) here, not "there".`, older: `This shows possession, so it needs "their", not "there".` }
      : null,
  ({ w }) =>
    (w(0) === "their" || w(0) === "there") && ING_AFTER_THEYRE.has(w(1))
      ? { span: 2, fix: `they're ${w(1)}`, young: `This means "they are", so write "they're".`, older: `This means "they are": use "they're".` }
      : null,

  // your / you're, its / it's
  ({ w }) =>
    w(0) === "your" && YOURE_NEXT.has(w(1))
      ? { span: 2, fix: `you're ${w(1)}`, young: `This means "you are", so write "you're".`, older: `This means "you are": use "you're".` }
      : null,
  ({ w }) =>
    w(0) === "its" && ITS_NEXT.has(w(1))
      ? { span: 2, fix: `it's ${w(1)}`, young: `This means "it is", so write "it's".`, older: `This means "it is" or "it has": use "it's".` }
      : null,
  ({ w }) =>
    (w(0) === "it's" || w(0) === "it’s") && ITS_OWNER_NEXT.has(w(1))
      ? { span: 2, fix: `its ${w(1)}`, young: `"It's" means "it is". To show something belongs to it, write "its".`, older: `"It's" means "it is"; the possessive is "its".` }
      : null,

  // to / too
  ({ w }) =>
    w(0) === "to" && TOO_ADJ.has(w(1))
      ? { span: 2, fix: `too ${w(1)}`, young: `Use "too" (two o's) when you mean "more than enough".`, older: `"Too" (excessively) is needed here, not "to".` }
      : null,
  ({ w, after }) =>
    w(0) === "to" && set("me you us them him her it i").has(w(-1)) && /^[.!?,]/.test(after)
      ? { fix: "too", young: `When you mean "also", write "too".`, older: `Meaning "also", this should be "too".` }
      : null,
  ({ w }) =>
    w(0) === "too" && TO_VERB.has(w(1)) && set("want wanted need needed have has had going like love tried try").has(w(-1))
      ? { fix: "to", young: `Use "to" before an action word like "${w(1)}".`, older: `Before a verb, use "to", not "too".` }
      : null,

  // then / than
  ({ w }) =>
    w(0) === "then" && COMPARATIVE.has(w(-1))
      ? { fix: "than", young: `When you compare two things, use "than".`, older: `Comparisons use "than", not "then".` }
      : null,

  // could of / would of / should of
  ({ w }) =>
    w(0) === "of" && MODAL.has(w(-1)) && w(1) !== "course"
      ? { fix: "have", young: `Write "${w(-1)} have" (it sounds like "${w(-1)} of", but it's "have").`, older: `"${w(-1)} of" should be "${w(-1)} have".` }
      : null,

  // Subject–verb agreement
  ({ w }) =>
    w(1) === "was" && set("we they you").has(w(0))
      ? { span: 2, fix: `${w(0)} were`, young: `With "${w(0)}", write "were", not "was".`, older: `Subject–verb agreement: "${w(0)} were".` }
      : null,
  ({ w }) =>
    w(1) === "were" && HAS_SUBJ.has(w(0)) && !set("if wish as though").has(w(-1))
      ? { span: 2, fix: `${w(0)} was`, young: `With "${w(0)}", write "was", not "were".`, older: `Subject–verb agreement: "${w(0)} was".` }
      : null,
  ({ w }) =>
    w(1) === "don't" && HAS_SUBJ.has(w(0))
      ? { span: 2, fix: `${w(0)} doesn't`, young: `With "${w(0)}", write "doesn't".`, older: `Subject–verb agreement: "${w(0)} doesn't".` }
      : null,
  ({ w }) =>
    w(1) === "doesn't" && HAVE_SUBJ.has(w(0))
      ? { span: 2, fix: `${w(0)} don't`, young: `With "${w(0)}", write "don't".`, older: `Subject–verb agreement: "${w(0)} don't".` }
      : null,
  ({ w }) =>
    w(1) === "have" && HAS_SUBJ.has(w(0)) && !AUX_BEFORE_BASE.has(w(-1)) && w(2) !== "to"
      ? { span: 2, fix: `${w(0)} has`, young: `With "${w(0)}", write "has".`, older: `Subject–verb agreement: "${w(0)} has".` }
      : null,
  ({ w }) =>
    w(1) === "has" && HAVE_SUBJ.has(w(0)) && !AUX_BEFORE_BASE.has(w(-1))
      ? { span: 2, fix: `${w(0)} have`, young: `With "${w(0)}", write "have".`, older: `Subject–verb agreement: "${w(0)} have".` }
      : null,
  ({ w }) =>
    w(1) === "are" && HAS_SUBJ.has(w(0))
      ? { span: 2, fix: `${w(0)} is`, young: `With "${w(0)}", write "is".`, older: `Subject–verb agreement: "${w(0)} is".` }
      : null,
  ({ w }) =>
    w(1) === "is" && set("we they you").has(w(0))
      ? { span: 2, fix: `${w(0)} are`, young: `With "${w(0)}", write "are".`, older: `Subject–verb agreement: "${w(0)} are".` }
      : null,

  // a / an
  ({ w, words, i }) =>
    w(0) === "a" && /^[aeiou]/.test(w(1)) && !A_EXCEPTIONS.test(w(1)) && !isAcronym(words[i + 1])
      ? { span: 2, fix: `an ${w(1)}`, young: `Use "an" before a word that starts with a vowel sound.`, older: `Use "an" before a vowel sound.` }
      : null,
  ({ w, words, i }) =>
    w(0) === "an" && /^[bcdfgjklmnpqrstvwxyz]/.test(w(1)) && w(1).length > 1 && !AN_EXCEPTIONS.test(w(1)) && !isAcronym(words[i + 1])
      ? { span: 2, fix: `a ${w(1)}`, young: `Use "a" before a word that starts with a consonant sound.`, older: `Use "a" before a consonant sound.` }
      : null,

  // "did good" → "did well" (adverb needed after an action verb)
  ({ w, after }) => {
    if (w(0) !== "good") return null;
    const verb = set("them it so really very").has(w(-1)) ? w(-2) : w(-1);
    // Only when "good" ends the clause: in "did good things", "good" is a correct adjective.
    const endsClause = /^[.!?,;]/.test(after) || w(1) === "" || GOOD_THEN.has(w(1));
    return ACTION_VERBS.has(verb) && endsClause
      ? { fix: "well", young: `To say HOW something was done, use "well", not "good".`, older: `An adverb is needed here: "well", not "good".` }
      : null;
  },

  // lose / loose
  ({ w }) =>
    w(0) === "loose" && LOSE_BEFORE.has(w(-1))
      ? { fix: "lose", young: `"Lose" (one o) means to not win or to misplace something.`, older: `"Lose" (fail to keep) is needed, not "loose" (not tight).` }
      : null,

  // "Me and my friend went…" at the start of a sentence
  ({ w, i }) =>
    i === 0 && w(0) === "me" && w(1) === "and"
      ? { span: 2, fix: "… and I", young: `When it's who did something, say "My friend and I", not "Me and my friend".`, older: `As a subject, use "I": "My friend and I…", not "Me and my friend…".` }
      : null,
];

let counter = 0;

export function grammarIssues(text: string, sentences: Sentence[], band: BandTargets): Issue[] {
  const issues: Issue[] = [];
  for (const s of sentences) {
    const words = s.words;
    const lower = words.map((x) => x.text.toLowerCase().replace(/’/g, "'"));
    for (let i = 0; i < words.length; i++) {
      const ctx: Ctx = {
        words,
        i,
        w: (k) => lower[i + k] ?? "",
        after: text.slice(words[i].end, words[i].end + 1),
      };
      for (const rule of RULES) {
        const hit = rule(ctx);
        if (!hit) continue;
        const last = words[Math.min(words.length - 1, i + (hit.span ?? 1) - 1)];
        const original = text.slice(words[i].start, last.end);
        issues.push({
          id: `grammar-${++counter}`,
          skill: "conventions",
          kind: "grammar",
          start: words[i].start,
          end: last.end,
          message: band.young ? hit.young : hit.older,
          suggestion: hit.fix.startsWith("…") ? `Try: "${hit.fix}"` : `Did you mean "${cap(hit.fix, original)}"?`,
        });
        break; // one rule per starting word
      }
    }
  }
  return issues;
}
