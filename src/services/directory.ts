import { prisma } from "@/lib/prisma";
import { roles as roleOrder, type RoleCode } from "@/types/session";
import { sampleData } from "@/lib/data-mode";
import { transaction } from "@/lib/db";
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
export async function offices(): Promise<Office[]> {
  const rows = await prisma().offices.findMany({
    where: { is_sample: sampleData },
    orderBy: { code: "asc" },
    select: {
      id: true,
      code: true,
      name: true,
      is_sample: true,
      is_active: true,
    },
  });
  return rows.map(({ id, code, name, is_active, is_sample }) => ({
    id,
    code,
    name,
    isActive: is_active,
    isSample: is_sample,
  }));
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
        const row = await c.orm.offices.create({
          data: { code, name: text(b.name, 150, 2), is_sample: sampleData },
        });
        const office = {
          id: row.id,
          code: row.code,
          name: row.name,
          isActive: row.is_active,
          isSample: row.is_sample,
        };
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
        (await c.orm.user_offices.count({ where: { office_id: id } }))
      )
        throw new ApiError(
          409,
          "Cần chuyển các tài khoản được phân công trước khi ngừng Văn phòng.",
        );
      const row = await c.orm.offices.update({
        where: { id },
        data: {
          name: b.name === undefined ? before.name : text(b.name, 150, 2),
          is_active: enabled,
        },
      });
      const office = {
        id: row.id,
        code: row.code,
        name: row.name,
        isActive: row.is_active,
        isSample: row.is_sample,
      };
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
  const orm = prisma();
  const [roles, permissions, grants] = await Promise.all([
    orm.roles.findMany(),
    orm.permissions.findMany({ orderBy: { code: "asc" } }),
    orm.role_permissions.findMany(),
  ]);
  const rank = (code: string) => roleOrder.indexOf(code as RoleCode);
  return {
    roles: roles
      .sort((a, b) => rank(a.code) - rank(b.code))
      .map((r) => ({
        code: r.code as RoleCode,
        name: r.name,
        isOfficeScoped: r.is_office_scoped,
      })),
    permissions,
    grants: grants.map((g) => ({
      roleCode: g.role_code as RoleCode,
      permissionCode: g.permission_code,
    })),
  };
}
export async function logs(q: URLSearchParams): Promise<Page<LogEntry>> {
  const { page, pageSize, offset } = paging(q);
  const where = { entity: q.get("entity") || undefined };
  const orm = prisma();
  const [total, rows] = await Promise.all([
    orm.audit_logs.count({ where }),
    orm.audit_logs.findMany({
      where,
      take: pageSize,
      skip: offset,
      orderBy: { id: "desc" },
      omit: { user_id: true },
    }),
  ]);
  return {
    items: rows.map(({ id, at, entity_id, ...rest }) => ({
      ...rest,
      id: String(id),
      at: at.toISOString(),
      entityId: entity_id,
    })),
    total,
    page,
    pageSize,
  };
}
