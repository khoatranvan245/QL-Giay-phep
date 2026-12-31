import env from "@next/env";
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import bcrypt from "bcryptjs";
import pg from "pg";
import { postgresOptions, databaseUrl } from "../src/lib/postgres-config.mjs";

env.loadEnvConfig(process.cwd(), true);
const url = databaseUrl(process.env.DATABASE_URL);
if (
  process.env.VERCEL ||
  !url.hostname.endsWith(".pooler.supabase.com") ||
  !url.username.startsWith("gp_web.")
)
  throw Error("Cần kết nối gp_web của Supabase trên máy quản trị");
const db = new pg.Client({
  ...postgresOptions(url.href),
  connectionTimeoutMillis: 10000,
});
const file = join(process.cwd(), "data", "admin-supabase.txt");
let written = false,
  committing = false;
try {
  await db.connect();
  await db.query("BEGIN");
  await db.query("SELECT pg_advisory_xact_lock(246300)");
  const existing = await db.query("SELECT 1 FROM users LIMIT 1");
  if (existing.rowCount) throw Error("Đã có tài khoản. Dừng khởi tạo.");
  const password = "Gp!9" + randomBytes(24).toString("base64url");
  const hash = await bcrypt.hash(password, 12);
  const {
    rows: [user],
  } = await db.query(
    "INSERT INTO users(username,full_name,password_hash,role_code,is_sample,must_change_password) VALUES('admin','Quản trị hệ thống',$1,'QUAN_TRI',false,true) RETURNING username,role_code,must_change_password,is_sample",
    [hash],
  );
  mkdirSync("data", { recursive: true });
  writeFileSync(
    file,
    "Supabase · Giấy phép thi công\nTài khoản: admin\nMật khẩu tạm: " +
      password +
      "\nĐổi ở lần đăng nhập đầu tiên rồi xóa tệp này.\n",
    { mode: 0o600, flag: "wx" },
  );
  written = true;
  committing = true;
  await db.query("COMMIT");
  console.log(user, file);
} catch (e) {
  await db.query("ROLLBACK").catch(() => {});
  if (written && !committing) unlinkSync(file);
  console.error(
    e.code || "Kiểm tra tài khoản và kết nối. Không ghi đè mật khẩu cũ.",
  );
  process.exitCode = 1;
} finally {
  await db.end();
}
