import { bookInputSchema } from "@shortbook/content";

import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  ensureUniqueBookSlug,
  humanizeSupabaseErrorMessage,
  jsonError,
  mapBookInputToRecord,
  parseBody
} from "@/lib/route-helpers";

export async function POST(request: Request) {
  try {
    const parsed = await parseBody(request, bookInputSchema);

    if ("error" in parsed) {
      return parsed.error;
    }

    const supabase = getSupabaseAdmin();
    const slug = await ensureUniqueBookSlug(supabase, parsed.data);
    const { data, error } = await supabase
      .from("books")
      .insert(mapBookInputToRecord({ ...parsed.data, slug }))
      .select("*")
      .single();

    if (error) {
      return jsonError(humanizeSupabaseErrorMessage(error.message), 500);
    }

    return Response.json({ book: data });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "책 생성에 실패했습니다.", 500);
  }
}
