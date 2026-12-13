// Loaded only when someone uses AI feedback, so the SDK never weighs down the offline app.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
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

const TranscriptionSchema = z.object({
  /** The essay exactly as written, paragraphs separated by blank lines. */
  text: z.string(),
  /** How confidently the writing could be read overall. */
  legibility: z.enum(["clear", "mostly_clear", "hard_to_read", "no_writing"]),
  /** Short note for the writer, e.g. which page was blurry. Empty when there is nothing to say. */
  note: z.string(),
});
export type Transcription = z.infer<typeof TranscriptionSchema>;

const TRANSCRIBE_PROMPT = `You transcribe photos of student essays so a writing coach can assess them.

The images are the pages of one essay, in order. Transcribe the writing exactly as the student wrote it:
- Keep every spelling, grammar, punctuation and capitalization mistake. Do not correct, improve or complete anything: the transcription will be assessed, so fixing errors would hide what the student needs to learn.
- Keep the student's paragraph breaks, separated by a blank line. Join lines that only wrap because the page ran out of room.
- Skip words that are clearly crossed out. Include the title if there is one, on its own first line.
- If a word can't be read, write [?] in its place. Never guess whole sentences.
- Ignore anything that isn't the student's essay (printed worksheet instructions, page numbers, doodles, teacher marks).

If the images contain no essay writing, return empty text with legibility "no_writing" and say what you see in the note.`;

/** Reads a handwritten or printed essay from photos, preserving the writer's own mistakes. */
export async function transcribeWithKey(apiKey: string, images: { data: string; mediaType: "image/jpeg" }[]): Promise<Transcription> {
  try {
    const response = await client(apiKey).beta.messages.parse({
      model: DEFAULT_MODEL,
      max_tokens: 16000,
      system: TRANSCRIBE_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            ...images.flatMap((img, i) => [
              { type: "text" as const, text: `Page ${i + 1}:` },
              { type: "image" as const, source: { type: "base64" as const, media_type: img.mediaType, data: img.data } },
            ]),
            { type: "text" as const, text: "Transcribe this essay." },
          ],
        },
      ],
      output_config: { effort: "low", format: betaZodOutputFormat(TranscriptionSchema) },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
    if (response.stop_reason === "refusal") throw new Error("The AI declined to read these photos.");
    if (response.stop_reason === "max_tokens") throw new Error("The essay is too long to read from photos in one go. Try fewer pages.");
    const result = TranscriptionSchema.safeParse(response.parsed_output);
    if (!result.success) throw new Error("Couldn't read the photos. Please try again.");
    return result.data;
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
