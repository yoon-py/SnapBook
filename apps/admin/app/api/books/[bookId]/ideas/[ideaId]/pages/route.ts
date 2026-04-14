import { ideaPageInputSchema } from "@shortbook/content";

import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { jsonError, mapPageInputToRecord, parseBody } from "@/lib/route-helpers";

export async function POST(
  request: Request,
  context: { params: Promise<{ ideaId: string }> }
) {
  try {
    const { ideaId } = await context.params;
    const parsed = await parseBody(request, ideaPageInputSchema);

    if ("error" in parsed) {
      return parsed.error;
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("idea_pages")
      .insert(mapPageInputToRecord(parsed.data, ideaId))
      .select("*")
      .single();

    if (error) {
      return jsonError(error.message, 500);
    }

    return Response.json({ page: data });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "페이지 생성에 실패했습니다.", 500);
  }
}
