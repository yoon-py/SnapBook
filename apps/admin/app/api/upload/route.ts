import { getStorageBucket, getSupabaseAdmin } from "@/lib/supabase-admin";
import { jsonError } from "@/lib/route-helpers";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") ?? "uploads");

    if (!(file instanceof File)) {
      return jsonError("업로드할 파일이 없습니다.");
    }

    const bytes = await file.arrayBuffer();
    const extension = file.name.includes(".")
      ? file.name.split(".").pop()
      : "bin";
    const path = `${folder.replace(/^\/+|\/+$/g, "")}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
    const supabase = getSupabaseAdmin();
    const bucket = getStorageBucket();
    const { error } = await supabase.storage
      .from(bucket)
      .upload(path, bytes, {
        contentType: file.type,
        upsert: false
      });

    if (error) {
      return jsonError(error.message, 500);
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(path);

    return Response.json({
      path,
      publicUrl: data.publicUrl
    });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "파일 업로드에 실패했습니다.", 500);
  }
}
