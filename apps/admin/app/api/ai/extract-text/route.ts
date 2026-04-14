import mammoth from "mammoth";

import { jsonError } from "@/lib/route-helpers";

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function isDocx(file: File) {
  return file.type === DOCX_MIME || file.name.toLowerCase().endsWith(".docx");
}

function isPlainText(file: File) {
  const name = file.name.toLowerCase();
  return (
    file.type.startsWith("text/") ||
    name.endsWith(".txt") ||
    name.endsWith(".md")
  );
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return jsonError("읽을 파일이 없습니다.");
    }

    if (file.size > 10 * 1024 * 1024) {
      return jsonError("문서 파일은 10MB 이하만 업로드할 수 있습니다.");
    }

    let text = "";

    if (isDocx(file)) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const result = await mammoth.extractRawText({ buffer });
      text = result.value;
    } else if (isPlainText(file)) {
      text = await file.text();
    } else {
      return jsonError("현재는 docx, txt, md 파일만 지원합니다.");
    }

    const normalized = text
      .replace(/\r\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    if (!normalized) {
      return jsonError("문서에서 읽을 수 있는 텍스트를 찾지 못했습니다.");
    }

    return Response.json({
      text: normalized,
      fileName: file.name
    });
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "문서 텍스트 추출에 실패했습니다.",
      500
    );
  }
}
