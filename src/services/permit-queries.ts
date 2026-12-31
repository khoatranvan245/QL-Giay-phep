import { sampleData } from "@/lib/data-mode";
import type { Database } from "@/lib/db";
import { db, transaction } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { paging, uuid } from "./directory";
import { camel } from "./catalogs";
import {
  states,
  statuses,
  type Permit,
  type Detail,
  type Count,
  type QueueItem,
} from "@/types/permit";
import type { User, Page } from "@/types/session";
const SELECT = `
  SELECT p.confirmed_at IS NOT NULL AS confirmed,r.name AS route,o.name AS organization,p.id, p.code, p.permit_no, p.issue_date, p.issuer_type, p.work_name, p.content, p.conditions,
    p.km_start_m, p.km_end_m, p.start_date, p.end_date, v.effective_end_date, v.days_left, v.status, v.is_extended,
    p.confirmed_at, p.version, p.voided_at, p.void_reason, p.progress_note, p.progress_percent, p.progress_updated_at, p.is_sample, p.created_at, p.updated_at,
    a.id AS authority_id, a.name AS authority_name, o.id AS organization_id, o.name AS organization_name,
    r.id AS route_id, r.code AS route_code, r.name AS route_name, j.id AS jurisdiction_id, j.name AS jurisdiction_name,
    f.id AS office_id, f.name AS office_name,
    (SELECT count(*) FROM inspections i WHERE i.permit_id = p.id)::int AS inspections_count
  FROM permits p JOIN permit_status_v v ON v.id = p.id JOIN issuing_authorities a ON a.id = p.authority_id
  JOIN organizations o ON o.id = p.organization_id JOIN routes r ON r.id = p.route_id
  LEFT JOIN jurisdictions j ON j.id = p.jurisdiction_id JOIN offices f ON f.id = p.office_id`;

