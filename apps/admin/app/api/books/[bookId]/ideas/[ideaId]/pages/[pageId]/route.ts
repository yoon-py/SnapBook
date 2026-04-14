import { ideaPageInputSchema } from "@shortbook/content";

import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { jsonError, mapPageInputToRecord, parseBody } from "@/lib/route-helpers";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ ideaId: string; pageId: string }> }
) {
  try {
    const { ideaId, pageId } = await context.params;
    const parsed = await parseBody(request, ideaPageInputSchema);

    if ("error" in parsed) {
      return parsed.error;
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("idea_pages")
      .update(mapPageInputToRecord(parsed.data, ideaId))
      .eq("id", pageId)
      .eq("idea_id", ideaId)
      .select("*")
      .single();

    if (error) {
      return jsonError(error.message, 500);
    }

    return Response.json({ page: data });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "페이지 저장에 실패했습니다.", 500);
  }
}
