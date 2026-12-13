import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createSpellChecker, type SpellChecker } from "../spelling";

/** The same US + UK spell checker the browser uses, loaded from node_modules for tests and scripts. */
export function nodeSpellChecker(): SpellChecker {
  const load = (pkg: string) => {
    const dir = dirname(fileURLToPath(import.meta.resolve(pkg)));
    return { aff: readFileSync(join(dir, "index.aff"), "utf8"), dic: readFileSync(join(dir, "index.dic"), "utf8") };
  };
  return createSpellChecker(load("dictionary-en"), load("dictionary-en-gb"));
}
