import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { owner, dir } from "../scripts/local.mjs";
import { migrate } from "../scripts/migrate.mjs";

// Scratch databases only. Neither the source nor the destination comes from .env.
const admin = await owner("postgres");
const created = [];
async function create() {
  const name = "gp_restore_test_" + randomBytes(10).toString("hex");
  await admin.query("CREATE DATABASE " + name);
  created.push(name);
  return name;
}
function pgTool(name, args, input) {
  const exe = process.env.PG_BIN ? join(process.env.PG_BIN, name) : name;
  const env = {
    ...process.env,
    PGPASSWORD: readFileSync(join(dir, "owner-password"), "utf8").trim(),
  };
  const result = spawnSync(
    exe,
    [
      "--host=127.0.0.1",
      "--port=55432",
      "--username=gp_owner",
      "--no-password",
      ...args,
    ],
    { input, env, windowsHide: true, maxBuffer: 16 * 1024 * 1024 },
  );
  if (result.status !== 0)
    throw Error(
      name +
        " failed: " +
        (result.error?.code || result.stderr?.toString().slice(0, 300)),
    );
  return result.stdout;
}
try {
  const src = await create(),
    dest = await create();
  const source = await owner(src);
  try {
    await migrate(source);
    await source.query(
      "INSERT INTO offices(code,name,is_sample) VALUES ('CHECK','Recovery',false)",
    );
  } finally {
    await source.end();
  }
  const archive = pgTool("pg_dump", ["--format=custom", "--dbname=" + src]);
  pgTool(
    "pg_restore",
    ["--single-transaction", "--exit-on-error", "--dbname=" + dest],
    archive,
  );
  const restored = await owner(dest);
  try {
    assert.equal(
      (await restored.query("SELECT name FROM offices WHERE code='CHECK'"))
        .rows[0].name,
      "Recovery",
    );
    assert.equal(
      (await restored.query("SELECT * FROM schema_migrations")).rowCount,
      9,
    );
    assert.equal(
      (await restored.query("SELECT * FROM permissions")).rowCount,
      17,
    );
    assert.equal(
      (await restored.query("SELECT * FROM permit_status_v")).rowCount,
      0,
    );
    console.log("Local scratch database backup and restore OK");
  } finally {
    await restored.end();
  }
} finally {
  for (const name of created)
    if (/^gp_restore_test_[a-f0-9]{20}$/.test(name))
      await admin.query("DROP DATABASE " + name);
  await admin.end();
}
