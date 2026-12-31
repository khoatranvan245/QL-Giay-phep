import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { dir } from "./local.mjs";

// Only manage an existing project cluster. Never initialize or seed it here.
export function startDemo() {
  const data = join(dir, "pg");
  const version = join(data, "PG_VERSION");
  if (!existsSync(version)) return;
  const file = process.platform === "win32" ? "pg_ctl.exe" : "pg_ctl";
  const major = readFileSync(version, "utf8").trim();
  const installed =
    process.env.ProgramFiles && /^\d+$/.test(major)
      ? join(process.env.ProgramFiles, "PostgreSQL", major, "bin", file)
      : null;
  const ctl = process.env.PG_BIN
    ? join(process.env.PG_BIN, file)
    : installed && existsSync(installed)
      ? installed
      : file;
  const run = (args) =>
    spawnSync(ctl, args, { windowsHide: true, stdio: "ignore" });
  const status = run(["status", "-D", data]);
  if (status.status === 0) return;
  if (status.error || status.status !== 3)
    throw Error(
      "Không kiểm tra được PostgreSQL local. Kiểm tra PATH hoặc PG_BIN.",
    );
  const result = run([
    "start",
    "-D",
    data,
    "-l",
    join(dir, "postgres.log"),
    "-o",
    "-h 127.0.0.1 -p 55432",
    "-w",
  ]);
  if (result.status !== 0)
    throw Error("Không bật được PostgreSQL. Xem data/phase2/postgres.log");
}
