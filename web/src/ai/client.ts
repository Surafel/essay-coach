import { AiReviewSchema, type AgeBand, type AiReview } from "../../../shared/types";
import { getSetting, setSetting } from "../db/db";

/**
 * True when an Essay Coach proxy server is available (local development). Static deployments such as
 * GitHub Pages build with VITE_AI_SERVER=false and rely on the user's own key from Settings instead.
 */
export const SERVER_AVAILABLE = import.meta.env.VITE_AI_SERVER !== "false";

/** Where the proxy lives. Same origin by default (Vite proxies /api in dev); override at build time. */
const API_BASE = import.meta.env.VITE_API_BASE ?? "";

const KEY_SETTING = "anthropicApiKey";
export const getApiKey = () => getSetting<string>(KEY_SETTING, "");
export const saveApiKey = (key: string) => setSetting(KEY_SETTING, key.trim());
export const removeApiKey = () => setSetting(KEY_SETTING, "");

export async function testApiKey(key: string): Promise<void> {
  const { testKey } = await import("./browser");
  await testKey(key.trim());
}

/**
 * Gets a Claude review of the essay. Only ever called from an explicit user action — the offline
 * evaluator is the default. Uses the key saved in Settings if there is one, otherwise the proxy server.
 */
export async function requestAiReview(text: string, ageBand: AgeBand, signal?: AbortSignal): Promise<AiReview> {
  if (!navigator.onLine) throw new Error("You're offline. Connect to the internet to get AI feedback.");

  const key = await getApiKey();
  if (key) {
    const { reviewWithKey } = await import("./browser");
    return reviewWithKey(key, text, ageBand);
  }
  if (!SERVER_AVAILABLE) throw new Error("Add your Anthropic API key in Settings to use AI feedback.");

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
