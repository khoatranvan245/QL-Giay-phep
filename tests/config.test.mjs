import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import {
  databaseUrl,
  isDemoDatabase,
  postgresOptions,
  poolLimit,
} from "../src/lib/postgres-config.mjs";

const demo = "postgresql://gp_web@127.0.0.1:55432/giayphep_phase2";
const remote = "postgresql://gp_web.project@pool.example.test:6543/postgres";

test("Only the demo cluster triggers local startup", () => {
  assert.equal(isDemoDatabase(databaseUrl(demo)), true);
  for (const value of [
    remote,
    demo.replace("127.0.0.1", "db.example.test"),
    demo + "/other",
    demo.replace("gp_web", "postgres"),
  ]) {
    assert.equal(isDemoDatabase(databaseUrl(value)), false);
  }
  assert.equal(postgresOptions(demo).ssl, false);
  assert.throws(() => databaseUrl("not-a-url"), /DATABASE_URL/);
});

test("Remote PostgreSQL verifies TLS and prevents connection overrides", () => {
  assert.equal(postgresOptions(remote).ssl.rejectUnauthorized, true);
  assert.equal(
    postgresOptions(remote + "?sslmode=require").ssl.rejectUnauthorized,
    true,
  );
  assert.throws(() => postgresOptions(remote + "?sslmode=disable"));
  assert.throws(() => postgresOptions(remote + "?host=localhost"));
  assert.throws(() => postgresOptions(demo + "?host=other"));
});

test("Migration derives a session connection only for Supabase shared poolers", () => {
  const pool =
    "postgresql://postgres.project@aws-1-test.pooler.supabase.com:6543/postgres";
  assert.equal(
    new URL(postgresOptions(pool, true).connectionString).port,
    "5432",
  );
  assert.equal(new URL(postgresOptions(pool).connectionString).port, "6543");
  assert.throws(() => postgresOptions("", true), /DATABASE_URL/);
  assert.throws(
    () => postgresOptions(remote.replace("gp_web", "postgres"), true),
    /5432/,
  );
  assert.throws(() => postgresOptions(demo, true), /quản trị/);
});

test("Connection pool limits can be configured", () => {
  const previous = process.env.DB_POOL_MAX;
  try {
    process.env.DB_POOL_MAX = "3";
    assert.equal(poolLimit(), 3);
    process.env.DB_POOL_MAX = "0";
    assert.throws(() => poolLimit(), /DB_POOL_MAX/);
  } finally {
    if (previous === undefined) delete process.env.DB_POOL_MAX;
    else process.env.DB_POOL_MAX = previous;
  }
});

test("External database predev runs without local tools, migration or network", () => {
  const result = spawnSync(process.execPath, ["scripts/predev.mjs"], {
    encoding: "utf8",
    env: {
      ...process.env,
      DATABASE_URL: remote,
      JWT_SECRET: "x".repeat(32),
      PG_BIN: "not-installed",
      GP_LOCAL_AUTOSTART: "true",
    },
  });
  assert.equal(result.status, 0, result.stderr);
});

test("Application database access stays inside Prisma", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const { join } = await import("node:path");
  for (const file of readdirSync("src", { recursive: true })) {
    if (!/\.[jt]sx?$/.test(file)) continue;
    const source = readFileSync(join("src", file), "utf8");
    assert.doesNotMatch(
      source,
      /(?:from\s+|(?:import|require)\s*\(\s*)["']pg["']|\$(?:query|execute)RawUnsafe\b/,
      file,
    );
  }
});
