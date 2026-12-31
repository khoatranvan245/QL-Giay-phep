import { chromium } from "playwright-core";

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

import { spawn } from "node:child_process";
const old = "http://127.0.0.1:3298",
  root = "http://127.0.0.1:3100";
const server = spawn(
  process.execPath,
  [join(process.cwd(), "../GiayPhep-Windows-x64/app/frontend/server.js")],
  {
    windowsHide: true,
    env: {
      ...process.env,
      HOSTNAME: "127.0.0.1",
      PORT: "3298",
      NODE_ENV: "production",
      NEXT_TELEMETRY_DISABLED: "1",
    },
    stdio: ["ignore", "ignore", "inherit"],
  },
);
let browser, web;
const headers = { "X-Requested-With": "XMLHttpRequest", origin: root };
try {
  browser = await chromium.launch({ executablePath, headless: true });
  const original = await browser.newPage();
  web = await browser.newPage();
  await original.route("**/*", async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (req.method() !== "GET") return route.abort();
    if (url.pathname.startsWith("/api/"))
      return route.fulfill({
        response: await web.request.get(root + url.pathname + url.search),
      });
    return url.origin === old ? route.continue() : route.abort();
  });
  for (let i = 0; i < 40; i++) {
    if (server.exitCode !== null)
      throw Error("Windows frontend startup failed");
    if (await fetch(old + "/login").catch(() => false)) break;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  async function compare(path, selector) {
    for (const width of [1360, 390]) {
      const pictures = [];
      for (const [page, host, name] of [
        [original, old, "windows"],
        [web, root, "web"],
      ]) {
        await page.setViewportSize({ width, height: 860 });
        await page.goto(host + "/" + path, { waitUntil: "networkidle" });
        await page.locator(selector).first().waitFor({ timeout: 4000 });
        pictures.push(
          (
            await page.screenshot({
              animations: "disabled",
              caret: "hide",
              path: join(dir, name + "-" + path + "-" + width + ".png"),
            })
          ).toString("base64"),
        );
      }
      const diff = await web.evaluate(async (pics) => {
        const canvas = document.createElement("canvas");
        canvas.width = innerWidth;
        canvas.height = innerHeight;
        const ctx = canvas.getContext("2d");
        const frames = [];
        for (const pic of pics) {
          const im = new Image();
          im.src = "data:image/png;base64," + pic;
          await im.decode();
          ctx.drawImage(im, 0, 0);
          frames.push(ctx.getImageData(0, 0, innerWidth, innerHeight).data);
        }
        let count = 0;
        for (let i = 0; i < frames[0].length; i += 4)
          if ([0, 1, 2].some((k) => frames[0][i + k] !== frames[1][i + k]))
            count++;
        return count;
      }, pictures);
      console.log(path, width, diff, "pixels differ");
    }
  }
  await compare("login", "#u");
  assert.ok(
    (
      await web.request.post(root + "/api/auth/login", {
        headers,
        data: {
          username: "demo.gp",
          password: readFileSync(join(dir, "tai-khoan.txt"), "utf8").match(
            /Mật khẩu: (\S+)/,
          )[1],
        },
      })
    ).ok(),
  );
  await compare("dashboard", ".stats");
  await compare("permits", "main tbody tr");
} finally {
  if (server.exitCode === null) server.kill();
  await web?.request
    .post(root + "/api/auth/logout", { headers, data: {} })
    .catch(() => {});
  await browser?.close();
}
