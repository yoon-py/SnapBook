export function DataErrorNotice({
  title = "Supabase 데이터를 읽지 못했습니다",
  message
}: {
  title?: string;
  message: string;
}) {
  return (
    <div className="panel setupNotice">
      <span className="eyebrow">DATA ERROR</span>
      <h2>{title}</h2>
      <p>{message}</p>
      <p className="muted" style={{ marginTop: 12 }}>
        보통은 아직 Supabase migration을 실행하지 않았거나, service role key가 잘못됐을 때 이 화면이 나옵니다.
      </p>
      <p className="muted" style={{ marginTop: 8 }}>
        먼저 <code>supabase/migrations/20260312_shortbook_init.sql</code> 내용을 Supabase{" "}
        <code>SQL Editor</code>에서 실행했는지 확인하세요.
      </p>
      <p className="muted" style={{ marginTop: 8 }}>
        이미 초기 세팅이 끝난 프로젝트라면{" "}
        <code>supabase/migrations/20260312_add_novel_mode.sql</code>도 실행해야 합니다.
      </p>
    </div>
  );
}
