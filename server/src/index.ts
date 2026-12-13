import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { serve } from "@hono/node-server";
import { getConnInfo } from "@hono/node-server/conninfo";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { AiReviewSchema, ReviewRequestSchema } from "../../shared/types";
import { systemPrompt } from "./prompt";

const PORT = Number(process.env.PORT ?? 8787);
const MODEL = process.env.CLAUDE_MODEL ?? "claude-sonnet-5-5";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? "http://localhost:5173,http://localhost:4173").split(",");
const RATE_LIMIT_PER_HOUR = Number(process.env.RATE_LIMIT_PER_HOUR ?? 20);

// Reads ANTHROPIC_API_KEY (or an `ant auth login` profile) from the environment.
const client = new Anthropic();

const app = new Hono();
app.use("/api/*", cors({ origin: ALLOWED_ORIGINS, allowMethods: ["POST", "GET"] }));

app.get("/api/health", (c) => c.json({ ok: true, model: MODEL }));

/** Simple fixed-window rate limit per client IP, so a public deployment can't run up the bill. */
const hits = new Map<string, { count: number; resetAt: number }>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.resetAt < now) {
    hits.set(ip, { count: 1, resetAt: now + 3_600_000 });
    return false;
  }
  entry.count++;
  return entry.count > RATE_LIMIT_PER_HOUR;
}

app.post("/api/review", bodyLimit({ maxSize: 200 * 1024 }), async (c) => {
  const ip = getConnInfo(c).remote.address ?? "unknown";
  if (rateLimited(ip)) return c.json({ error: "Too many reviews this hour. Please try again later." }, 429);

  const body = ReviewRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "Send { text, ageBand } with a non-empty essay under 30,000 characters." }, 400);
  const { text, ageBand } = body.data;

  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      system: systemPrompt(ageBand),
      messages: [{ role: "user", content: `<essay>\n${text}\n</essay>` }],
      output_config: { effort: "medium", format: betaZodOutputFormat(AiReviewSchema) },
      // On a safety-classifier decline, let the API retry on its recommended fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });

    if (response.stop_reason === "refusal") {
      return c.json({ error: "The AI reviewer declined to review this essay." }, 422);
    }
    if (response.stop_reason === "max_tokens") {
      return c.json({ error: "The review was too long to finish. Try a shorter essay." }, 502);
    }
    // Validate again with the full schema (score ranges etc.) before trusting the output.
    const review = AiReviewSchema.safeParse(response.parsed_output);
    if (!review.success) return c.json({ error: "The AI returned an unexpected response. Please try again." }, 502);
    return c.json(review.data);
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      return c.json({ error: "The server's Anthropic API key is missing or invalid." }, 503);
    }
    if (err instanceof Anthropic.RateLimitError) {
      return c.json({ error: "The AI service is busy. Please try again in a minute." }, 503);
    }
    if (err instanceof Anthropic.APIError) {
      console.error("Claude API error", err.status, err.message);
      return c.json({ error: "The AI service returned an error." }, 502);
    }
    if (err instanceof Anthropic.APIConnectionError) {
      return c.json({ error: "Could not reach the AI service." }, 502);
    }
    throw err;
  }
});

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`Essay Coach API on http://localhost:${info.port} (model: ${MODEL})`);
});
