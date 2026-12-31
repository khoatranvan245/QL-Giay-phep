import assert from "node:assert/strict";
import ExcelJS from "exceljs";
export async function checkOperations({ a, q, v, v2, b, p, units }) {
  const active = await v("permits", 201, {
    ...p,
    permitNo: "KT-44",
    startDate: "2020-01-02",
    issueDate: "2020-01-01",
    endDate: "2020-05-02",
  });
  const permit = "permits/" + active.id;
  await v("system/status", 403);
  assert.equal(
    (await a("system/info")).hasSampleData,
    !process.argv.includes("--real"),
  );
  assert.equal((await a("system/status")).emailEnabled, false);
  assert.equal((await a("system/notifications")).log.length, 0);
  await a("system/notifications/run", 400, {});
  await q("alerts/settings", 403, { thresholds: [7] }, "PATCH");
  await a("alerts/settings", 400, { thresholds: [7, 7] }, "PATCH");
  await a("alerts/settings", 200, { thresholds: [7, 3, 15] }, "PATCH");
  assert.deepEqual((await q("alerts/settings")).thresholds, [15, 7, 3]);
  await v("alerts/refresh", 200, {});
  const alert = (await q("alerts?bucket=da_het_han")).items.find(
    (t) => t.permitId === active.id,
  );
  assert.equal(alert.threshold, "QUA_HAN");
  for (const [user, status] of [
    [v2, 403],
    [b, 403],
    [v, 200],
  ])
    await user(
      "alerts/" + alert.alertId,
      status,
      { handlingStatus: "DA_DON_DOC", note: "Nhắc tiến độ" },
      "PATCH",
    );
  const record = {
    permitId: active.id,
    inspectDate: "2026-12-22",
    inspectors: "Cán bộ kiểm tra",
    status: "CHUA_KIEM_TRA",
  };
  await v2("inspections", 403, record);
  await a("inspections", 403, record);
  await b("inspections", 400, { ...record, inspectDate: "2026-02-30" });
  const insp = await b("inspections", 200, record);
  const kt = "inspections/" + insp.id;
  assert.equal(
    (await v("inspections?permitId=" + active.id)).items[0].id,
    insp.id,
  );
  await v2(kt, 403, { version: 1, result: "X" }, "PATCH");
  await v(kt, 200, { version: 1, status: "DA_KIEM_TRA" }, "PATCH");
  await b(kt, 409, { version: 1, result: "X" }, "PATCH");
  const added = await v(kt + "/findings", 200, {
    description: "Thiếu biển báo",
    dueDate: "2020-01-01",
  });
  const issue = "findings/" + added.findings[0].id;
  await q("alerts/refresh", 200, {});
  assert.equal((await v(kt)).status, "CHUA_KHAC_PHUC");
  assert.ok((await v("findings?mode=overdue")).total);
  await v(issue, 200, { status: "DANG_KHAC_PHUC" }, "PATCH");
  await v(issue + "/remediations", 200, { result: "Đã bổ sung" });
  await v(issue + "/remediations", 400, { result: "Lặp" });
  await b(issue + "/verify", 403, { accept: true });
  assert.equal(
    (await q(issue + "/verify", 200, { accept: false })).status,
    "DANG_KHAC_PHUC",
  );
  await v(issue + "/remediations", 200, { result: "Bổ sung lần hai" });
  assert.equal(
    (await q(issue + "/verify", 200, { accept: true })).status,
    "DA_HOAN_THANH",
  );
  console.log("OK alerts, inspection, overdue, remediation and verification");
  const bytes = Buffer.from("%PDF-1.4\n%%EOF");
  for (const path of [permit, kt]) {
    const files = path + "/files";
    await v2(files, 403, bytes);
    await v(files, 400, Buffer.from("wrong"));
    if (path === kt) await v(files, 400, bytes);
    const saved = await v(
      files + (path === kt ? "?kind=BIEN_BAN" : ""),
      200,
      bytes,
    );
    assert.deepEqual(await b(files + "/" + saved.id), bytes);
    assert.equal((await v(path)).files.length, 1);
  }
  const load = async (data) => {
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(data);
    return book;
  };
  await v("catalogs/import/template", 403);
  const cat = await load(await a("catalogs/import/template"));
  cat.worksheets[0].addRow(["QL97", "Đường thử", "QL"]);
  const data = Buffer.from(await cat.xlsx.writeBuffer());
  assert.equal((await q("catalogs/import/preview", 200, data)).routes.total, 1);
  await q("catalogs/import/commit", 200, data);
  assert.equal((await b("catalogs/routes?q=QL97")).length, 1);
  await q("catalogs/import/commit", 400, data);
  const workbook = await load(await v("permits/import/template"));
  workbook.worksheets[0].getRow(2).values = [
    "GP-XL9",
    "01/01/2026",
    "DEMO",
    "KHU",
    "Đội Excel",
    "Sửa mặt đường",
    "Sơn",
    "QL97",
    "Km12+3",
    "Km13+100",
    units[0].code,
    "02/01/2026",
    "01/05/2027",
    "An toàn",
  ];
  const file = Buffer.from(await workbook.xlsx.writeBuffer());
  await v("permits/import/preview", 400, Buffer.from("bad zip"));
  assert.equal((await v2("permits/import/preview", 200, file)).invalid, 1);
  await v2("permits/import/commit", 400, file);
  const preview = await v("permits/import/preview", 200, file);
  assert.equal(preview.valid, 1, JSON.stringify(preview.errors));
  await load(await v("permits/import/report", 200, file));
  assert.equal((await v("permits/import/commit", 200, file)).imported, 1);
  await v("permits/import/commit", 400, file);
  const item = (await v("permits?q=GP-XL9")).items[0];
  assert.equal(item.kmStartM, 12300);
  assert.equal(item.confirmed, false);
  assert.equal((await v("reports/dashboard")).scope, "office");
  await v("reports/dashboard?officeId=" + units[1].id, 403);
  for (const type of [
    "summary",
    "permits",
    "expiring",
    "inspections",
    "findings",
  ]) {
    const base = "reports/export?type=" + type;
    await load(await q(base + "&format=xlsx"));
    const pdf = await q(base + "&format=pdf");
    assert.equal(pdf.toString("ascii", 0, 5), "%PDF-");
  }
  console.log(
    "OK file validation, Excel round trips, 5 report types in Excel and PDF",
  );
  return insp;
}
