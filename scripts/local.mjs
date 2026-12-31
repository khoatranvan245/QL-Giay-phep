import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import pg from "pg";

export const dir = fileURLToPath(new URL("../data/phase2/", import.meta.url));
export const appEnv = fileURLToPath(new URL("../.env.local", import.meta.url));
export const dbName = "giayphep_phase2";
export function secret(file) {
  const path = join(dir, file);
  if (!existsSync(path))
    writeFileSync(path, randomBytes(32).toString("hex"), {
      flag: "wx",
      mode: 0o600,
    });
  return readFileSync(path, "utf8").trim();
}
export async function owner(database = dbName) {
  if (process.env.VERCEL)
    throw Error("Chỉ dùng cho PostgreSQL thử nghiệm trên máy.");
  const client = new pg.Client({
    host: "127.0.0.1",
    port: 55432,
    user: "gp_owner",
    database,
    ssl: false,
    password: readFileSync(join(dir, "owner-password"), "utf8").trim(),
    connectionTimeoutMillis: 5000,
  });
  await client.connect();
  return client;
}
export function configure(password) {
  const url = "postgresql://gp_web:" + password + "@127.0.0.1:55432/" + dbName;
  if (!existsSync(appEnv)) {
    writeFileSync(
      appEnv,
      "DATABASE_URL=" +
        url +
        "\nJWT_SECRET=" +
        randomBytes(32).toString("hex") +
        "\n",
      { flag: "wx", mode: 0o600 },
    );
  }
  if (
    !readFileSync(appEnv, "utf8")
      .split(/\r?\n/)
      .includes("DATABASE_URL=" + url)
  )
    throw Error("Đã có .env.local khác. Dừng để bảo vệ cấu hình.");
}
