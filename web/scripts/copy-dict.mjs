// Copies the Hunspell English dictionary into public/dict so the browser can fetch it
// (dictionary-en reads its files with node:fs, which doesn't work in the browser).
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const src = dirname(fileURLToPath(import.meta.resolve("dictionary-en")));
const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "dict");
mkdirSync(out, { recursive: true });
for (const f of ["index.aff", "index.dic"]) copyFileSync(join(src, f), join(out, f));
console.log("dictionary copied to public/dict");