export function day(v: unknown) {
  if (
    typeof v === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    v >= "0001-01-01"
  ) {
    const d = new Date(v + "T00:00:00Z");
    if (Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v)
      return v;
  }
  throw new ApiError(400, "Ngày không hợp lệ.");
}
export function metres(v: unknown) {
  if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > 5000000)
    throw new ApiError(
      400,
      "Lý trình phải là số mét nguyên từ 0 đến 5.000.000.",
    );
  return v;
}
export async function counts() {
  return (
    await db().query<Count>(
      `SELECT v.status,p.issuer_type AS "issuerType",count(*)::int AS n FROM permits p JOIN permit_status_v v ON v.id=p.id WHERE p.is_sample = ${sampleData} AND p.voided_at IS NULL GROUP BY 1,2`,
    )
  ).rows;
}
async function pageOf<T>(
  q: URLSearchParams,
  sql: string,
  args: unknown[],
  order: string,
): Promise<Page<T>> {
  const { page, pageSize, offset } = paging(q);
  const total = (
    await db().query(
      "SELECT count(*)::int AS n FROM (" + sql + ") filtered",
      args,
    )
  ).rows[0].n;
  const result = await db().query(
    sql + " ORDER BY " + order + " LIMIT " + pageSize + " OFFSET " + offset,
    args,
  );
  return { page, pageSize, total, items: result.rows.map(camel<T>) };
}
export async function list(q = new URLSearchParams()) {
  const where = [`p.is_sample = ${sampleData}`],
    args: unknown[] = [];
  function add(sql: string, v: unknown) {
    args.push(v);
    where.push(sql.replaceAll("?", "$" + args.length));
  }
  const term = q.get("q")?.trim();
  if (term)
    add(
      "(p.permit_no ILIKE ? OR p.code ILIKE ? OR p.work_name ILIKE ? OR o.name ILIKE ?)",
      "%" + term + "%",
    );
  const status = q.get("status");
  if (status && !Object.hasOwn(statuses, status))
    throw new ApiError(400, "Trạng thái không hợp lệ.");
  if (status) add("v.status=?", status);
  if (status !== "DA_HUY") where.push("p.voided_at IS NULL");
  if (q.get("issuerType")) add("p.issuer_type=?", q.get("issuerType"));
  for (const [k, col] of Object.entries({
    authorityId: "authority_id",
    organizationId: "organization_id",
    routeId: "route_id",
    officeId: "office_id",
    jurisdictionId: "jurisdiction_id",
  }))
    if (q.get(k)) add("p." + col + "=?", uuid(q.get(k)));
  for (const [k, col] of Object.entries({
    issueFrom: "p.issue_date>=",
    issueTo: "p.issue_date<=",
    endFrom: "v.effective_end_date>=",
    endTo: "v.effective_end_date<=",
  }))
    if (q.get(k)) add(col + "?", day(q.get(k)));
  if (q.get("kmFrom")) add("p.km_end_m>=?", metres(Number(q.get("kmFrom"))));
  if (q.get("kmTo")) add("p.km_start_m<=?", metres(Number(q.get("kmTo"))));
  if (q.get("unconfirmed") === "true") where.push("p.confirmed_at IS NULL");
  if (q.get("noInspection") === "true")
    where.push(
      "v.status IN ('DANG_THI_CONG','SAP_HET_HAN','DA_HET_HAN') AND NOT EXISTS(SELECT FROM inspections x WHERE x.permit_id=p.id AND x.status<>'CHUA_KIEM_TRA')",
    );
  for (const flag of ["openFindings", "anyFindings"])
    if (q.get(flag) === "true")
      where.push(
        "EXISTS(SELECT FROM findings z JOIN inspections x ON z.inspection_id=x.id WHERE x.permit_id=p.id" +
          (flag === "openFindings"
            ? " AND z.status IN ('CAN_KHAC_PHUC','DANG_KHAC_PHUC','CHUA_KHAC_PHUC')"
            : "") +
          ")",
      );
  return pageOf<Permit>(
    q,
    SELECT + " WHERE " + where.join(" AND "),
    args,
    "p.issue_date DESC,p.code DESC",
  );
}
const proposalFields = `pr.id,pr.permit_id,pr.request_type,pr.new_end_date,pr.doc_no,pr.doc_date,pr.note,pr.status,pr.created_at,pr.handled_at,pr.response,cu.full_name AS created_by_name,h.full_name AS handled_by_name`;
const proposalJoin = ` FROM permit_requests pr LEFT JOIN users cu ON cu.id=pr.created_by LEFT JOIN users h ON h.id=pr.handled_by `;
export function requests(q: URLSearchParams, u: User) {
  const status = q.get("status") || "CHO_XU_LY";
  if (!Object.hasOwn(states, status))
    throw new ApiError(400, "Trạng thái đề xuất không hợp lệ.");
  return pageOf<QueueItem>(
    q,
    "SELECT " +
      proposalFields +
      ",p.permit_no,p.work_name,o.name AS organization_name,f.name AS office_name" +
      proposalJoin +
      ` JOIN permits p ON p.id=pr.permit_id JOIN offices f ON f.id=p.office_id JOIN organizations o ON o.id=p.organization_id
 WHERE p.is_sample = ${sampleData} AND pr.status=$1 AND ($2::uuid[] IS NULL OR p.office_id=ANY($2)) AND ($3::uuid IS NULL OR p.office_id=$3)`,
    [
      status,
      u.isOfficeScoped ? u.officeIds : null,
      q.get("officeId") ? uuid(q.get("officeId")) : null,
    ],
    "pr.created_at,pr.id",
  );
}
export async function permit(c: Database, id: string) {
  const p = (
    await c.query(SELECT + ` WHERE p.id=$1 AND p.is_sample = ${sampleData}`, [
      id,
    ])
  ).rows[0];
  if (!p) throw new ApiError(404, "Không tìm thấy giấy phép.");
  return camel<Permit>(p);
}
export async function detail(c: Database, id: string) {
  const p = await permit(c, id);
  const rows = async (sql: string) =>
    (await c.query(sql, [id])).rows.map(camel);
  const events = await rows(
    "SELECT e.id,e.event_type,e.doc_no,e.doc_date,e.new_end_date,e.note,e.created_at,u.full_name AS created_by_name FROM permit_events e LEFT JOIN users u ON u.id=e.created_by WHERE e.permit_id=$1 ORDER BY e.created_at DESC",
  );
  const files = await rows(
    "SELECT f.id,f.kind,f.file_name,f.mime,f.size_bytes,f.uploaded_at,u.full_name AS uploaded_by_name FROM permit_files f LEFT JOIN users u ON u.id=f.uploaded_by WHERE f.permit_id=$1 ORDER BY f.uploaded_at DESC",
  );
  const inspections = (
    await c.orm.inspections.findMany({
      where: { permit_id: id, is_sample: sampleData },
      select: {
        id: true,
        code: true,
        inspect_date: true,
        status: true,
        inspectors: true,
      },
      orderBy: { inspect_date: "desc" },
    })
  ).map(({ inspect_date, ...row }) => ({
    ...row,
    inspectDate: inspect_date.toISOString().slice(0, 10),
  }));
  const history = (
    await c.orm.audit_logs.findMany({
      where: { entity: "permit", entity_id: id },
      orderBy: { id: "desc" },
      take: 100,
      select: {
        id: true,
        at: true,
        action: true,
        username: true,
        before: true,
        after: true,
      },
    })
  ).map((row) => ({ ...row, at: row.at.toISOString(), id: String(row.id) }));
  const requests = await rows(
    "SELECT " +
      proposalFields +
      proposalJoin +
      " WHERE pr.permit_id=$1 ORDER BY pr.created_at DESC",
  );
  return { ...p, events, files, inspections, history, requests } as Detail;
}
export async function getPermit(id: string) {
  return transaction(async (c) => {
    await c.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
    return detail(c, uuid(id));
  });
}
