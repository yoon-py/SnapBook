import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  aiImportRequestSchema,
  buildImportRecords,
  generateInsightLessonPlan
} from "@/lib/ai-import";
import {
  humanizeSupabaseErrorMessage,
  jsonError,
  mapBookInputToRecord,
  mapIdeaInputToRecord,
  mapPageInputToRecord,
  parseBody
} from "@/lib/route-helpers";

export async function POST(request: Request) {
  let createdBookId: string | null = null;

  try {
    const parsed = await parseBody(request, aiImportRequestSchema);

    if ("error" in parsed) {
      return parsed.error;
    }

    const input = aiImportRequestSchema.parse(parsed.data);

    const supabase = getSupabaseAdmin();
    const [{ data: bookRows, error: bookListError }, { data: orderRow, error: orderError }] =
      await Promise.all([
        supabase.from("books").select("slug"),
        supabase
          .from("books")
          .select("sort_order")
          .order("sort_order", { ascending: false })
          .limit(1)
      ]);

    if (bookListError || orderError) {
      return jsonError(
        bookListError?.message ?? orderError?.message ?? "기존 책 정보를 읽지 못했습니다.",
        500
      );
    }

    const generated = await generateInsightLessonPlan(input);
    const records = await buildImportRecords(
      generated,
      input,
      (orderRow?.[0]?.sort_order ?? -1) + 1,
      new Set((bookRows ?? []).map((row) => row.slug))
    );

    const { data: createdBook, error: createBookError } = await supabase
      .from("books")
      .insert(mapBookInputToRecord(records.book))
      .select("id")
      .single();

    if (createBookError || !createdBook?.id) {
      return jsonError(
        humanizeSupabaseErrorMessage(
          createBookError?.message ?? "책을 저장하지 못했습니다."
        ),
        500
      );
    }

    createdBookId = createdBook.id;

    for (const [index, item] of records.ideas.entries()) {
      const { data: createdIdea, error: createIdeaError } = await supabase
        .from("ideas")
        .insert(mapIdeaInputToRecord(item.idea, createdBook.id))
        .select("id")
        .single();

      if (createIdeaError || !createdIdea?.id) {
        throw new Error(
          humanizeSupabaseErrorMessage(
            createIdeaError?.message ??
              `${index + 1}번째 아이디어를 저장하지 못했습니다.`
          )
        );
      }

      const pageRows = item.pages.map((page) =>
        mapPageInputToRecord(page, createdIdea.id)
      );

      const { error: createPagesError } = await supabase
        .from("idea_pages")
        .insert(pageRows);

      if (createPagesError) {
        throw new Error(
          humanizeSupabaseErrorMessage(
            `${index + 1}번째 아이디어의 페이지를 저장하지 못했습니다: ${createPagesError.message}`
          )
        );
      }
    }

    return Response.json({
      book: {
        id: createdBook.id
      },
      meta: {
        chapters: records.ideas.length
      }
    });
  } catch (error) {
    if (createdBookId) {
      const supabase = getSupabaseAdmin();
      await supabase.from("books").delete().eq("id", createdBookId);
    }

    return jsonError(
      error instanceof Error ? error.message : "AI 책 가져오기에 실패했습니다.",
      500
    );
  }
}
