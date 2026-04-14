import {
  demoBooks,
  mapBooksContent,
  type Book,
  type BookRecord,
  type IdeaPageRecord,
  type IdeaRecord
} from "@shortbook/content";

import {
  hasMobileSupabaseConfig,
  mobileStoragePublicBase,
  mobileSupabase
} from "./supabase";

export interface LibraryLoadResult {
  books: Book[];
  source: "supabase" | "demo";
  reason?: "missing-config" | "load-error" | "empty-library";
  note?: string;
}

export async function loadLibraryContent(): Promise<LibraryLoadResult> {
  if (!hasMobileSupabaseConfig || !mobileSupabase) {
    return {
      books: demoBooks,
      source: "demo",
      reason: "missing-config",
      note: "Supabase 설정이 없어 실제 라이브러리 대신 데모 책을 표시하고 있습니다."
    };
  }

  const [booksResult, ideasResult, pagesResult] = await Promise.all([
    mobileSupabase
      .from("books")
      .select("*")
      .eq("status", "published")
      .order("sort_order", { ascending: true }),
    mobileSupabase
      .from("ideas")
      .select("*")
      .eq("status", "published")
      .order("sort_order", { ascending: true }),
    mobileSupabase
      .from("idea_pages")
      .select("*")
      .order("sort_order", { ascending: true })
  ]);

  if (booksResult.error || ideasResult.error || pagesResult.error) {
    return {
      books: demoBooks,
      source: "demo",
      reason: "load-error",
      note: "Supabase 콘텐츠를 읽지 못해 데모 책으로 대체했습니다."
    };
  }

  const books = mapBooksContent(
    {
      books: (booksResult.data ?? []) as BookRecord[],
      ideas: (ideasResult.data ?? []) as IdeaRecord[],
      ideaPages: (pagesResult.data ?? []) as IdeaPageRecord[]
    },
    {
      publicUrlBase: mobileStoragePublicBase
    }
  );

  if (books.length === 0) {
    return {
      books: demoBooks,
      source: "demo",
      reason: "empty-library",
      note: "등록된 실제 책이 없어 데모 책을 보여주고 있습니다."
    };
  }

  return {
    books,
    source: "supabase"
  };
}
