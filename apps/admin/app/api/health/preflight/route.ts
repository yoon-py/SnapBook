import { runAdminPreflight } from "@/lib/preflight";

export async function GET() {
  try {
    const result = await runAdminPreflight();
    return Response.json(result, { status: result.ok ? 200 : 503 });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        issues: [
          {
            code: "preflight-route-failed",
            title: "preflight 실행에 실패했습니다",
            message:
              error instanceof Error
                ? error.message
                : "알 수 없는 preflight 오류가 발생했습니다."
          }
        ]
      },
      { status: 500 }
    );
  }
}
