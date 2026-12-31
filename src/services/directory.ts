import { sampleData } from "@/lib/data-mode";
import { db, transaction } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { audit } from "@/lib/audit";
import type { Session, Office, Matrix, Page, LogEntry } from "@/types/session";
export type Body = Record<string, unknown>;
export function uuid(v: unknown) {
  if (
    typeof v !== "string" ||
    !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(v)
  )
    throw new ApiError(400, "Mã định danh không hợp lệ.");
  return v.toLowerCase();
}
export function text(v: unknown, max: number, min = 1) {
  if (typeof v !== "string" || v.trim().length < min || v.trim().length > max)
    throw new ApiError(400, "Kiểm tra tên hoặc độ dài dữ liệu.");
  return v.trim();
}
export function active(v: unknown) {
  if (typeof v !== "boolean")
    throw new ApiError(400, "Trạng thái không hợp lệ.");
  return v;
}
export function checkFields(b: Body, keys: string[]) {
  if (!Object.keys(b).length || Object.keys(b).some((k) => !keys.includes(k)))
    throw new ApiError(400, "Trường dữ liệu không hợp lệ.");
}
export function paging(q: URLSearchParams) {
  const page = Math.min(
    1000000,
    Math.max(1, parseInt(q.get("page") ?? "") || 1),
  );
  const pageSize = Math.min(
    100,
    Math.max(1, parseInt(q.get("pageSize") ?? "") || 20),
  );
  return { page, pageSize, offset: (page - 1) * pageSize };
}
const officeCols =
  'id,code,name,is_active AS "isActive",is_sample AS "isSample"';
export async function offices() {
  return (
    await db().query<Office>(
      `SELECT ` +
        officeCols +
        ` FROM offices WHERE is_sample = ${sampleData} ORDER BY code`,
    )
  ).rows;
}
export async function saveOffice(actor: Session, b: Body, id?: string) {
  checkFields(b, id ? ["name", "isActive"] : ["code", "name"]);
  try {
    return await transaction(async (c) => {
      await c.query("SELECT pg_advisory_xact_lock(245784)");
      if (!id) {
        const code = text(b.code, 30);
        if (!/^[a-zA-Z0-9_.-]+$/.test(code))
          throw new ApiError(
            400,
            "Mã chỉ gồm chữ không dấu, số, dấu chấm, gạch ngang hoặc gạch dưới.",
          );
        if (
          (
            await c.query("SELECT 1 FROM offices WHERE lower(code)=lower($1)", [
              code,
            ])
          ).rowCount
        )
          throw new ApiError(409, "Mã Văn phòng đã tồn tại.");
        const {
          rows: [office],
        } = await c.query<Office>(
          `INSERT INTO offices(code,name,is_sample) VALUES($1,$2,${sampleData}) RETURNING ` +
            officeCols,
          [code, text(b.name, 150, 2)],
        );
        await audit(c, actor, "office", office.id, "CREATE", null, office);
        return office;
      }
      const {
        rows: [before],
      } = await c.query<Office>(
        "SELECT " +
          officeCols +
          ` FROM offices WHERE id=$1 AND is_sample = ${sampleData} FOR UPDATE`,
        [uuid(id)],
      );
      if (!before) throw new ApiError(404, "Không tìm thấy Văn phòng.");
      const enabled =
        b.isActive === undefined ? before.isActive : active(b.isActive);
      if (
        !enabled &&
        (await c.query("SELECT 1 FROM user_offices WHERE office_id=$1", [id]))
          .rowCount
      )
        throw new ApiError(
          409,
          "Cần chuyển các tài khoản được phân công trước khi ngừng Văn phòng.",
        );
      const {
        rows: [office],
      } = await c.query<Office>(
        "UPDATE offices SET name=$2,is_active=$3 WHERE id=$1 RETURNING " +
          officeCols,
        [
          id,
          b.name === undefined ? before.name : text(b.name, 150, 2),
          enabled,
        ],
      );
      await audit(c, actor, "office", id, "UPDATE", before, office);
      return office;
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23505")
      throw new ApiError(409, "Mã Văn phòng đã tồn tại.");
    throw e;
  }
}
export async function matrix(): Promise<Matrix> {
  const [roles, permissions, grants] = await Promise.all([
    db().query(
      `SELECT code,name,is_office_scoped AS "isOfficeScoped" FROM roles ORDER BY array_position(ARRAY['QUAN_TRI','PHONG_QL_TCGT','PHONG_QLBT','VAN_PHONG'],code)`,
    ),
    db().query("SELECT code,description FROM permissions ORDER BY code"),
    db().query(
      'SELECT role_code AS "roleCode",permission_code AS "permissionCode" FROM role_permissions',
    ),
  ]);
  return {
    roles: roles.rows,
    permissions: permissions.rows,
    grants: grants.rows,
  };
}
export async function logs(q: URLSearchParams): Promise<Page<LogEntry>> {
  const { page, pageSize, offset } = paging(q);
  const entity = q.get("entity") || null;
  const {
    rows: [n],
  } = await db().query(
    "SELECT count(*)::int AS total FROM audit_logs WHERE ($1::text IS NULL OR entity=$1)",
    [entity],
  );
  const result = await db().query<LogEntry>(
    `SELECT id,at,entity,entity_id AS "entityId",action,before,after,username,ip FROM audit_logs
 WHERE ($1::text IS NULL OR entity=$1) ORDER BY id DESC LIMIT $2 OFFSET $3`,
    [entity, pageSize, offset],
  );
  return { items: result.rows, total: n.total, page, pageSize };
}
