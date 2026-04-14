import { notFound } from "next/navigation";

import { DataErrorNotice } from "@/components/data-error-notice";
import { BookEditor } from "@/components/book-editor";
import { PreflightNotice } from "@/components/preflight-notice";
import { getBookEditorData } from "@/lib/content-store";
import { runAdminPreflight } from "@/lib/preflight";

export default async function BookEditorPage({
  params
}: {
  params: Promise<{ bookId: string }>;
}) {
  const { bookId } = await params;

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
    data = await getBookEditorData(bookId);
  } catch (error) {
    return (
      <main className="pageShell">
        <DataErrorNotice
          message={
            error instanceof Error
              ? error.message
              : "책 편집 데이터를 불러오는 중 오류가 발생했습니다."
          }
        />
      </main>
    );
  }

  if (!data?.book) {
    notFound();
  }

  return (
    <main className="pageShell">
      <BookEditor assetBase={data.assetBase} book={data.book} ideas={data.ideas} />
    </main>
  );
}
