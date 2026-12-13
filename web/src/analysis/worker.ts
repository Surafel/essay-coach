import * as Comlink from "comlink";
import type { AgeBand } from "../../../shared/types";
import { analyze } from "./analyze";
import { loadSpellChecker, type SpellChecker } from "./spelling";

let speller: Promise<SpellChecker | undefined> | undefined;

function getSpeller() {
  // If the dictionary can't load (e.g. first visit while offline), analyse without spelling.
  speller ??= loadSpellChecker(`${import.meta.env.BASE_URL}dict/`).catch(() => undefined);
  return speller;
}

const api = {
  async analyze(text: string, ageBand: AgeBand) {
    return analyze(text, ageBand, await getSpeller());
  },
  warmUp() {
    void getSpeller();
  },
};

export type AnalysisWorker = typeof api;
Comlink.expose(api);
