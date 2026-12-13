// Copies the US and UK Hunspell English dictionaries into public/dict so the browser can fetch them
// (the dictionary packages read their files with node:fs, which doesn't work in the browser).
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "dict");
mkdirSync(out, { recursive: true });
for (const [pkg, name] of [["dictionary-en", "en-us"], ["dictionary-en-gb", "en-gb"]]) {
  const src = dirname(fileURLToPath(import.meta.resolve(pkg)));
  for (const ext of ["aff", "dic"]) copyFileSync(join(src, `index.${ext}`), join(out, `${name}.${ext}`));
}
console.log("dictionaries copied to public/dict");
