export function SetupNotice({
  title = "Supabase 설정이 필요합니다",
  body = "환경 변수만으로는 부족합니다. Supabase SQL Editor에서 초기 migration도 실행해야 합니다."
}: {
  title?: string;
  body?: string;
}) {
  return (
    <div className="panel setupNotice">
      <span className="eyebrow">SETUP</span>
      <h2>{title}</h2>
      <p>{body}</p>
      <ol
        style={{
          marginTop: 16,
          paddingLeft: 20,
          display: "grid",
          gap: 8
        }}
      >
        <li>
          루트 <code>/.env.local</code>에 <code>NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
          <code>SUPABASE_SERVICE_ROLE_KEY</code>, <code>SUPABASE_STORAGE_BUCKET</code>{" "}
          값을 넣습니다.
        </li>
        <li>
          Supabase Dashboard의 <code>SQL Editor</code>에서{" "}
          <code>supabase/migrations/20260312_shortbook_init.sql</code> 파일 내용을 그대로 실행합니다.
        </li>
        <li>
          이미 초기 migration을 실행한 프로젝트라면{" "}
          <code>supabase/migrations/20260312_add_novel_mode.sql</code>도 이어서 실행합니다.
        </li>
        <li>
          위 SQL이 <code>books</code>, <code>ideas</code>, <code>idea_pages</code>{" "}
          테이블과 <code>shortbook-assets</code> storage bucket, 읽기 정책을 같이 만듭니다.
        </li>
        <li>그다음 관리자 웹을 새로고침하면 됩니다.</li>
      </ol>
    </div>
  );
}
