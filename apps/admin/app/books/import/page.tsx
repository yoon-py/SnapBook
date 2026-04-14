import Link from "next/link";

import { AIImportBookForm } from "@/components/ai-import-book-form";
import { PreflightNotice } from "@/components/preflight-notice";
import { runAdminPreflight } from "@/lib/preflight";

export default async function ImportBookPage() {
  const preflight = await runAdminPreflight({ requireOpenAI: true });

  if (!preflight.ok) {
    return (
      <main className="pageShell">
        <PreflightNotice result={preflight} />
      </main>
    );
  }

  return (
    <main className="pageShell">
      <div className="pageTitleRow">
        <div>
          <span className="eyebrow">AI IMPORT</span>
          <h1>원문으로 소설 만들기</h1>
          <p className="pageLead">
            수동으로 챕터와 페이지를 하나씩 입력하지 않고, 원문과 목차를 붙여넣어
            본문 중심 세로 리더 구조로 바로 생성합니다.
          </p>
        </div>

        <div className="row">
          <Link className="ghostButton" href="/books">
            책 목록
          </Link>
          <Link className="ghostButton" href="/books/new">
            수동 생성
          </Link>
        </div>
      </div>

      <AIImportBookForm />
    </main>
  );
}
