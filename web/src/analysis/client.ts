import * as Comlink from "comlink";
import type { AnalysisWorker } from "./worker";

let worker: Comlink.Remote<AnalysisWorker> | undefined;

/** Lazily starts the analysis Web Worker so heavy text processing never blocks the UI thread. */
export function analysisWorker() {
  worker ??= Comlink.wrap<AnalysisWorker>(
    new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
  );
  return worker;
}
