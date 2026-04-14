import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

function loadDotEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");

  if (!fs.existsSync(envPath)) {
    return;
  }

  const source = fs.readFileSync(envPath, "utf8");

  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");

    if (separatorIndex < 0) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();

    if (!key || process.env[key]) {
      continue;
    }

    let value = line.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

function fail(message) {
  console.error(`FAIL  ${message}`);
  process.exitCode = 1;
}

function pass(message) {
  console.log(`PASS  ${message}`);
}

function warn(message) {
  console.warn(`WARN  ${message}`);
}

function requireEnv(name) {
  const value = process.env[name];

  if (!value) {
    fail(`${name} is missing`);
    return null;
  }

  pass(`${name} is set`);
  return value;
}

async function main() {
  loadDotEnvLocal();

  const supabaseUrl = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
  const storageBucket =
    process.env.SUPABASE_STORAGE_BUCKET ?? "shortbook-assets";
  const mobileUrl = requireEnv("EXPO_PUBLIC_SUPABASE_URL");
  const mobileAnonKey = requireEnv("EXPO_PUBLIC_SUPABASE_ANON_KEY");

  if (!process.env.OPENAI_API_KEY) {
    warn("OPENAI_API_KEY is missing. AI import will not work.");
  } else {
    pass("OPENAI_API_KEY is set");
  }

  if (!supabaseUrl || !serviceRoleKey || !mobileUrl || !mobileAnonKey) {
    process.exit(process.exitCode ?? 1);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const mobileClient = createClient(mobileUrl, mobileAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  const [booksCheck, ideasCheck, pagesCheck, bucketsCheck] = await Promise.all([
    adminClient.from("books").select("id, content_mode", { head: true, count: "exact" }).limit(1),
    adminClient.from("ideas").select("id", { head: true, count: "exact" }).limit(1),
    adminClient.from("idea_pages").select("id, type", { head: true, count: "exact" }).limit(1),
    adminClient.storage.listBuckets()
  ]);

  for (const [label, result] of [
    ["books.content_mode", booksCheck],
    ["ideas", ideasCheck],
    ["idea_pages.type", pagesCheck]
  ]) {
    if (result.error) {
      fail(`${label} check failed: ${result.error.message}`);
    } else {
      pass(`${label} check passed`);
    }
  }

  if (bucketsCheck.error) {
    fail(`storage bucket listing failed: ${bucketsCheck.error.message}`);
  } else if (!(bucketsCheck.data ?? []).some((bucket) => bucket.name === storageBucket)) {
    fail(`storage bucket ${storageBucket} is missing`);
  } else {
    pass(`storage bucket ${storageBucket} exists`);
  }

  const [mobileBooks, mobileIdeas, mobilePages] = await Promise.all([
    mobileClient.from("books").select("id").eq("status", "published").limit(1),
    mobileClient.from("ideas").select("id").eq("status", "published").limit(1),
    mobileClient.from("idea_pages").select("id").limit(1)
  ]);

  for (const [label, result] of [
    ["mobile books read", mobileBooks],
    ["mobile ideas read", mobileIdeas],
    ["mobile pages read", mobilePages]
  ]) {
    if (result.error) {
      fail(`${label} failed: ${result.error.message}`);
    } else {
      pass(`${label} passed`);
    }
  }

  if (process.exitCode && process.exitCode !== 0) {
    console.error("\nSmoke checks found problems. Fix the failing item before editing more content.");
    process.exit(process.exitCode);
  }

  console.log("\nAll stack smoke checks passed.");
}

main().catch((error) => {
  fail(error instanceof Error ? error.message : "Unknown smoke test error");
  process.exit(process.exitCode ?? 1);
});
