import { existsSync } from "node:fs";
import { join } from "node:path";
import { loadEnvFile } from "node:process";
import { getCACertificates, setDefaultCACertificates } from "node:tls";
import { defineConfig } from "prisma/config";

function studioUrl() {
  const local = join(process.cwd(), ".env.local");
  if (existsSync(local)) loadEnvFile(local);
  const value = process.env.DATABASE_URL;
  if (!value) throw new Error("Thiếu DATABASE_URL trong .env.local");
  if (!URL.canParse(value)) throw new Error("DATABASE_URL không hợp lệ");
  const url = new URL(value);
  // Studio uses postgres.js with session-scoped prepared statements.
  if (url.hostname.endsWith(".pooler.supabase.com") && url.port === "6543") {
    url.port = "5432";
  }
  if (url.hostname.endsWith(".supabase.com") || url.hostname.endsWith(".supabase.co")) {
    const ca = process.env.PG_CA_CERT?.replaceAll("\\n", "\n").trim();
    if (ca) setDefaultCACertificates([...getCACertificates(), ca]);
    url.searchParams.set("sslmode", "verify-full");
  }
  return url.href;
}

// Keep local credentials out of schema generation and migration commands.
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: process.argv.includes("studio") ? studioUrl() : process.env.DATABASE_URL,
  },
});
