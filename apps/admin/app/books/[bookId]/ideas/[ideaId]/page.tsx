import { notFound } from "next/navigation";

import { DataErrorNotice } from "@/components/data-error-notice";
import { IdeaEditor } from "@/components/idea-editor";
import { PreflightNotice } from "@/components/preflight-notice";
import { getIdeaEditorData } from "@/lib/content-store";
import { runAdminPreflight } from "@/lib/preflight";

export default async function IdeaEditorPage({
  params
}: {
  params: Promise<{ bookId: string; ideaId: string }>;
}) {
  const { bookId, ideaId } = await params;

  const preflight = await runAdminPreflight();

  if (!preflight.ok) {
    return (
      <main className="pageShell">
        <PreflightNotice result={preflight} />
      </main>
    );
  }

  let data;

  try {
    data = await getIdeaEditorData(bookId, ideaId);
  } catch (error) {
    return (
      <main className="pageShell">
        <DataErrorNotice
          message={
            error instanceof Error
              ? error.message
              : "아이디어 편집 데이터를 불러오는 중 오류가 발생했습니다."
          }
        />
      </main>
    );
  }

  if (!data?.book || !data.idea) {
    notFound();
  }

  return (
    <main className="pageShell">
      <IdeaEditor
        assetBase={data.assetBase}
        book={data.book}
        idea={data.idea}
        pages={data.pages}
      />
    </main>
  );
}
