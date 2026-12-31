import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dir, owner } from "../scripts/local.mjs";

const root = "http://127.0.0.1:3100";
const password = readFileSync(join(dir, "tai-khoan.txt"), "utf8").match(
  /Mật khẩu: (\S+)/,
)[1];
let cookie = "";
async function api(route, expected, body, withCSRF = true) {
  const res = await fetch(root + "/api/" + route, {
    method: body ? "POST" : "GET",
    headers: {
      cookie,
      origin: root,
      "Content-Type": "application/json",
      ...(withCSRF ? { "X-Requested-With": "XMLHttpRequest" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const response = await res.json();
  assert.equal(
    res.status,
    expected,
    route + " " + res.status + " " + (response.message || ""),
  );
  if (route === "auth/login" && expected === 200) {
    assert.match(res.headers.get("set-cookie"), /HttpOnly/i);
    cookie = res.headers.get("set-cookie").split(";")[0];
  }
  return response;
}
test("9 migrations, 4 roles, 17 permissions, 26 tables and isolated sample data", async () => {
  const db = await owner();
  try {
    assert.deepEqual(
      (
        await db.query(`select
      (select count(*)::int from schema_migrations) migrations,
      (select count(*)::int from roles) roles,
      (select count(*)::int from permissions) permissions,
      (select count(*)::int from pg_tables where schemaname='public') tables,
      (select count(*)::int from permits where not is_sample) real`)
      ).rows[0],
      { migrations: 9, roles: 4, permissions: 17, tables: 26, real: 0 },
    );
  } finally {
    await db.end();
  }
});
test("Session, validation, duplicate prevention, audit log and logout", async () => {
  assert.equal((await api("health", 200)).status, "ok");
  await api("auth/me", 401);
  await api("permits", 401);
  const account = { username: "demo.gp", password };
  await api("auth/login", 403, account, false);
  await api("auth/login", 200, account);
  try {
    assert.equal((await api("auth/me", 200)).username, "demo.gp");
    const sample = {
      issueDate: "2026-01-01",
      issuerType: "KHU",
      authorityId: (await api("catalogs/authorities", 200))[0].id,
      organizationId: (await api("catalogs/organizations", 200))[0].id,
      routeId: (await api("catalogs/routes", 200))[0].id,
      officeId: (await api("offices", 200)).find((o) => o.isActive).id,
      permitNo: "01/GP-MAU",
      workName: "Sửa chữa mặt đường đoạn Km12+000 – Km12+500",
      startDate: "2026-01-01",
      endDate: "2027-12-31",
      kmStartM: 12000,
      kmEndM: 12500,
    };
    await api("permits", 403, sample, false);
    await api("permits", 400, { ...sample, endDate: "2026-02-30" });
    await api("permits", 400, { ...sample, kmEndM: 5 });
    const existing = (await api("permits?q=01%2FGP-MAU", 200)).items.find(
      (x) => x.permitNo === sample.permitNo,
    );
    const record = existing || (await api("permits", 201, sample));
    const item = await api("permits/" + record.id, 200);
    assert.equal(item.workName, sample.workName);
    assert.equal(item.endDate, sample.endDate);
    await api("permits", 409, { ...sample, permitNo: " 01/gp-mau " });
    assert.equal(
      (await api("permits?q=01%2FGP-MAU", 200)).items.filter(
        (x) => x.id === record.id,
      ).length,
      1,
    );
    const db = await owner();
    try {
      assert.equal(
        (
          await db.query(
            "SELECT 1 FROM audit_logs WHERE entity='permit' AND entity_id=$1 AND action='CREATE'",
            [record.id],
          )
        ).rowCount,
        1,
      );
    } finally {
      await db.end();
    }
  } finally {
    await api("auth/logout", 200, {});
  }
  await api("auth/me", 401);
  await api("permits", 401);
});
