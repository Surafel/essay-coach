import type { AgeBand, Skill } from "../../../../shared/types";
import { MID_SAMPLES, SAMPLES } from "./samples";

/**
 * Reference scores from real Claude (Sonnet 5.5) reviews, run through the app on 2026-12-13.
 * The offline scorer is tuned to agree with these; see calibration.test.ts.
 * Order: ideas, organization, fluency, wordChoice, conventions, voice.
 */
const AI: Record<string, string> = {
  "8-10-weak": "212122",
  "8-10-mid": "332232",
  "8-10-strong": "443344",
  "11-13-weak": "112122",
  "11-13-mid": "333232",
  "11-13-strong": "443343",
  "14-16-weak": "111121",
  "14-16-mid": "333342",
  "14-16-strong": "343443",
  "17+-weak": "111121",
  "17+-mid": "343342",
  "17+-strong": "343443",
  "11-13-phones": "232222",
};

export const PHONES_ESSAY =
  "I think kids should have phones because they are very useful. Phones are good for alot of things. You can call your parents if their is a problem and you can look things up for school.\n\nSome people say phones are bad for kids. They say kids spend to much time on them. This is true sometimes but kids can learn to use them good. My freind has a phone and she still does her homework and plays outside.\n\nAlso phones help kids stay safe. If you get lost you can use the map. The phone was used by my brother when he missed the bus and he called my mom.\n\nIn conclusion kids should have phones because they are useful and safe.";

const ORDER: Skill[] = ["ideas", "organization", "fluency", "wordChoice", "conventions", "voice"];

export interface Reference {
  id: string;
  band: AgeBand;
  text: string;
  ai: Record<Skill, number>;
}

export const REFERENCES: Reference[] = Object.entries(AI).map(([id, digits]) => {
  const [band, quality] = id.match(/^(\d+-\d+|17\+)-(\w+)$/)!.slice(1) as [AgeBand, string];
  const text =
    quality === "phones" ? PHONES_ESSAY : quality === "mid" ? MID_SAMPLES[band] : SAMPLES[band][quality as "weak" | "strong"];
  return { id, band, text, ai: Object.fromEntries(ORDER.map((s, k) => [s, Number(digits[k])])) as Record<Skill, number> };
});
