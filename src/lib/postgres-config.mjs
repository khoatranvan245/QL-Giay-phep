// Shared by Next.js and the Node CLI. Never include the URL in an error.
export function databaseUrl(value, name = "DATABASE_URL") {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw Error(name + " thiếu hoặc không hợp lệ");
  }
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.hostname ||
    !url.username ||
    url.pathname.length < 2 ||
    url.hash
  )
    throw Error("Kiểm tra định dạng " + name);
  for (const key of url.searchParams.keys()) {
    if (!["sslmode", "application_name"].includes(key))
      throw Error(name + " chỉ hỗ trợ tham số sslmode và application_name");
  }
  return url;
}

export function isDemoDatabase(url) {
  return (
    ["127.0.0.1", "localhost"].includes(url.hostname) &&
    url.port === "55432" &&
    url.username === "gp_web" &&
    url.pathname === "/giayphep_phase2"
  );
}

export function postgresOptions(value, direct = false) {
  const url = databaseUrl(value);
  if (direct && url.username.split(".")[0] === "gp_web")
    throw Error("DATABASE_URL cần role quản trị để chạy migration");
  if (
    direct &&
    url.port === "6543" &&
    url.hostname.endsWith(".pooler.supabase.com")
  )
    url.port = "5432";
  if (direct && url.port === "6543")
    throw Error(
      "Migration cần kết nối trực tiếp hoặc Session pooler, cổng 5432",
    );
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  const mode = url.searchParams.get("sslmode");
  if (
    mode &&
    !["require", "verify-full"].includes(mode) &&
    !(local && mode === "disable")
  )
    throw Error("Cấu hình SSL PostgreSQL không được hỗ trợ");
  // pg parses sslmode after the explicit ssl object. Keep verification enabled.
  url.searchParams.delete("sslmode");
  const ca = process.env.PG_CA_CERT?.replaceAll("\\n", "\n");
  const tls = !local || mode === "require" || mode === "verify-full";
  return {
    connectionString: url.href,
    ssl: tls ? { rejectUnauthorized: true, ...(ca ? { ca } : {}) } : false,
  };
}

export function poolLimit() {
  const value = Number(process.env.DB_POOL_MAX || (process.env.VERCEL ? 2 : 4));
  if (!Number.isInteger(value) || value < 1 || value > 100)
    throw Error("DB_POOL_MAX phải là số nguyên từ 1 đến 100");
  return value;
}
