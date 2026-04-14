import { getStorageBucket, getSupabaseAdmin, hasAdminSupabaseConfig } from "@/lib/supabase-admin";

export interface AdminPreflightIssue {
  code: string;
  title: string;
  message: string;
  action?: string;
}

export interface AdminPreflightResult {
  ok: boolean;
  issues: AdminPreflightIssue[];
}

function issue(
  code: string,
  title: string,
  message: string,
  action?: string
): AdminPreflightIssue {
  return { code, title, message, action };
}

function humanizeCheckError(message: string) {
  if (message.includes("content_mode")) {
    return issue(
      "missing-novel-migration",
      "소설 모드 migration이 빠졌습니다",
      "books.content_mode 컬럼이 없어 현재 코드와 데이터베이스 스키마가 맞지 않습니다.",
      "Supabase SQL Editor에서 supabase/migrations/20260312_add_novel_mode.sql 을 실행하세요."
    );
  }

  if (
    message.includes('relation "public.books" does not exist') ||
    message.includes('relation "books" does not exist') ||
    message.includes('relation "public.ideas" does not exist') ||
    message.includes('relation "ideas" does not exist') ||
    message.includes('relation "public.idea_pages" does not exist') ||
    message.includes('relation "idea_pages" does not exist')
  ) {
    return issue(
      "missing-init-migration",
      "초기 migration이 빠졌습니다",
      "books, ideas, idea_pages 테이블이 아직 만들어지지 않았습니다.",
      "Supabase SQL Editor에서 supabase/migrations/20260312_shortbook_init.sql 을 먼저 실행하세요."
    );
  }

  return issue(
    "supabase-query-failed",
    "Supabase 점검에 실패했습니다",
    message,
    "환경 변수와 service role key, Supabase 프로젝트 상태를 확인하세요."
  );
}

export async function runAdminPreflight(options?: { requireOpenAI?: boolean }) {
  const issues: AdminPreflightIssue[] = [];

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    issues.push(
      issue(
        "missing-supabase-url",
        "NEXT_PUBLIC_SUPABASE_URL이 없습니다",
        "관리자 웹이 Supabase 주소를 읽지 못하고 있습니다.",
        "루트 .env.local 에 NEXT_PUBLIC_SUPABASE_URL 을 넣고 admin 서버를 다시 띄우세요."
      )
    );
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    issues.push(
      issue(
        "missing-service-role",
        "SUPABASE_SERVICE_ROLE_KEY가 없습니다",
        "관리자 CMS는 쓰기 작업과 preflight 점검에 service role key가 필요합니다.",
        "루트 .env.local 에 SUPABASE_SERVICE_ROLE_KEY 를 넣고 admin 서버를 다시 띄우세요."
      )
    );
  }

  if (!process.env.SUPABASE_STORAGE_BUCKET) {
    issues.push(
      issue(
        "missing-storage-bucket",
        "SUPABASE_STORAGE_BUCKET이 없습니다",
        "표지 업로드는 Storage bucket 이름이 필요합니다.",
        "루트 .env.local 에 SUPABASE_STORAGE_BUCKET=shortbook-assets 를 넣으세요."
      )
    );
  }

  if (options?.requireOpenAI && !process.env.OPENAI_API_KEY) {
    issues.push(
      issue(
        "missing-openai-key",
        "OPENAI_API_KEY가 없습니다",
        "AI 소설 구조화는 OpenAI API 키가 있어야 실행됩니다.",
        "루트 .env.local 에 OPENAI_API_KEY 를 넣고 admin 서버를 다시 띄우세요."
      )
    );
  }

  if (issues.length > 0 || !hasAdminSupabaseConfig()) {
    return { ok: false, issues } satisfies AdminPreflightResult;
  }

  const supabase = getSupabaseAdmin();
  const storageBucket = getStorageBucket();

  const [booksCheck, ideasCheck, pagesCheck, bucketsCheck] = await Promise.all([
    supabase.from("books").select("id, content_mode", { head: true, count: "exact" }).limit(1),
    supabase.from("ideas").select("id", { head: true, count: "exact" }).limit(1),
    supabase.from("idea_pages").select("id, type", { head: true, count: "exact" }).limit(1),
    supabase.storage.listBuckets()
  ]);

  for (const result of [booksCheck, ideasCheck, pagesCheck]) {
    if (result.error) {
      issues.push(humanizeCheckError(result.error.message));
    }
  }

  if (bucketsCheck.error) {
    issues.push(
      issue(
        "storage-check-failed",
        "Storage bucket 상태를 확인하지 못했습니다",
        bucketsCheck.error.message,
        "service role key와 Supabase Storage 권한을 확인하세요."
      )
    );
  } else if (!(bucketsCheck.data ?? []).some((bucket) => bucket.name === storageBucket)) {
    issues.push(
      issue(
        "missing-storage-bucket-resource",
        "Storage bucket이 없습니다",
        `${storageBucket} bucket 이 아직 Supabase 프로젝트에 없습니다.`,
        "Supabase Dashboard > Storage 에서 bucket 을 만들거나 20260312_shortbook_init.sql 을 다시 확인하세요."
      )
    );
  }

  const dedupedIssues = Array.from(
    new Map(issues.map((item) => [item.code, item])).values()
  );

  return {
    ok: dedupedIssues.length === 0,
    issues: dedupedIssues
  } satisfies AdminPreflightResult;
}
