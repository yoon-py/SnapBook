import Link from "next/link";

import { DataErrorNotice } from "@/components/data-error-notice";
import { PreflightNotice } from "@/components/preflight-notice";
import { listBooks } from "@/lib/content-store";
import { runAdminPreflight } from "@/lib/preflight";

export default async function BooksPage() {
  const preflight = await runAdminPreflight();
  if (!preflight.ok) {
    return (
      <main className="pageShell">
        <PreflightNotice result={preflight} />
      </main>
    );
  }

  let books;

  try {
    books = await listBooks();
  } catch (error) {
    return (
      <main className="pageShell">
        <DataErrorNotice
          message={
            error instanceof Error
              ? error.message
              : "책 목록을 읽는 중 오류가 발생했습니다."
          }
        />
      </main>
    );
  }

  return (
    <main className="pageShell">
      <div className="pageTitleRow">
        <div>
          <span className="eyebrow">LIBRARY</span>
          <h1>책 카탈로그</h1>
          <p className="pageLead">
            모바일 앱과 같은 Supabase 데이터를 기준으로 책과 정렬 순서를 관리합니다.
          </p>
        </div>
        <div className="row">
          <Link className="ghostButton" href="/books/import">
            AI로 가져오기
          </Link>
          <Link className="button" href="/books/new">
            새 책 만들기
          </Link>
        </div>
      </div>

      <div className="tableList">
        {books.length === 0 ? (
          <div className="panel">
            <span className="eyebrow">EMPTY</span>
            <h2>아직 등록된 책이 없습니다.</h2>
            <p>첫 책을 만들고 챕터와 페이지를 연결하면 모바일 앱에서 바로 읽을 수 있습니다.</p>
          </div>
        ) : (
          books.map((book) => (
            <Link className="tableCard" href={`/books/${book.id}`} key={book.id}>
              <div>
                <div className="row" style={{ marginBottom: 8 }}>
                  <span className="badge published">공개 중</span>
                  <span className="muted">{(book.content_mode ?? "insight") === "novel" ? "novel" : "insight"}</span>
                  <span className="muted">order {book.sort_order}</span>
                </div>
                <h3>{book.title}</h3>
                <p>
                  {book.subtitle ? (
                    <>
                      {book.subtitle}
                      <br />
                    </>
                  ) : null}
                  {book.author} · {book.category}
                </p>
              </div>
              <span className="previewListArrow">›</span>
            </Link>
          ))
        )}
      </div>
    </main>
  );
}
