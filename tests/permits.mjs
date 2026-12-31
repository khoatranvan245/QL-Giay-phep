import assert from "node:assert/strict";
import { owner } from "../scripts/local.mjs";
export async function checkPermits({
  a,
  b,
  q,
  v,
  v2,
  units,
  p,
  permit,
  central,
  dbName,
}) {
  const path = "permits/" + permit.id;
  const create = (k, d) => a("catalogs/" + k, 201, d);
  await v("catalogs/routes", 403, { code: "R", name: "Tuyến" });
  await b("catalogs/organizations", 403, { name: "A" });
  await v("catalogs/nope", 404);
  const org = await v("catalogs/organizations", 201, {
    name: "Đội 42",
    taxCode: "010",
  });
  const orgPath = "catalogs/organizations/" + org.id;
  await v("catalogs/organizations", 409, { name: " Đội 42 " });
  await v(orgPath, 403, { address: "Hà Nội" }, "PATCH");
  assert.equal(
    (await q(orgPath, 200, { address: "Hà Nội" }, "PATCH")).address,
    "Hà Nội",
  );
  const auth = await create("authorities", { code: "K2", name: "Cơ quan 2" });
  const route = await create("routes", {
    code: "CT",
    name: "Cao tốc",
    roadClass: "CAO_TOC",
  });
  const geo = await create("jurisdictions", {
    code: "A",
    name: "Địa bàn A",
    officeId: units[0].id,
  });
  await a("catalogs/routes", 409, { code: "ct", name: "Trùng" });
  await a("catalogs/routes", 400, { code: "ct1", name: "Sai", roadClass: "?" });
  await a(orgPath, 200, { isActive: false }, "PATCH");
  assert.equal((await q("catalogs/organizations?q=42")).length, 0);
  assert.equal((await q("catalogs/organizations?q=42&all=true")).length, 1);
  const full = {
    ...p,
    issuerType: "KHAC",
    authorityId: auth.id,
    organizationId: org.id,
    routeId: route.id,
    jurisdictionId: geo.id,
  };
  await q("permits", 400, full);
  await a(orgPath, 200, { isActive: true }, "PATCH");
  await q("permits", 400, { ...full, officeId: units[1].id });
  const other = await q("permits", 201, full);
  assert.equal(other.jurisdictionName, geo.name);
  assert.equal(
    (
      await q(
        "permits?q=42&issuerType=KHAC&kmFrom=20&kmTo=25&routeId=" + route.id,
      )
    ).total,
    1,
  );
  assert.equal((await q("permits?kmFrom=23")).total, 0);
  assert.equal((await q("permits?unconfirmed=true")).total, 1);
  assert.equal((await q("permits?pageSize=1&page=2")).items.length, 1);
  await q("permits?endFrom=2026-02-30", 400);
  await v2(path, 403, { version: 1, workName: "Sai" }, "PATCH");
  await v(path, 403, { version: 1, officeId: units[1].id }, "PATCH");
  await v(path, 400, { workName: "X" }, "PATCH");
  await v(path + "/confirm", 403, {});
  await v(path + "/requests", 400, { requestType: "THU_HOI", note: "X" });
  const edit = await v(
    path,
    200,
    { version: 1, workName: "Sửa thử", conditions: "Điều kiện", content: "X" },
    "PATCH",
  );
  await q(path, 409, { version: 1, workName: "Khác" }, "PATCH");
  const confirmed = await q(path + "/confirm", 200, { version: edit.version });
  assert.equal(confirmed.confirmed, true);
  await q(path + "/confirm", 409, {});
  await q(path, 400, { version: confirmed.version, permitNo: "abc" }, "PATCH");
  await v(
    path,
    400,
    { version: confirmed.version, progressPercent: 101 },
    "PATCH",
  );
  const progress = await v(
    path,
    200,
    {
      version: confirmed.version,
      progressNote: "Đang thi công",
      progressPercent: 45,
    },
    "PATCH",
  );
  assert.equal(progress.progressPercent, 45);
  const rq = path + "/requests",
    proposal = {
      requestType: "GIA_HAN",
      newEndDate: "2028-03-01",
      note: "Chờ vật liệu",
    };
  await v2(rq, 403, proposal);
  await v(rq, 400, { ...proposal, newEndDate: p.endDate });
  await v(rq, 400, { ...proposal, note: "" });
  const pending = await v(rq, 200, proposal);
  await v(rq, 409, proposal);
  const queue = "permits/requests/list";
  assert.equal((await v2(queue)).total, 0);
  assert.equal((await v(queue)).total, 1);
  const rid = pending.requests[0].id,
    approve = "permits/requests/" + rid + "/approve";
  await v(approve, 403, {});
  await q(approve, 400, {});
  assert.equal((await q(queue)).total, 1);
  const race = await Promise.all(
    [1, 2].map(() => q(approve, [200, 409], { docNo: "123/GH" })),
  );
  assert.equal(race.filter((r) => r.ok).length, 1);
  const extended = await q(path);
  assert.equal(extended.endDate, p.endDate);
  assert.equal(extended.effectiveEndDate, proposal.newEndDate);
  assert.equal(extended.events.length, 1);
  assert.equal((await q(queue + "?status=DA_DUYET")).total, 1);
  const ev = path + "/events";
  await v(ev, 403, { eventType: "TAM_DUNG" });
  await q(ev, 400, { eventType: "TIEP_TUC" });
  await q(ev, 400, {
    eventType: "GIA_HAN",
    docNo: "123",
    newEndDate: proposal.newEndDate,
  });
  assert.equal(
    (await q(ev, 200, { eventType: "TAM_DUNG" })).status,
    "DA_TAM_DUNG",
  );
  await q(ev, 400, { eventType: "TAM_DUNG" });
  await q(ev, 200, { eventType: "TIEP_TUC" });
  await q(ev, 400, { eventType: "DIEU_CHINH" });
  await q(ev, 200, { eventType: "DIEU_CHINH", note: "Thay đổi" });
  const req = await v(rq, 200, { requestType: "THU_HOI", note: "X" });
  const reject = "permits/requests/" + req.requests[0].id + "/reject";
  await q(reject, 400, { response: "" });
  await q(reject, 200, { response: "Cần bổ sung" });
  await q(reject, 409, { response: "X" });
  await q(ev, 400, { eventType: "THU_HOI" });
  const done = await q(ev, 200, { eventType: "THU_HOI", docNo: "456" });
  assert.equal(done.status, "DA_THU_HOI");
  assert.ok(done.history.some((h) => h.action === "REQUEST_APPROVE"));
  await q(ev, 400, { eventType: "HOAN_THANH" });
  await v(rq, 400, proposal);
  const core = "permits/" + central.id;
  await v(core + "/requests", 200, proposal);
  await q(core + "/void", 400, { reason: " " });
  const cancelled = await q(core + "/void", 200, { reason: "Nhập nhầm" });
  assert.equal(cancelled.status, "DA_HUY");
  assert.equal(cancelled.requests[0].status, "TU_CHOI");
  assert.equal((await q("permits?status=DA_HUY")).total, 1);
  assert.equal(
    (await q("permits/status-counts")).reduce((s, r) => s + r.n, 0),
    2,
  );
  const reused = await q("permits", 201, { ...p, permitNo: central.permitNo });
  assert.equal(
    (
      await q("permits/" + reused.id + "/events", 200, {
        eventType: "HOAN_THANH",
      })
    ).status,
    "DA_HOAN_THANH",
  );
  const db = await owner(dbName);
  try {
    await db.query(
      "INSERT INTO inspections(code,permit_id,office_id,inspect_date,is_sample) VALUES ('THU',$1,$2,current_date,$3)",
      [other.id, p.officeId, !process.argv.includes("--real")],
    );
  } finally {
    await db.end();
  }
  await q("permits/" + other.id + "/void", 400, { reason: "Nhầm" });
  assert.equal(
    (
      await q("permits/" + other.id + "/events", 200, {
        eventType: "CHAM_DUT",
        note: "Dừng",
      })
    ).status,
    "DA_CHAM_DUT",
  );
  console.log(
    "OK: catalogs, scope, version conflicts, approvals, events, void, inspection and number reuse",
  );
}
