import assert from "node:assert/strict";
export async function mobileCheck(page) {
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    page.url(),
  );
}
export async function fillPermit(page, no, name) {
  await page.locator("input[name=it]").first().check();
  for (const [id, value] of Object.entries({
    pn: no,
    pd: "2027-02-01",
    pw: name,
    pk1: "Km25+000",
    pk2: "Km28+000",
    ps: "2027-02-12",
    pe: "2027-05-15",
  }))
    await page.fill("#" + id, value);
  for (const id of ["pa", "po", "pr", "pf"]) {
    const select = page.locator("#" + id);
    await select.locator("option").nth(1).waitFor({ state: "attached" });
    if (!(await select.inputValue())) await select.selectOption({ index: 1 });
  }
  await page.getByRole("button", { name: "Lưu giấy phép" }).click();
  await page.locator("main h1").filter({ hasText: no }).waitFor();
}
