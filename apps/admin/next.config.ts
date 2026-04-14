import path from "node:path";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function createNextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    transpilePackages: ["@shortbook/content"],
    serverExternalPackages: ["@supabase/supabase-js", "mammoth"],
    outputFileTracingRoot: path.join(__dirname, "../..")
  };
}
