import { sampleData } from "@/lib/data-mode";
import type { Database } from "@/lib/db";
import type { User } from "@/types/session";
import { events, terminal, type Permit } from "@/types/permit";
import { audit } from "@/lib/audit";
import { ApiError } from "@/lib/http";
import { transaction } from "@/lib/db";
import { uuid, text, checkFields, type Body } from "./directory";
import { optional } from "./catalogs";
import { day, metres, permit, detail } from "./permit-queries";

function checkOffice(u: User, id: string) {
  if (u.isOfficeScoped && !u.officeIds.includes(id))
    throw new ApiError(403, "Văn phòng này nằm ngoài phạm vi được phân công.");
}
function verifyVersion(p: Permit, b: Body, required = false) {
  if (b.version === undefined && !required) return;
  if (!Number.isInteger(b.version))
    throw new ApiError(400, "Cần phiên bản hồ sơ hiện tại.");
  if (b.version !== p.version)
    throw new ApiError(
      409,
      "Hồ sơ đã thay đổi. Đóng và mở lại hồ sơ để xem bản mới.",
    );
}
async function lock(c: Database, id: string, u: User) {
  await c.query(
    `SELECT id FROM permits WHERE id=$1 AND is_sample = ${sampleData} FOR UPDATE`,
    [uuid(id)],
  );
  const p = await permit(c, id);
  checkOffice(u, p.officeId);
  if (p.status === "DA_HUY") throw new ApiError(409, "Giấy phép đã hủy.");
  return p;
}
const locked = [
  "permitNo",
  "issueDate",
  "issuerType",
  "authorityId",
  "organizationId",
  "workName",
  "routeId",
  "kmStartM",
  "kmEndM",
  "startDate",
  "endDate",
  "conditions",
] as const;
async function fields(c: Database, u: User, b: Body, p?: Permit) {
  checkFields(b, [
    ...locked,
    "officeId",
    "jurisdictionId",
    "content",
    ...(p ? ["version", "progressNote", "progressPercent"] : []),
  ]);
  const x: Body = { ...p, ...b };
  if (x.issuerType !== "KHU" && x.issuerType !== "KHAC")
    throw new ApiError(400, "Chọn loại cơ quan cấp phép.");
  const d = {
    permitNo: text(x.permitNo, 100),
    issueDate: day(x.issueDate),
    issuerType: x.issuerType,
    authorityId: uuid(x.authorityId),
    organizationId: uuid(x.organizationId),
    workName: text(x.workName, 500),
    routeId: uuid(x.routeId),
    kmStartM: metres(x.kmStartM),
    kmEndM: metres(x.kmEndM),
    startDate: day(x.startDate),
    endDate: day(x.endDate),
    conditions: optional(x.conditions, 8000),
    officeId: uuid(x.officeId),
    jurisdictionId: x.jurisdictionId ? uuid(x.jurisdictionId) : null,
    content: optional(x.content, 4000),
  };
  checkOffice(u, d.officeId);
  if (p?.confirmed && locked.some((k) => d[k] !== p[k]))
    throw new ApiError(400, "Thông tin gốc đã khóa. Hãy ghi nhận biến động.");
  if (d.kmStartM > d.kmEndM || d.startDate > d.endDate)
    throw new ApiError(400, "Kiểm tra thứ tự lý trình và thời gian thi công.");
  // Retain historical references when updating progress after a catalog entry is retired.
  for (const [key, table] of [
    ["officeId", "offices"],
    ["authorityId", "issuing_authorities"],
    ["organizationId", "organizations"],
    ["routeId", "routes"],
    ["jurisdictionId", "jurisdictions"],
  ] as const) {
    if (
      !d[key] ||
      (d[key] === p?.[key] &&
        (key !== "jurisdictionId" || d.officeId === p.officeId))
    )
      continue;
    const geo = key === "jurisdictionId";
    const result = await c.query(
      "SELECT id FROM " +
        table +
        ` WHERE is_active AND is_sample = ${sampleData} AND id=$1` +
        (geo ? " AND (office_id IS NULL OR office_id=$2)" : "") +
        " FOR SHARE",
      geo ? [d[key], d.officeId] : [d[key]],
    );
    if (!result.rowCount)
      throw new ApiError(
        400,
        "Kiểm tra danh mục đang hoạt động và địa bàn của Văn phòng.",
      );
  }
  return d;
}
type PermitFields = Awaited<ReturnType<typeof fields>>;
function permitData(d: PermitFields) {
  return {
    permit_no: d.permitNo,
    issue_date: new Date(d.issueDate),
    authority_id: d.authorityId,
    issuer_type: d.issuerType,
    organization_id: d.organizationId,
    work_name: d.workName,
    content: d.content,
    route_id: d.routeId,
    km_start_m: d.kmStartM,
    km_end_m: d.kmEndM,
    jurisdiction_id: d.jurisdictionId,
    office_id: d.officeId,
    start_date: new Date(d.startDate),
    end_date: new Date(d.endDate),
    conditions: d.conditions,
  };
}
// Both Excel and the form use the PostgreSQL sequence and the same field mapping.
export async function createPermitRow(
  c: Database,
  d: PermitFields,
  userId: string,
  confirmed: boolean,
) {
  const [{ code }] = await c.orm.$queryRaw<
    { code: string }[]
  >`SELECT 'GP-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh','YYYY') || '-' || lpad(nextval('permit_code_seq')::text,6,'0') AS code`;
  return c.orm.permits.create({
    data: {
      ...permitData(d),
      code,
      is_sample: sampleData,
      created_by: userId,
      updated_by: userId,
      confirmed_at: confirmed ? new Date() : null,
      confirmed_by: confirmed ? userId : null,
    },
    select: { id: true, code: true },
  });
}
export async function savePermit(u: User, b: Body, id?: string) {
  try {
    return await transaction(async (c) => {
      const p = id ? await lock(c, id, u) : undefined;
      if (p) verifyVersion(p, b, true);
      const d = await fields(c, u, b, p);
      if (!p) {
        const confirm = u.permissions.includes("permit.confirm");
        const row = await createPermitRow(c, d, u.id, confirm);
        await audit(c, u, "permit", row.id, "CREATE", null, {
          ...d,
          code: row.code,
          confirmed: confirm,
          isSample: sampleData,
        });
        return detail(c, row.id);
      }
      const percent =
        b.progressPercent === undefined ? p.progressPercent : b.progressPercent;
      if (
        percent !== null &&
        (typeof percent !== "number" ||
          !Number.isInteger(percent) ||
          percent < 0 ||
          percent > 100)
      )
        throw new ApiError(400, "Tiến độ phải là số nguyên từ 0 đến 100%.");
      const next = {
        ...d,
        progressPercent: percent,
        progressNote:
          b.progressNote === undefined
            ? p.progressNote
            : optional(b.progressNote, 2000),
      };
      const keys = (Object.keys(next) as (keyof typeof next)[]).filter(
        (k) => next[k] !== p[k],
      );
      if (keys.length) {
        await c.orm.permits.update({
          where: { id: p.id },
          data: {
            ...permitData(d),
            progress_percent: next.progressPercent,
            progress_note: next.progressNote,
            progress_updated_at: keys.some((k) => k.startsWith("progress"))
              ? new Date()
              : undefined,
            version: { increment: 1 },
            updated_at: new Date(),
            updated_by: u.id,
          },
          select: { id: true },
        });
        const diff = (v: typeof next) =>
          Object.fromEntries(keys.map((k) => [k, v[k]]));
        await audit(c, u, "permit", p.id, "UPDATE", diff(p), diff(next));
      }
      return detail(c, p.id);
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23505")
      throw new ApiError(409, "Số giấy phép đã tồn tại tại cơ quan cấp này.");
    throw e;
  }
}

function changeData(p: Permit, b: Body, proposal: boolean) {
  if (!p.confirmed || terminal.includes(p.status))
    throw new ApiError(
      400,
      "Chỉ xử lý giấy phép đã xác nhận và chưa kết thúc.",
    );
  const type = proposal ? b.requestType : b.eventType;
  if (typeof type !== "string" || !Object.hasOwn(events, type))
    throw new ApiError(400, "Loại biến động không hợp lệ.");
  if (
    (type === "TIEP_TUC" && p.status !== "DA_TAM_DUNG") ||
    (type === "TAM_DUNG" && p.status === "DA_TAM_DUNG")
  )
    throw new ApiError(
      400,
      "Trạng thái thi công không phù hợp với biến động này.",
    );
  const note = optional(b.note, 2000),
    docNo = optional(b.docNo, 100),
    docDate = b.docDate ? day(b.docDate) : null,
    newEndDate = type === "GIA_HAN" ? day(b.newEndDate) : null;
  if ((proposal || type === "DIEU_CHINH") && !note)
    throw new ApiError(400, "Cần nhập lý do hoặc nội dung.");
  if (newEndDate && newEndDate <= p.effectiveEndDate)
    throw new ApiError(400, "Hạn mới phải sau hạn hiệu lực hiện tại.");
  if (newEndDate && !proposal && !docNo)
    throw new ApiError(400, "Gia hạn cần số văn bản.");
  if (["THU_HOI", "CHAM_DUT"].includes(type) && !note && !docNo)
    throw new ApiError(400, "Cần số văn bản hoặc lý do.");
  return { type, note, docNo, docDate, newEndDate };
}
async function record(
  c: Database,
  p: Permit,
  u: User,
  b: Body,
  proposal = false,
) {
  const d = changeData(p, b, proposal);
  const data = {
    permit_id: p.id,
    doc_no: d.docNo,
    doc_date: d.docDate ? new Date(d.docDate) : null,
    new_end_date: d.newEndDate ? new Date(d.newEndDate) : null,
    note: d.note,
    created_by: u.id,
  };
  const result = proposal
    ? await c.orm.permit_requests.create({
        data: { ...data, request_type: d.type },
        select: { id: true },
      })
    : await c.orm.permit_events.create({
        data: { ...data, event_type: d.type },
        select: { id: true },
      });
  if (!proposal)
    await c.query(
      "UPDATE permits SET version=version+1,updated_by=$2,updated_at=clock_timestamp() WHERE id=$1",
      [p.id, u.id],
    );
  await audit(
    c,
    u,
    "permit",
    p.id,
    proposal ? "REQUEST_CREATE" : "EVENT_" + d.type,
    null,
    proposal ? { ...d, requestId: result.id } : d,
  );
}
export async function change(
  id: string,
  mode: "confirm" | "void" | "events" | "requests",
  u: User,
  b: Body,
) {
  try {
    return await transaction(async (c) => {
      const p = await lock(c, id, u);
      verifyVersion(p, b);
      if (mode === "confirm") {
        if (p.confirmed) throw new ApiError(409, "Hồ sơ đã được xác nhận.");
        await c.orm.permits.update({
          where: { id },
          data: {
            confirmed_at: new Date(),
            confirmed_by: u.id,
            updated_at: new Date(),
            updated_by: u.id,
            version: { increment: 1 },
          },
          select: { id: true },
        });
        await audit(c, u, "permit", id, "CONFIRM");
      } else if (mode === "void") {
        const reason = text(b.reason, 1000);
        if (p.inspectionsCount)
          throw new ApiError(400, "Đã có đợt kiểm tra. Không thể hủy hồ sơ.");
        await c.orm.permits.update({
          where: { id },
          data: {
            voided_at: new Date(),
            voided_by: u.id,
            void_reason: reason,
            updated_at: new Date(),
            updated_by: u.id,
            version: { increment: 1 },
          },
          select: { id: true },
        });
        await c.orm.permit_requests.updateMany({
          where: { permit_id: id, status: "CHO_XU_LY" },
          data: {
            status: "TU_CHOI",
            handled_by: u.id,
            handled_at: new Date(),
            response: "Giấy phép đã bị hủy",
          },
        });
        await audit(c, u, "permit", id, "VOID", null, { reason });
      } else await record(c, p, u, b, mode === "requests");
      return detail(c, id);
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23505")
      throw new ApiError(409, "Đề xuất cùng loại đang chờ xử lý.");
    throw e;
  }
}
export async function decide(rid: string, approve: boolean, u: User, b: Body) {
  return transaction(async (c) => {
    // Every writer locks the permit before its proposals, including simultaneous void and approval.
    const ref = await c.orm.permit_requests.findUnique({
      where: { id: uuid(rid) },
      select: { permit_id: true },
    });
    if (!ref) throw new ApiError(404, "Không tìm thấy đề xuất.");
    const p = await lock(c, ref.permit_id, u);
    const r = (
      await c.query("SELECT * FROM permit_requests WHERE id=$1 FOR UPDATE", [
        rid,
      ])
    ).rows[0];
    if (r.status !== "CHO_XU_LY")
      throw new ApiError(409, "Đề xuất đã được xử lý.");
    verifyVersion(p, b);
    const response = approve ? null : text(b.response, 1000);
    if (approve)
      await record(c, p, u, {
        eventType: r.request_type,
        newEndDate: r.new_end_date,
        docNo: optional(b.docNo, 100) ?? r.doc_no,
        docDate: b.docDate || r.doc_date,
        note: optional(b.note, 2000) ?? r.note,
      });
    await c.orm.permit_requests.update({
      where: { id: rid },
      data: {
        handled_at: new Date(),
        handled_by: u.id,
        status: approve ? "DA_DUYET" : "TU_CHOI",
        response,
      },
      select: { id: true },
    });
    await audit(
      c,
      u,
      "permit",
      p.id,
      approve ? "REQUEST_APPROVE" : "REQUEST_REJECT",
      null,
      { requestId: rid, type: r.request_type, response },
    );
    return { ok: true };
  });
}
