import { fillPermit, mobileCheck } from "./ui.mjs";
import { chromium } from "playwright-core";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { dir } from "../scripts/local.mjs";
const base = join(process.env.LOCALAPPDATA || "", "ms-playwright");
const installed = existsSync(base)
  ? readdirSync(base)
      .filter((n) => n.startsWith("chromium_headless_shell-"))
      .sort()
      .reverse()
  : [];
const executablePath =
  process.env.CHROME_PATH ||
  installed
    .map((n) =>
      join(base, n, "chrome-headless-shell-win64", "chrome-headless-shell.exe"),
    )
    .find((p) => existsSync(p));
const capture = async (page, file) => {
  if (process.env.GP_PREVIEW)
    await page.screenshot({ path: join(dir, file + ".png"), fullPage: true });
};
test(
  "Login, new permit, refresh, detail, filter and mobile logout",
  {
    skip: !executablePath ? "Set CHROME_PATH to a Chromium executable" : false,
    timeout: 55000,
  },
  async () => {
    const browser = await chromium.launch({ executablePath, headless: true });
    try {
      const page = await browser.newPage({
        viewport: { width: 1360, height: 860 },
      });
      page.setDefaultTimeout(9000);
      const errors = [];
      page.on("pageerror", (e) => {
        console.error(e.message);
        errors.push(e.message);
      });
      await page.goto("http://127.0.0.1:3100/login", {
        waitUntil: "networkidle",
      });
      await capture(page, "login");
      await page.fill("#u", "demo.gp");
      await page.fill(
        "#p",
        readFileSync(join(dir, "tai-khoan.txt"), "utf8").match(
          /Mật khẩu: (\S+)/,
        )[1],
      );
      await page.click("button.primary");
      await page.waitForURL("**/dashboard");
      await page.waitForSelector(".stats");
      await capture(page, "dashboard");
      const list = async () => {
        await page.click(".nav a[href='/permits']");
        await page
          .locator("main table tbody tr, main .empty")
          .first()
          .waitFor();
      };
      await list();
      const link = page
        .locator("main table a")
        .filter({ hasText: "02/GP-MAU" });
      if (!(await link.count())) {
        await page.goto("http://127.0.0.1:3100/permits/new");
        await fillPermit(page, "02/GP-MAU", "Lắp đặt biển báo");
        await list();
      }
      await page.fill("#q", "biển báo");
      await page
        .locator("main table a")
        .filter({ hasText: "01/GP-MAU" })
        .waitFor({ state: "hidden" });
      await page.waitForLoadState("networkidle");
      await link.click();
      const detail = page.locator("main h1").filter({ hasText: "02/GP-MAU" });
      await detail.waitFor();
      await page.reload();
      await detail.waitFor();
      assert.match(await page.innerText("main"), /Km25\+000[\s\S]*Km28\+000/);
      await page.setViewportSize({ width: 390, height: 844 });
      await mobileCheck(page);
      await capture(page, "mobile-detail");
      await page.click("button[aria-label='Mở menu']");
      await page.getByRole("button", { name: "Đăng xuất" }).click();
      await page.waitForURL("**/login");
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  },
);
