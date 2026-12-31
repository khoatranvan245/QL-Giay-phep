import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";

test("62 API methods and paths match the migration inventory", () => {
  const csv = readFileSync(new URL("../docs/15-danh-sach-api.csv", import.meta.url), "utf8");
  const expected = csv.trim().split(/\r?\n/).slice(1).map((line) => {
    const row = /^"\d+","([A-Z]+)","(\/api\/[^"]+)",/.exec(line);
    assert.ok(row, "Invalid API inventory row: " + line);
    return row[1] + " " + row[2];
  });
  assert.equal(new Set(expected).size, 62);
  const root = fileURLToPath(new URL("../src/app/api/", import.meta.url));
  const actual = [];
  for (const file of readdirSync(root, { recursive: true })) {
    const parts = file.split(sep);
    if (!/^route\.[jt]s$/.test(parts.pop())) continue;
    const path = "/api/" + parts.join("/").replace(/\[(\w+)\]/g, ":$1");
    const code = readFileSync(join(root, file), "utf8");
    for (const match of code.matchAll(/^export (?:const|(?:async )?function) (GET|POST|PATCH|PUT|DELETE|HEAD|OPTIONS)\b/gm)) {
      actual.push(match[1] + " " + path);
    }
  }
  assert.deepEqual(actual.sort(), expected.sort());
});
