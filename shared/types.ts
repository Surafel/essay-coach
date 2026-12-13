import { z } from "zod";

export const AGE_BANDS = ["8-10", "11-13", "14-16", "17+"] as const;
export type AgeBand = (typeof AGE_BANDS)[number];

export const SKILLS = [
  "ideas",
  "organization",
  "fluency",
  "wordChoice",
  "conventions",
  "voice",
] as const;
export type Skill = (typeof SKILLS)[number];

export const SKILL_LABELS: Record<Skill, string> = {
  ideas: "Ideas & content",
  organization: "Organization",
  fluency: "Sentence fluency",
  wordChoice: "Word choice",
  conventions: "Conventions",
  voice: "Voice & audience",
};

/** Exercise shapes shared by the offline bank, the essay-based generator and the AI review. */
export const ExerciseSchema = z.object({
  id: z.string(),
  skill: z.enum(SKILLS),
  type: z.enum(["mcq", "fix", "combine", "rewrite", "transition", "vocab"]),
  title: z.string(),
  prompt: z.string(),
  /** Source text the learner works on (a sentence or short passage). */
  text: z.string().optional(),
  /** For mcq / transition / vocab: the choices. */
  options: z.array(z.string()).optional(),
  /** Index into options for choice exercises. */
  answerIndex: z.number().int().optional(),
  /** Model answer for free-text exercises. */
  modelAnswer: z.string().optional(),
  /** Self-check list shown after a free-text answer. */
  checklist: z.array(z.string()).optional(),
  explanation: z.string().optional(),
});
export type Exercise = z.infer<typeof ExerciseSchema>;

/** What the Claude proxy returns. Validated on the server and again in the browser. */
export const AiReviewSchema = z.object({
  scores: z.object({
    ideas: z.number().int().min(1).max(4),
    organization: z.number().int().min(1).max(4),
    fluency: z.number().int().min(1).max(4),
    wordChoice: z.number().int().min(1).max(4),
    conventions: z.number().int().min(1).max(4),
    voice: z.number().int().min(1).max(4),
  }),
  summary: z.string(),
  strengths: z.array(z.string()),
  improvements: z.array(
    z.object({
      skill: z.enum(SKILLS),
      quote: z.string(),
      explanation: z.string(),
      suggestion: z.string(),
    }),
  ),
  exercises: z.array(
    z.object({
      skill: z.enum(SKILLS),
      type: z.enum(["mcq", "fix", "combine", "rewrite", "transition", "vocab"]),
      title: z.string(),
      prompt: z.string(),
      text: z.string(),
      options: z.array(z.string()),
      answerIndex: z.number().int(),
      modelAnswer: z.string(),
    }),
  ),
});
export type AiReview = z.infer<typeof AiReviewSchema>;

export const ReviewRequestSchema = z.object({
  text: z.string().min(1).max(30000),
  ageBand: z.enum(AGE_BANDS),
});
export type ReviewRequest = z.infer<typeof ReviewRequestSchema>;
