// Copies browser-only assets out of node_modules into public/ so the app can serve them itself:
// - US and UK Hunspell dictionaries (the packages read them with node:fs, which the browser can't)
// - Tesseract.js worker, WebAssembly engine and English model for on-device photo reading
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const publicDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const pkgDir = (pkg) => {
  // Resolve the package's own folder from its entry point (some packages don't export package.json).
  let dir = dirname(fileURLToPath(import.meta.resolve(pkg)));
  while (!dir.endsWith(pkg.split("/").pop()) && dir !== dirname(dir)) dir = dirname(dir);
  return dir;
};
const copy = (from, to) => {
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
};

for (const [pkg, name] of [["dictionary-en", "en-us"], ["dictionary-en-gb", "en-gb"]]) {
  for (const ext of ["aff", "dic"]) copy(join(pkgDir(pkg), `index.${ext}`), join(publicDir, "dict", `${name}.${ext}`));
}

const ocr = join(publicDir, "tesseract");
copy(join(pkgDir("tesseract.js"), "dist", "worker.min.js"), join(ocr, "worker.min.js"));
// Default recognition is LSTM-only; Tesseract.js picks one of these builds based on the browser's features.
for (const f of ["tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"]) {
  copy(join(pkgDir("tesseract.js-core"), f), join(ocr, "core", f));
}
// The compact "best_int" English model: much better than "fast", a quarter of the size of "best".
copy(join(pkgDir("@tesseract.js-data/eng"), "4.0.0_best_int", "eng.traineddata.gz"), join(ocr, "lang", "eng.traineddata.gz"));

console.log("copied dictionaries and OCR assets into public/");
