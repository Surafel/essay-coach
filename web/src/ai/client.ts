import { AiReviewSchema, type AgeBand, type AiReview } from "../../../shared/types";

/** False on static-only deployments (e.g. GitHub Pages) where no AI server is running. */
export const AI_AVAILABLE = import.meta.env.VITE_AI_ENABLED !== "false";

/** Where the proxy lives. Same origin by default (Vite proxies /api in dev); override at build time. */
const API_BASE = import.meta.env.VITE_API_BASE ?? "";

/**
 * Sends the essay to the Essay Coach server for a Claude review.
 * Only ever called from an explicit user action — the offline evaluator is the default.
 */
export async function requestAiReview(text: string, ageBand: AgeBand, signal?: AbortSignal): Promise<AiReview> {
  if (!navigator.onLine) throw new Error("You're offline. Connect to the internet to get AI feedback.");
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/review`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, ageBand }),
      signal,
    });
  } catch {
    throw new Error("Couldn't reach the AI feedback server.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // Our server always sends { error }; anything else means it isn't running or a proxy failed.
    throw new Error(data?.error ?? "The AI feedback server isn't available right now. Please try again later.");
  }
  const parsed = AiReviewSchema.safeParse(data);
  if (!parsed.success) throw new Error("The AI feedback had an unexpected format.");
  return parsed.data;
}
