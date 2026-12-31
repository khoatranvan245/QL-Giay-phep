import nextEnv from "@next/env";
import {
  databaseUrl,
  isDemoDatabase,
  postgresOptions,
  poolLimit,
} from "../src/lib/postgres-config.mjs";

nextEnv.loadEnvConfig(process.cwd(), true);
try {
  const url = databaseUrl(process.env.DATABASE_URL);
  postgresOptions(url.href);
  poolLimit();
  if ((process.env.JWT_SECRET?.length ?? 0) < 32)
    throw Error("JWT_SECRET cần ít nhất 32 ký tự");
  if (
    !process.env.VERCEL &&
    isDemoDatabase(url) &&
    process.env.GP_LOCAL_AUTOSTART !== "false"
  ) {
    const { startDemo } = await import("./start-demo.mjs");
    startDemo();
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
