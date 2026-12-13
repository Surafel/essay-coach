// Loaded only when someone uses AI feedback, so the SDK never weighs down the offline app.
import Anthropic from "@anthropic-ai/sdk";
import { DEFAULT_MODEL, ReviewError, runReview } from "../../../shared/review";
import type { AgeBand, AiReview } from "../../../shared/types";

function client(apiKey: string) {
  // The key belongs to the person using this browser and was entered by them in Settings;
  // requests go straight from their browser to Anthropic.
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 1 });
}

/** Turns SDK errors into messages a writer (or their parent/teacher) can act on. */
function friendly(err: unknown): Error {
  if (err instanceof ReviewError) return err;
  if (err instanceof Anthropic.AuthenticationError) return new Error("Your API key was rejected. Check or replace it in Settings.");
  if (err instanceof Anthropic.PermissionDeniedError) return new Error("This API key isn't allowed to use Claude. Check it in the Anthropic Console.");
  if (err instanceof Anthropic.RateLimitError) return new Error("Too many requests right now. Please wait a minute and try again.");
  if (err instanceof Anthropic.APIConnectionError) return new Error("Couldn't reach Anthropic. Check your internet connection.");
  if (err instanceof Anthropic.BadRequestError && /credit balance/i.test(err.message)) {
    return new Error("Your Anthropic account is out of credits. Add credits at console.anthropic.com, then try again.");
  }
  if (err instanceof Anthropic.APIError) return new Error(`The AI service returned an error (${err.status ?? "unknown"}). Please try again later.`);
  return err instanceof Error ? err : new Error(String(err));
}

export async function reviewWithKey(apiKey: string, text: string, ageBand: AgeBand): Promise<AiReview> {
  try {
    return await runReview(client(apiKey), text, ageBand);
  } catch (err) {
    throw friendly(err);
  }
}

/** Checks a key without generating anything (looking up a model is free). */
export async function testKey(apiKey: string): Promise<void> {
  try {
    await client(apiKey).models.retrieve(DEFAULT_MODEL);
  } catch (err) {
    throw friendly(err);
  }
}
