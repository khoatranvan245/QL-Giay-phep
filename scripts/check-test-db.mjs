import env from "@next/env";
import { databaseUrl, isDemoDatabase } from "../src/lib/postgres-config.mjs";
env.loadEnvConfig(process.cwd(), true);
if (!isDemoDatabase(databaseUrl(process.env.DATABASE_URL))) {
  console.error(
    "npm test chỉ dành cho database mẫu. Dùng npm run test:config, test:roles hoặc test:real.",
  );
  process.exitCode = 1;
}
