import { databaseUrl, isDemoDatabase } from "./postgres-config.mjs";
function isSample() {
  if (process.env.VERCEL || !process.env.DATABASE_URL) return false;
  const url = databaseUrl(process.env.DATABASE_URL);
  return (
    isDemoDatabase(url) ||
    (process.env.GP_TEST === "1" &&
      url.hostname === "127.0.0.1" &&
      url.port === "55432" &&
      /^\/gp_roles_test_[a-f0-9]{16}$/.test(url.pathname) &&
      process.env.GP_TEST_REAL !== "1")
  );
}
export const sampleData = isSample();
