import { databaseUrl, isDemoDatabase } from "./lib/postgres-config.mjs";
export async function register() {
  if (
    process.env.NEXT_RUNTIME !== "nodejs" ||
    process.env.VERCEL ||
    process.env.GP_TEST === "1" ||
    process.env.NEXT_PHASE === "phase-production-build"
  )
    return;
  if (
    !process.env.DATABASE_URL ||
    !isDemoDatabase(databaseUrl(process.env.DATABASE_URL))
  )
    return;
  const { refreshAlerts } = await import("./services/operations/runtime.js");
  const tick = () =>
    refreshAlerts().catch(() =>
      console.error("Không cập nhật được cảnh báo cục bộ."),
    );
  setInterval(tick, 300000).unref();
  await tick();
}
