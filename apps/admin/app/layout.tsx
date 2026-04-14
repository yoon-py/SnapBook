import type { Metadata } from "next";
import Link from "next/link";

import "./globals.css";

export const metadata: Metadata = {
  title: "ShortBook CMS",
  description: "ShortBook mobile content management"
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body suppressHydrationWarning>
        <div className="appShell">
          <header className="appHeader">
            <div className="appHeaderInner">
              <Link className="brand" href="/books">
                <span className="eyebrow">ShortBook CMS</span>
                <strong>모바일 콘텐츠 편집기</strong>
                <span>Expo 앱과 같은 Supabase 콘텐츠를 편집합니다.</span>
              </Link>

              <nav className="headerNav">
                <Link className="navLink" href="/books">
                  책 목록
                </Link>
                <Link className="button" href="/books/new">
                  새 책 만들기
                </Link>
              </nav>
            </div>
          </header>

          {children}
        </div>
      </body>
    </html>
  );
}
