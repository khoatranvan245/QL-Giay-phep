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

test("Migration cannot fall back to runtime credentials or transaction pooler", () => {
  assert.throws(() => postgresOptions("", true), /DIRECT_DATABASE_URL/);
  assert.throws(() => postgresOptions(remote, true), /5432/);
  assert.equal(
    postgresOptions(remote.replace("6543", "5432"), true).ssl
      .rejectUnauthorized,
    true,
  );
  const result = spawnSync(process.execPath, ["scripts/migrate.mjs"], {
    encoding: "utf8",
    env: { ...process.env, DATABASE_URL: demo, DIRECT_DATABASE_URL: "" },
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /DIRECT_DATABASE_URL/);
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
      DIRECT_DATABASE_URL: "",
    },
  });
  assert.equal(result.status, 0, result.stderr);
});
