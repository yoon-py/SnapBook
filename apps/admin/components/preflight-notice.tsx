import type { AdminPreflightResult } from "@/lib/preflight";

export function PreflightNotice({
  result,
  title = "관리자 실행 전 점검에서 문제가 발견됐습니다"
}: {
  result: AdminPreflightResult;
  title?: string;
}) {
  return (
    <div className="panel setupNotice">
      <span className="eyebrow">PREFLIGHT</span>
      <h2>{title}</h2>
      <p>
        기능을 실행하기 전에 필요한 환경 변수, migration, Storage 상태를 먼저
        검사했습니다. 아래 항목을 해결해야 같은 종류의 오류가 반복되지 않습니다.
      </p>
      <div style={{ display: "grid", gap: 14, marginTop: 18 }}>
        {result.issues.map((item) => (
          <div
            key={item.code}
            style={{
              border: "1px solid rgba(74, 33, 8, 0.12)",
              borderRadius: 18,
              padding: "14px 16px",
              background: "#fffaf3"
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.08em", color: "#8a5d17" }}>
              {item.code}
            </div>
            <div style={{ marginTop: 6, fontSize: 20, fontWeight: 700, color: "#2d1408" }}>
              {item.title}
            </div>
            <p style={{ marginTop: 8 }}>{item.message}</p>
            {item.action ? (
              <p className="muted" style={{ marginTop: 8 }}>
                {item.action}
              </p>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
