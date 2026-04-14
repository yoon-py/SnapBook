import { ideaInputSchema } from "@shortbook/content";

import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  ensureUniqueIdeaSlug,
  humanizeSupabaseErrorMessage,
  jsonError,
  mapIdeaInputToRecord,
  parseBody
} from "@/lib/route-helpers";

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> }
) {
  try {
    const { bookId } = await context.params;
    const parsed = await parseBody(request, ideaInputSchema);

    if ("error" in parsed) {
      return parsed.error;
    }

    const supabase = getSupabaseAdmin();
    const slug = await ensureUniqueIdeaSlug(supabase, bookId, parsed.data);
    const { data, error } = await supabase
      .from("ideas")
      .insert(mapIdeaInputToRecord({ ...parsed.data, slug }, bookId))
      .select("*")
      .single();

    if (error) {
      return jsonError(humanizeSupabaseErrorMessage(error.message), 500);
    }

    return Response.json({ idea: data });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "아이디어 생성에 실패했습니다.", 500);
  }
}
