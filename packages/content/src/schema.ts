import { z } from "zod";

export const readerPageTypeSchema = z.enum([
  "story",
  "storyWithImage",
  "recap",
  "quizQuestion",
  "quizFeedback",
  "completion"
]);

export const storedReaderPageTypeSchema = z.enum([
  "story",
  "storyWithImage",
  "recap",
  "quizQuestion",
  "quizFeedback",
  "completion",
  "question",
  "answer"
]);

export const contentStatusSchema = z.literal("published");
export const contentModeSchema = z.enum(["insight", "novel"]);

export const bookThemeSchema = z.object({
  shell: z.string().min(1),
  surface: z.string().min(1),
  accent: z.string().min(1),
  accentStrong: z.string().min(1),
  glow: z.string().min(1),
  ink: z.string().min(1)
});

export const readerPageContentSchema = z.object({
  id: z.string().min(1),
  type: readerPageTypeSchema,
  title: z.string().optional(),
  body: z.string().optional(),
  image: z.string().optional(),
  bullets: z.array(z.string()).optional(),
  question: z.string().optional(),
  choices: z.array(z.string()).optional(),
  correctChoice: z.number().int().nonnegative().optional(),
  explanation: z.string().optional(),
  ctaLabel: z.string().optional(),
  kicker: z.string().optional(),
  note: z.string().optional(),
  sourceRefs: z.array(z.string()).optional()
});

export const ideaContentSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  order: z.number().int().nonnegative(),
  title: z.string().min(1),
  durationMin: z.number().int().positive(),
  estimatedDurationSec: z.number().int().positive().optional(),
  thumbnail: z.string().min(1),
  pages: z.array(readerPageContentSchema)
});

export const bookContentSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().optional().default(""),
  author: z.string().min(1),
  category: z.string().min(1),
  coverImage: z.string().min(1),
  theme: bookThemeSchema,
  description: z.string().min(1),
  ideas: z.array(ideaContentSchema),
  sourceId: z.string().optional(),
  contentMode: contentModeSchema.optional(),
  status: contentStatusSchema.optional()
});

export const bookRecordSchema = z.object({
  id: z.string().uuid().or(z.string().min(1)),
  slug: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().nullable().optional().default(""),
  author: z.string().min(1),
  category: z.string().min(1),
  description: z.string().min(1),
  cover_image_path: z.string().nullable(),
  theme_json: bookThemeSchema.nullable(),
  content_mode: contentModeSchema.nullable().optional(),
  status: contentStatusSchema,
  sort_order: z.number().int(),
  created_at: z.string(),
  updated_at: z.string()
});

export const ideaRecordSchema = z.object({
  id: z.string().uuid().or(z.string().min(1)),
  book_id: z.string().uuid().or(z.string().min(1)),
  slug: z.string().min(1),
  title: z.string().min(1),
  duration_min: z.number().int().positive(),
  thumbnail_path: z.string().nullable(),
  status: contentStatusSchema,
  sort_order: z.number().int(),
  created_at: z.string(),
  updated_at: z.string()
});

export const ideaPageRecordSchema = z.object({
  id: z.string().uuid().or(z.string().min(1)),
  idea_id: z.string().uuid().or(z.string().min(1)),
  type: storedReaderPageTypeSchema,
  sort_order: z.number().int(),
  kicker: z.string().nullable(),
  title: z.string().nullable(),
  body: z.string().nullable(),
  image_path: z.string().nullable(),
  bullets_json: z.array(z.string()).nullable(),
  question: z.string().nullable(),
  choices_json: z.array(z.string()).nullable(),
  correct_choice: z.number().int().nullable(),
  explanation: z.string().nullable(),
  cta_label: z.string().nullable(),
  source_refs_json: z.array(z.string()).nullable().optional(),
  created_at: z.string(),
  updated_at: z.string()
});

export const bookInputSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().optional().default(""),
  author: z.string().min(1),
  category: z.string().min(1),
  description: z.string().min(1),
  coverImagePath: z.string().nullable().optional(),
  theme: bookThemeSchema,
  contentMode: contentModeSchema.optional(),
  status: contentStatusSchema,
  sortOrder: z.number().int().nonnegative()
});

export const ideaInputSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  durationMin: z.number().int().positive(),
  thumbnailPath: z.string().nullable().optional(),
  status: contentStatusSchema,
  sortOrder: z.number().int().nonnegative()
});

export const ideaPageInputSchema = z.object({
  type: readerPageTypeSchema,
  sortOrder: z.number().int().nonnegative(),
  kicker: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  body: z.string().nullable().optional(),
  imagePath: z.string().nullable().optional(),
  bullets: z.array(z.string()).optional(),
  question: z.string().nullable().optional(),
  choices: z.array(z.string()).optional(),
  correctChoice: z.number().int().nonnegative().nullable().optional(),
  explanation: z.string().nullable().optional(),
  ctaLabel: z.string().nullable().optional(),
  sourceRefs: z.array(z.string()).optional()
});

export const reorderInputSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().min(1),
      sortOrder: z.number().int().nonnegative()
    })
  )
});

export type ReaderPageTypeSchema = z.infer<typeof readerPageTypeSchema>;
export type ContentStatusSchema = z.infer<typeof contentStatusSchema>;
export type ContentModeSchema = z.infer<typeof contentModeSchema>;
export type BookInputSchema = z.infer<typeof bookInputSchema>;
export type IdeaInputSchema = z.infer<typeof ideaInputSchema>;
export type IdeaPageInputSchema = z.infer<typeof ideaPageInputSchema>;
export type ReorderInputSchema = z.infer<typeof reorderInputSchema>;
