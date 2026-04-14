import { reorderInputSchema } from "@shortbook/content";

import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { jsonError, parseBody } from "@/lib/route-helpers";

export async function POST(request: Request) {
  try {
    const parsed = await parseBody(request, reorderInputSchema);

    if ("error" in parsed) {
      return parsed.error;
    }

    const supabase = getSupabaseAdmin();

    for (const item of parsed.data.items) {
      const { error } = await supabase
        .from("idea_pages")
        .update({ sort_order: item.sortOrder })
        .eq("id", item.id);

      if (error) {
        return jsonError(error.message, 500);
      }
    }

    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "페이지 순서 저장에 실패했습니다.", 500);
  }
}
