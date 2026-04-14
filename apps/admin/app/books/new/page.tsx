import { CreateBookForm } from "@/components/create-book-form";
import { PreflightNotice } from "@/components/preflight-notice";
import { runAdminPreflight } from "@/lib/preflight";

export default async function NewBookPage() {
  const preflight = await runAdminPreflight();

  return (
    <main className="pageShell">
      {!preflight.ok ? <PreflightNotice result={preflight} /> : <CreateBookForm />}
    </main>
  );
}
