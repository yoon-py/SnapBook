import type { ZodType } from "zod";
import type { BookInput, IdeaInput, IdeaPageInput } from "@shortbook/content";
import type { SupabaseClient } from "@supabase/supabase-js";

export function jsonError(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

export function humanizeSupabaseErrorMessage(message: string) {
  if (message.includes("content_mode")) {
    return "Supabase에 books.content_mode 컬럼이 없습니다. SQL Editor에서 supabase/migrations/20260312_add_novel_mode.sql 을 실행한 뒤 다시 시도하세요.";
  }

  if (message.includes("duplicate key value violates unique constraint")) {
    return "같은 제목으로 생성된 항목이 있어 주소 키를 자동으로 조정하지 못했습니다. 다시 시도해 주세요.";
  }

  return message;
}

function formatValidationError(
  flattened: ReturnType<import("zod").ZodError["flatten"]>
) {
  const fieldMessages = Object.entries(flattened.fieldErrors)
    .flatMap(([field, messages]) =>
      (messages ?? []).filter(Boolean).map((message) => `${field}: ${message}`)
    );

  return [...flattened.formErrors, ...fieldMessages].join(", ");
}

export async function parseBody<T>(request: Request, schema: ZodType<T>) {
  const payload = await request.json();
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    const flattened = parsed.error.flatten();

    return {
      error: Response.json(
        {
          error: formatValidationError(flattened) || "잘못된 요청입니다."
        },
        { status: 400 }
      )
    };
  }

  return {
    data: parsed.data
  };
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9가-힣\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function makeUniqueSlug(base: string, used: Set<string>, fallbackPrefix: string) {
  const normalizedBase = slugify(base) || `${fallbackPrefix}-${used.size + 1}`;
  let candidate = normalizedBase;
  let suffix = 2;

  while (used.has(candidate)) {
    candidate = `${normalizedBase}-${suffix}`;
    suffix += 1;
  }

  used.add(candidate);
  return candidate;
}

export async function ensureUniqueBookSlug(
  supabase: SupabaseClient,
  input: { slug?: string | null; title: string },
  excludeBookId?: string
) {
  let query = supabase.from("books").select("slug, id");

  if (excludeBookId) {
    query = query.neq("id", excludeBookId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(humanizeSupabaseErrorMessage(error.message));
  }

  return makeUniqueSlug(
    input.slug?.trim() || input.title.trim(),
    new Set((data ?? []).map((row) => row.slug)),
    "book"
  );
}

export async function ensureUniqueIdeaSlug(
  supabase: SupabaseClient,
  bookId: string,
  input: { slug?: string | null; title: string },
  excludeIdeaId?: string
) {
  let query = supabase.from("ideas").select("slug, id").eq("book_id", bookId);

  if (excludeIdeaId) {
    query = query.neq("id", excludeIdeaId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(humanizeSupabaseErrorMessage(error.message));
  }

  return makeUniqueSlug(
    input.slug?.trim() || input.title.trim(),
    new Set((data ?? []).map((row) => row.slug)),
    "chapter"
  );
}

export function mapBookInputToRecord(input: BookInput) {
  return {
    slug: input.slug,
    title: input.title,
    subtitle: input.subtitle?.trim() || null,
    author: input.author,
    category: input.category,
    description: input.description,
    cover_image_path: input.coverImagePath?.trim() || null,
    theme_json: input.theme,
    content_mode: input.contentMode ?? "insight",
    status: input.status,
    sort_order: input.sortOrder
  };
}

export function mapIdeaInputToRecord(input: IdeaInput, bookId: string) {
  return {
    book_id: bookId,
    slug: input.slug,
    title: input.title,
    duration_min: input.durationMin,
    thumbnail_path: input.thumbnailPath?.trim() || null,
    status: input.status,
    sort_order: input.sortOrder
  };
}

export function mapPageInputToRecord(input: IdeaPageInput, ideaId: string) {
  return {
    idea_id: ideaId,
    type: input.type,
    sort_order: input.sortOrder,
    kicker: input.kicker?.trim() || null,
    title: input.title?.trim() || null,
    body: input.body?.trim() || null,
    image_path: input.imagePath?.trim() || null,
    bullets_json: input.bullets?.filter(Boolean) ?? null,
    question: input.question?.trim() || null,
    choices_json: input.choices?.filter(Boolean) ?? null,
    correct_choice:
      typeof input.correctChoice === "number" ? input.correctChoice : null,
    explanation: input.explanation?.trim() || null,
    cta_label: input.ctaLabel?.trim() || null,
    source_refs_json: input.sourceRefs?.filter(Boolean) ?? null
  };
}
