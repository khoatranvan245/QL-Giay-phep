import { fillPermit, mobileCheck } from "./ui.mjs";
import { checkOperations } from "./operations.mjs";
import { checkPermits } from "./permits.mjs";
// A fresh database per run keeps password and role changes away from the local demo.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import {
  existsSync,
  readFileSync,
  readdirSync,
  mkdtempSync,
  unlinkSync,
  rmdirSync,
} from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { dir, owner } from "../scripts/local.mjs";
import { migrateDirect } from "../scripts/migrate.mjs";
import { seed } from "../scripts/seed.mjs";

const real = process.argv.includes("--real");
const dbName = "gp_roles_test_" + randomBytes(8).toString("hex");
const port = 3199,
  root = "http://127.0.0.1:" + port;
const initial = {},
  passwords = {};
const randomPassword = () => "Gp5" + randomBytes(14).toString("hex");
const admin = await owner("postgres");
const temp = mkdtempSync(join(dir, "roles-test-"));
let created = false,
  server,
  requests = 0;
function client() {
  let cookie = "";
  return async function call(
    path,
    status = 200,
    body,
    method = body ? "POST" : "GET",
  ) {
    const raw = Buffer.isBuffer(body);
    const response = await fetch(root + "/api/" + path, {
      method,
      headers: {
        cookie,
        origin: root,
        "X-Requested-With": "XMLHttpRequest",
        "Content-Type": raw ? "application/octet-stream" : "application/json",
        ...(raw ? { "X-File-Name": "file.pdf" } : {}),
      },
      body: raw ? body : body ? JSON.stringify(body) : undefined,
    });
    const data = response.headers
      .get("content-type")
      ?.includes("application/json")
      ? await response.json()
      : Buffer.from(await response.arrayBuffer());
    assert.ok(
      [status].flat().includes(response.status),
      method +
        " " +
        path +
        " got " +
        response.status +
        " " +
        (data.message ?? ""),
    );
    const h = response.headers.get("set-cookie");
    if (h) cookie = h.split(";")[0];
    requests++;
    return data;
  };
}
async function login(username, password) {
  const api = client();
  await api("auth/login", 200, { username, password });
  return api;
}
async function run() {
  const sessions = {};
  for (const name of ["admin", "qltcgt", "qlbt", "vp1", "vp2", "vp3", "vp4"]) {
    const api = await login(name, initial[name]);
    sessions[name] = api;
    const u = await api("auth/me");
    assert.equal(u.mustChangePassword, true);
    assert.equal(u.officeIds.length, name.startsWith("vp") ? 1 : 0);
    assert.equal((await api("permits", 403)).code, "MUST_CHANGE_PASSWORD");
    await api("auth/change-password", 400, {
      currentPassword: initial[name],
      newPassword: "short",
    });
    const old = await login(name, initial[name]);
    passwords[name] = randomPassword();
    await api("auth/change-password", 200, {
      currentPassword: initial[name],
      newPassword: passwords[name],
    });
    await old("auth/me", 401);
    assert.equal((await api("auth/me")).mustChangePassword, false);
  }
  console.log("OK: 7 first logins, mandatory changes, session rotation");
  const { admin: a, qltcgt: q, qlbt: b, vp1: v, vp2: v2 } = sessions;
  const units = await a("offices"),
    matrix = await a("roles/matrix");
  assert.equal(units.length, 4);
  assert.equal(matrix.roles.length, 4);
  assert.equal(matrix.permissions.length, 17);
  assert.equal(matrix.grants.length, 41);
  for (const [name, api] of Object.entries(sessions)) {
    const u = await api("auth/me");
    assert.deepEqual(
      u.permissions.sort(),
      matrix.grants
        .filter((g) => g.roleCode === u.roleCode)
        .map((g) => g.permissionCode)
        .sort(),
    );
    await api("users", name === "admin" ? 200 : 403);
    await api("roles/matrix", name.startsWith("vp") ? 403 : 200);
    await api("audit-logs", ["admin", "qltcgt"].includes(name) ? 200 : 403);
  }
  await v("offices", 403, { code: "TEST", name: "Văn phòng thử" });
  const extra = await q("offices", 201, {
    code: "TEST",
    name: "Văn phòng thử",
  });
  await q("offices", 409, { code: "test", name: "Trùng mã" });
  await a("offices/" + extra.id, 200, { isActive: false }, "PATCH");
  await a("offices/" + units[0].id, 409, { isActive: false }, "PATCH");
  const p = {
    issueDate: "2026-11-30",
    issuerType: "KHU",
    authorityId: (await v("catalogs/authorities"))[0].id,
    organizationId: (await v("catalogs/organizations"))[0].id,
    routeId: (await v("catalogs/routes"))[0].id,
    permitNo: "TEST-OFFICE",
    workName: "Hồ sơ thử",
    startDate: "2026-12-01",
    endDate: "2027-05-01",
    kmStartM: 1,
    kmEndM: 22,
    officeId: units[0].id,
  };
  await b("permits", 403, p);
  await a("permits", 403, p);
  await v2("permits", 403, p);
  await v("permits", 400, { ...p, confirmed: true });
  const permit = await v("permits", 201, p);
  assert.equal((await v2("permits/" + permit.id)).confirmed, false);
  const central = await q("permits", 201, { ...p, permitNo: "TEST-CORE" });
  assert.equal((await b("permits/" + central.id)).confirmed, true);
  console.log("OK: matrix, 4 roles, cross-office reads and write restrictions");
  const me = await a("auth/me");
  await a("users/" + me.id, 400, { isActive: false }, "PATCH");
  await a(
    "users/" + me.id,
    400,
    { roleCode: "VAN_PHONG", officeIds: [units[0].id] },
    "PATCH",
  );
  const user = {
    username: "test.actor",
    fullName: "Cán bộ thử",
    roleCode: "VAN_PHONG",
    password: randomPassword(),
  };
  await v("users", 403, user);
  await a("users", 400, user);
  await a("users", 400, { ...user, officeIds: [extra.id] });
  const valid = { ...user, officeIds: [units[0].id, units[1].id] };
  const demo = await a("users", 201, valid);
  await a("users", 409, valid);
  const path = "users/" + demo.id;
  assert.equal((await a(path)).offices.length, 2);
  assert.equal((await a("users?q=actor&role=VAN_PHONG")).total, 1);
  const fixture = await owner(dbName);
  try {
    await fixture.query("UPDATE users SET failed_attempts=4 WHERE id=$1", [
      demo.id,
    ]);
  } finally {
    await fixture.end();
  }
  await client()("auth/login", 401, {
    username: user.username,
    password: randomPassword(),
  });
  assert.equal((await a(path)).isLocked, true);
  await client()("auth/login", 429, {
    username: user.username,
    password: user.password,
  });
  await v(path + "/unlock", 403, {});
  await a(path + "/unlock", 200, {});
  assert.equal((await a(path)).isLocked, false);
  const acct = await login(user.username, user.password);
  await a(path, 200, { officeIds: [units[1].id] }, "PATCH");
  await acct("auth/me", 401);
  const after = await login(user.username, user.password);
  const reset = randomPassword();
  await a(path + "/reset-password", 200, { password: reset });
  await after("auth/me", 401);
  const newSession = await login(user.username, reset);
  assert.equal((await newSession("auth/me")).mustChangePassword, true);
  await a(path, 200, { isActive: false }, "PATCH");
  await newSession("auth/me", 401);
  await client()("auth/login", 401, {
    username: user.username,
    password: reset,
  });
  await a(path, 200, { isActive: true, roleCode: "PHONG_QLBT" }, "PATCH");
  assert.equal((await a(path)).offices.length, 0);
  const records = await a("audit-logs?entity=user");
  assert.ok(records.items.some((x) => x.action === "RESET_PASSWORD"));
  assert.ok(!JSON.stringify(records).includes(reset));
  console.log(
    "OK: create, edit, deactivate, reset password, audit and session revocation",
  );
  await checkPermits({ a, b, q, v, v2, units, p, permit, central, dbName });
  const insp = await checkOperations({ a, q, v, v2, b, p, units, real });
  assert.equal((await fetch(root + "/cron/refresh")).status, 401);
  for (let i = 0; i < 2; i++)
    assert.equal(
      (
        await fetch(root + "/cron/refresh", {
          headers: { authorization: "Bearer test-cron-" + dbName },
        })
      ).status,
      200,
    );
  await browserCheck(insp);
  console.log("Passed", requests, "HTTP assertions on test data");
}
async function browserCheck(insp) {
  const base = join(process.env.LOCALAPPDATA || "", "ms-playwright");
  const exe =
    process.env.CHROME_PATH ||
    readdirSync(base)
      .filter((x) => x.startsWith("chromium_headless_shell-"))
      .sort()
      .reverse()
      .map((x) =>
        join(
          base,
          x,
          "chrome-headless-shell-win64",
          "chrome-headless-shell.exe",
        ),
      )
      .find(existsSync);
  const browser = await chromium.launch({
    executablePath: exe,
    headless: true,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1360, height: 880 },
    });
    const errors = [];
    page.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    page.setDefaultTimeout(8000);
    async function signin(username, password, mustChange = false) {
      await page.goto(root + "/login", { waitUntil: "networkidle" });
      await page.fill("#u", username);
      await page.fill("#p", password);
      await page.click("button.primary");
      await page.waitForURL(mustChange ? "**/change-password" : "**/dashboard");
    }
    const t = randomPassword(),
      fresh = randomPassword();
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const visit = async (path) => {
      await page.goto(root + path, { waitUntil: "networkidle" });
      await page.locator("main h1").waitFor();
    };
    const shot = async (name) => {
      if (process.env.GP_PREVIEW)
        await page.screenshot({ path: join(dir, name + ".png") });
    };
    const exit = async () => {
      await click("Đăng xuất");
      await page.waitForURL("**/login");
    };
    const mobile = { width: 390, height: 844 };
    const smoke = async (paths) => {
      for (const path of paths) {
        await visit(path);
        assert.equal(new URL(page.url()).pathname, path.split("?")[0]);
        const warnings = await page
          .locator("main .alert.error")
          .allTextContents();
        for (const message of warnings) {
          if (
            path === "/system" &&
            message.startsWith("Sao lưu tự động: Chưa có dữ liệu sao lưu")
          )
            continue;
          assert.fail(path + " " + message);
        }
        await mobileCheck(page);
      }
    };
    await signin("admin", passwords.admin);
    await visit("/permits");
    assert.equal(await page.locator("a[href='/permits/new']").count(), 0);
    await visit("/users");
    await click("Thêm tài khoản");
    await page.fill("#fu", "test.ui");
    await page.fill("#ff", "Người dùng giao diện");
    await page.fill("#fw", t);
    await page.locator(".modal .checks input").first().check();
    await click("Tạo tài khoản");
    const row = page.locator("tr").filter({ hasText: "test.ui" });
    await row.getByRole("button", { name: "Sửa" }).click();
    await page.fill("#ff", "Cán bộ giao diện");
    await click("Lưu thay đổi");
    await row.filter({ hasText: "Cán bộ giao diện" }).waitFor();
    await shot("users-preview");
    await page.setViewportSize(mobile);
    await smoke([
      "/users",
      "/roles",
      "/audit",
      "/offices",
      "/system",
      "/catalogs/routes",
      "/requests",
    ]);
    await page.setViewportSize({ width: 1360, height: 860 });
    await exit();
    await signin("test.ui", t, true);
    await page.fill("#c", t);
    await page.fill("#n", fresh);
    await page.fill("#a", fresh);
    await click("Lưu mật khẩu mới");
    await page.waitForURL("**/dashboard");
    await visit("/users");
    assert.equal(new URL(page.url()).pathname, "/dashboard");
    assert.equal(await page.locator(".nav a[href='/users']").count(), 0);
    await visit("/permits/new");
    await fillPermit(page, "UI-44", "Rãnh thoát nước");
    const path = new URL(page.url()).pathname;
    await click("Sửa");
    await page.fill("#pw", "Cải tạo rãnh thoát nước");
    await click("Lưu thay đổi");
    await page
      .getByText("Cải tạo rãnh thoát nước", { exact: true })
      .first()
      .waitFor();
    await exit();
    await signin("qltcgt", passwords.qltcgt);
    await visit(path);
    await click("Xác nhận giấy phép");
    await page
      .getByText("Ghi nhận biến động", { exact: true })
      .first()
      .waitFor();
    await exit();
    await signin("test.ui", fresh);
    await visit(path);
    await click("Đề xuất gia hạn, tạm dừng, thu hồi…");
    await page.fill("#rn", "2027-07-15");
    await page.fill("#ro", "Gia hạn UI");
    await click("Gửi đề xuất");
    await page
      .getByText(/Gia hạn UI|Chờ xử lý/)
      .first()
      .waitFor();
    await exit();
    await signin("qltcgt", passwords.qltcgt);
    await visit("/requests");
    await page.locator("table a").filter({ hasText: "UI-44" }).click();
    await click("Duyệt");
    await page.fill("#ad", "VB-44");
    await click("Duyệt và ghi nhận");
    await page.getByText(/Đã duyệt đề xuất và ghi nhận biến động/).waitFor();
    await page
      .getByText(/15\/07\/2027/)
      .first()
      .waitFor();
    await shot("permit-preview");
    await visit("/catalogs/routes");
    await page.fill("#c-code", "UI44");
    await page.fill("#c-name", "Tuyến UI44");
    await click("Thêm");
    await page
      .locator("table")
      .filter({ hasText: "Tuyến UI44" })
      .first()
      .waitFor();
    await page.setViewportSize(mobile);
    const create = "/inspections/new?permitId=" + insp.permitId;
    await smoke([
      "/dashboard",
      "/reports",
      "/inspections",
      create,
      "/inspections/" + insp.id,
      "/findings",
      "/alerts",
      "/catalogs/import",
      "/permits/import",
    ]);
    await visit(create);
    await page.getByLabel("Người thực hiện kiểm tra").fill("Người kiểm tra UI");
    await click("Lưu đợt kiểm tra");
    await page.getByRole("heading", { name: /Đợt kiểm tra KT-/ }).waitFor();
    await mobileCheck(page);
    await shot("inspection-mobile");
    assert.deepEqual(errors, []);
  } catch (e) {
    const p = browser.contexts()[0]?.pages()[0];
    console.error(p?.url(), await p?.locator(".alert").allTextContents());
    throw e;
  } finally {
    await browser.close();
  }
}
try {
  await admin.query("CREATE DATABASE " + dbName);
  created = true;
  const db = await owner(dbName);
  try {
    const target = new URL("postgresql://gp_owner@127.0.0.1:55432/" + dbName);
    target.password = readFileSync(join(dir, "owner-password"), "utf8").trim();
    await migrateDirect(target.href);
    await migrateDirect(target.href);
    assert.equal(
      (await db.query("SELECT * FROM schema_migrations")).rowCount,
      9,
    );
    assert.equal((await db.query("SELECT 1 FROM users")).rowCount, 0);
    await seed(db, temp);
    await seed(db, temp);
    if (real) {
      for (const table of [
        "users",
        "permits",
        "offices",
        "routes",
        "jurisdictions",
        "organizations",
        "issuing_authorities",
        "inspections",
      ])
        await db.query("UPDATE " + table + " SET is_sample=false");
    }
  } finally {
    await db.end();
  }
  for (const line of readFileSync(join(temp, "tai-khoan-don-vi.txt"), "utf8")
    .trim()
    .split(/\r?\n/)
    .slice(2)) {
    const [k, , p] = line.split(" | ");
    initial[k] = p;
  }
  const pgpass = readFileSync(join(dir, "web-password"), "utf8").trim();
  server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    {
      windowsHide: true,
      env: {
        ...process.env,
        NODE_ENV: "production",
        GP_TEST: "1",
        GP_TEST_REAL: real ? "1" : "0",
        CRON_SECRET: "test-cron-" + dbName,
        SUPABASE_SECRET_KEY: "",
        SUPABASE_URL: "",
        GP_EMAIL_ENABLED: "false",
        STORAGE_DIR: join(temp, "files"),
        APP_URL: root,
        JWT_SECRET: randomBytes(32).toString("hex"),
        DATABASE_URL:
          "postgresql://gp_web:" + pgpass + "@127.0.0.1:55432/" + dbName,
      },
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("Next start timeout")), 20000);
    server.stdout.on("data", (d) => {
      if (d.toString().includes("Ready in")) {
        clearTimeout(timer);
        resolve();
      }
    });
    server.on("exit", () => {
      clearTimeout(timer);
      reject(Error("Test Next server exited"));
    });
  });
  await run();
} finally {
  if (server && server.exitCode === null) {
    const done = once(server, "exit");
    server.kill();
    await done;
  }
  if (created && /^gp_roles_test_[a-f0-9]{16}$/.test(dbName))
    await admin.query("DROP DATABASE " + dbName + " WITH (FORCE)");
  await admin.end();
  for (const file of ["tai-khoan-don-vi.txt", "tai-khoan.txt"]) {
    const out = join(temp, file);
    if (existsSync(out)) unlinkSync(out);
  }
  const files = join(temp, "files");
  function cleanFiles(folder) {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory() && /^\d{2,4}$/.test(entry.name)) cleanFiles(path);
      else if (entry.isFile() && /^[a-f0-9-]{36}$/.test(entry.name))
        unlinkSync(path);
    }
    rmdirSync(folder);
  }
  if (existsSync(files)) cleanFiles(files);
  rmdirSync(temp);
}
