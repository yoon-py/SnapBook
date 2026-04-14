import type {
  BookRecord,
  IdeaPageRecord,
  IdeaRecord
} from "@shortbook/content";

import {
  getStoragePublicBase,
  getSupabaseAdmin,
  hasAdminSupabaseConfig
} from "./supabase-admin";

function toReadableError(error: {
  message?: string | null;
  details?: string | null;
  hint?: string | null;
  code?: string | null;
}) {
  const parts = [
    error.message?.trim(),
    error.details?.trim(),
    error.hint?.trim(),
    error.code ? `code: ${error.code}` : null
  ].filter(Boolean);

  return new Error(parts.join(" | ") || "Supabase query failed.");
}

export async function listBooks() {
  if (!hasAdminSupabaseConfig()) {
    return [];
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from("books").select("*").order("sort_order", {
    ascending: true
  });

  if (error) {
    throw toReadableError(error);
  }

  return (data ?? []) as BookRecord[];
}

export async function getBookEditorData(bookId: string) {
  if (!hasAdminSupabaseConfig()) {
    return null;
  }

  const supabase = getSupabaseAdmin();
  const [bookResult, ideasResult] = await Promise.all([
    supabase.from("books").select("*").eq("id", bookId).maybeSingle(),
    supabase
      .from("ideas")
      .select("*")
      .eq("book_id", bookId)
      .order("sort_order", { ascending: true })
  ]);

  if (bookResult.error) {
    throw toReadableError(bookResult.error);
  }

  if (ideasResult.error) {
    throw toReadableError(ideasResult.error);
  }

  return {
    book: (bookResult.data ?? null) as BookRecord | null,
    ideas: (ideasResult.data ?? []) as IdeaRecord[],
    assetBase: getStoragePublicBase()
  };
}

export async function getIdeaEditorData(bookId: string, ideaId: string) {
  if (!hasAdminSupabaseConfig()) {
    return null;
  }

  const supabase = getSupabaseAdmin();
  const [bookResult, ideaResult, pagesResult] = await Promise.all([
    supabase.from("books").select("*").eq("id", bookId).maybeSingle(),
    supabase
      .from("ideas")
      .select("*")
      .eq("id", ideaId)
      .eq("book_id", bookId)
      .maybeSingle(),
    supabase
      .from("idea_pages")
      .select("*")
      .eq("idea_id", ideaId)
      .order("sort_order", { ascending: true })
  ]);

  if (bookResult.error) {
    throw toReadableError(bookResult.error);
  }

  if (ideaResult.error) {
    throw toReadableError(ideaResult.error);
  }

  if (pagesResult.error) {
    throw toReadableError(pagesResult.error);
  }

  return {
    book: (bookResult.data ?? null) as BookRecord | null,
    idea: (ideaResult.data ?? null) as IdeaRecord | null,
    pages: (pagesResult.data ?? []) as IdeaPageRecord[],
    assetBase: getStoragePublicBase()
  };
}
