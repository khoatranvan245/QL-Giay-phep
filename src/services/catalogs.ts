import { sampleData } from "@/lib/data-mode";
import { db, transaction } from "@/lib/db";
import { audit } from "@/lib/audit";
import { ApiError } from "@/lib/http";
import {
  active,
  checkFields,
  offices,
  text,
  uuid,
  type Body,
} from "./directory";
import { catalogs, type Entry, type Kind, type Options } from "@/types/permit";
import type { User } from "@/types/session";

const tables = {
  routes: "routes",
  organizations: "organizations",
  authorities: "issuing_authorities",
  jurisdictions: "jurisdictions",
};
const extra = {
  routes: ["roadClass"],
  organizations: ["taxCode", "address"],
  authorities: [],
  jurisdictions: ["officeId"],
};
export function catalogType(key: string) {
  if (!Object.hasOwn(catalogs, key))
    throw new ApiError(404, "Danh mục không tồn tại.");
  return key as Kind;
}
export function camel<T>(row: Body): T {
  return Object.fromEntries(
    Object.entries(row).map(([key, v]) => [
      key.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase()),
      v,
    ]),
  ) as T;
}
export function optional(v: unknown, max: number) {
  return v == null || (typeof v === "string" && !v.trim())
    ? null
    : text(v, max);
}
export async function entries(kind: Kind, q = new URLSearchParams()) {
  const table = tables[kind];
  const rows = (
    await db().query(
      "SELECT * FROM " +
        table +
        ` WHERE is_sample = ${sampleData} AND ($1 OR is_active) AND (name ILIKE $2 OR code ILIKE $2) ORDER BY ` +
        (kind === "routes" || kind === "jurisdictions" ? "code" : "name") +
        " LIMIT 1000",
      [q.get("all") === "true", "%" + (q.get("q") || "").trim() + "%"],
    )
  ).rows;
  return rows.map(camel<Entry>);
}
export async function options(): Promise<Options> {
  const q = new URLSearchParams("all=true");
  const [routes, organizations, authorities, jurisdictions, units] =
    await Promise.all([
      entries("routes", q),
      entries("organizations", q),
      entries("authorities", q),
      entries("jurisdictions", q),
      offices(),
    ]);
  return { routes, organizations, authorities, jurisdictions, offices: units };
}
export async function saveEntry(kind: Kind, b: Body, u: User, id?: string) {
  if (
    !u.permissions.includes("catalog.manage") &&
    (id || kind !== "organizations" || !u.permissions.includes("permit.write"))
  )
    throw new ApiError(403, "Bạn không có quyền sửa danh mục này.");
  const table = tables[kind];
  checkFields(b, ["name", "code", ...extra[kind], ...(id ? ["isActive"] : [])]);
  try {
    return await transaction(async (c) => {
      await c.query("SELECT pg_advisory_xact_lock(245784)");
      const before = id
        ? (
            await c.query(
              "SELECT * FROM " +
                table +
                ` WHERE is_sample = ${sampleData} AND id=$1 FOR UPDATE`,
              [uuid(id)],
            )
          ).rows[0]
        : null;
      if (id && !before) throw new ApiError(404, "Không tìm thấy mục này.");
      const d: Body = { ...(before ? camel<Body>(before) : {}), ...b };
      const values: Body = {
        name: text(d.name, 300),
        code:
          kind === "organizations" ? optional(d.code, 300) : text(d.code, 300),
        is_active: active(d.isActive ?? true),
      };
      if (kind === "routes") {
        const cl = d.roadClass ?? "QL";
        if (cl !== "QL" && cl !== "CAO_TOC" && cl !== "KHAC")
          throw new ApiError(400, "Loại đường không hợp lệ.");
        values.road_class = cl;
      }
      if (kind === "organizations") {
        values.tax_code = optional(d.taxCode, 300);
        values.address = optional(d.address, 300);
      }
      if (kind === "jurisdictions") {
        const office = d.officeId ? uuid(d.officeId) : null;
        if (
          office &&
          office !== before?.office_id &&
          !(
            await c.query(
              `SELECT id FROM offices WHERE id=$1 AND is_active AND is_sample = ${sampleData}`,
              [office],
            )
          ).rowCount
        )
          throw new ApiError(400, "Chọn Văn phòng đang hoạt động.");
        if (
          before &&
          office &&
          office !== before.office_id &&
          (
            await c.query(
              "SELECT id FROM permits WHERE jurisdiction_id=$1 AND office_id<>$2 AND voided_at IS NULL LIMIT 1",
              [id, office],
            )
          ).rowCount
        )
          throw new ApiError(
            409,
            "Địa bàn còn hồ sơ do Văn phòng khác phụ trách.",
          );
        values.office_id = office;
      }
      if (
        values.code &&
        (
          await c.query(
            "SELECT 1 FROM " +
              table +
              " WHERE lower(code)=lower($1) AND id IS DISTINCT FROM $2::uuid",
            [values.code, id ?? null],
          )
        ).rowCount
      )
        throw new ApiError(409, "Mã đã tồn tại trong danh mục.");
      const cols = Object.keys(values),
        args = Object.values(values),
        params = cols.map((_, i) => "$" + (i + 1));
      const sql = id
        ? "UPDATE " +
          table +
          " SET " +
          cols.map((col, i) => col + "=" + params[i]).join(",") +
          ` WHERE is_sample = ${sampleData} AND id=$` +
          (cols.length + 1)
        : "INSERT INTO " +
          table +
          " (" +
          cols.join(",") +
          ",is_sample) VALUES (" +
          params.join(",") +
          `,${sampleData})`;
      const row = (
        await c.query(sql + " RETURNING *", id ? [...args, id] : args)
      ).rows[0];
      await audit(c, u, kind, row.id, id ? "UPDATE" : "CREATE", before, row);
      return camel<Entry>(row);
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23505")
      throw new ApiError(409, "Mã hoặc tên đơn vị đã tồn tại.");
    throw e;
  }
}
