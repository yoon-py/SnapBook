import { ideaInputSchema } from "@shortbook/content";

import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  ensureUniqueIdeaSlug,
  humanizeSupabaseErrorMessage,
  jsonError,
  mapIdeaInputToRecord,
  parseBody
} from "@/lib/route-helpers";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ bookId: string; ideaId: string }> }
) {
  try {
    const { bookId, ideaId } = await context.params;
    const parsed = await parseBody(request, ideaInputSchema);

    if ("error" in parsed) {
      return parsed.error;
    }

    const supabase = getSupabaseAdmin();
    const slug = await ensureUniqueIdeaSlug(supabase, bookId, parsed.data, ideaId);
    const { data, error } = await supabase
      .from("ideas")
      .update(mapIdeaInputToRecord({ ...parsed.data, slug }, bookId))
      .eq("id", ideaId)
      .eq("book_id", bookId)
      .select("*")
      .single();

    if (error) {
      return jsonError(humanizeSupabaseErrorMessage(error.message), 500);
    }

    return Response.json({ idea: data });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "아이디어 저장에 실패했습니다.", 500);
  }
}
