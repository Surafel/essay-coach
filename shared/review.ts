import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { systemPrompt } from "./prompt";
import { AiReviewSchema, type AgeBand, type AiReview } from "./types";

export const DEFAULT_MODEL = "claude-sonnet-5-5";

/** A review failure with a message that is safe to show the writer. */
export class ReviewError extends Error {
  constructor(
    message: string,
    readonly kind: "refused" | "tooLong" | "invalid",
  ) {
    super(message);
  }
}

/**
 * Asks Claude for a structured, age-aware review of one essay.
 * Shared by the browser (with the user's own key) and the optional Node proxy server.
 * API errors (bad key, rate limits, network) are thrown as the SDK's typed errors.
 */
export async function runReview(client: Anthropic, text: string, ageBand: AgeBand, model = DEFAULT_MODEL): Promise<AiReview> {
  const response = await client.beta.messages.parse({
    model,
    max_tokens: 16000,
    system: systemPrompt(ageBand),
    messages: [{ role: "user", content: `<essay>\n${text}\n</essay>` }],
    output_config: { effort: "medium", format: betaZodOutputFormat(AiReviewSchema) },
    // On a safety-classifier decline, let the API retry on its recommended fallback model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });

  if (response.stop_reason === "refusal") throw new ReviewError("The AI reviewer declined to review this essay.", "refused");
  if (response.stop_reason === "max_tokens") throw new ReviewError("The review was too long to finish. Try a shorter essay.", "tooLong");
  // Validate again with the full schema (score ranges etc.) before trusting the output.
  const review = AiReviewSchema.safeParse(response.parsed_output);
  if (!review.success) throw new ReviewError("The AI returned an unexpected response. Please try again.", "invalid");
  return review.data;
}
