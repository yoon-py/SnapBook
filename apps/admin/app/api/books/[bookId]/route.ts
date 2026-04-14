import { bookInputSchema } from "@shortbook/content";

import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  ensureUniqueBookSlug,
  humanizeSupabaseErrorMessage,
  jsonError,
  mapBookInputToRecord,
  parseBody
} from "@/lib/route-helpers";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ bookId: string }> }
) {
  try {
    const { bookId } = await context.params;
    const parsed = await parseBody(request, bookInputSchema);

    if ("error" in parsed) {
      return parsed.error;
    }

    const supabase = getSupabaseAdmin();
    const slug = await ensureUniqueBookSlug(supabase, parsed.data, bookId);
    const { data, error } = await supabase
      .from("books")
      .update(mapBookInputToRecord({ ...parsed.data, slug }))
      .eq("id", bookId)
      .select("*")
      .single();

    if (error) {
      return jsonError(humanizeSupabaseErrorMessage(error.message), 500);
    }

    return Response.json({ book: data });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "책 저장에 실패했습니다.", 500);
  }
}
