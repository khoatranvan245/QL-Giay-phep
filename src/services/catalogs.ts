import { sampleData } from "@/lib/data-mode";
import { prisma } from "@/lib/prisma";
import { transaction } from "@/lib/db";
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
  const orm = prisma();
  const contains = (q.get("q") || "").trim();
  const filter = { contains, mode: "insensitive" as const };
  const where = {
    is_sample: sampleData,
    is_active: q.get("all") === "true" ? undefined : true,
    OR: [{ name: filter }, { code: filter }],
  };
  const rows = await (kind === "routes"
    ? orm.routes.findMany({ where, orderBy: { code: "asc" }, take: 1000 })
    : kind === "jurisdictions"
      ? orm.jurisdictions.findMany({
          where,
          orderBy: { code: "asc" },
          take: 1000,
        })
      : kind === "organizations"
        ? orm.organizations.findMany({
            where,
            orderBy: { name: "asc" },
            take: 1000,
          })
        : orm.issuing_authorities.findMany({
            where,
            orderBy: { name: "asc" },
            take: 1000,
          }));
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
      const values: {
        name: string;
        code: string | null;
        is_active: boolean;
        road_class?: string;
        tax_code?: string | null;
        address?: string | null;
        office_id?: string | null;
      } = {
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
      const where = { id: id ?? "", is_sample: sampleData };
      const common = { name: values.name, is_active: values.is_active };
      const required = { ...common, code: values.code! };
      const route = { ...required, road_class: values.road_class };
      const region = { ...required, office_id: values.office_id };
      const org = {
        ...common,
        code: values.code,
        tax_code: values.tax_code,
        address: values.address,
      };
      const row = await (kind === "routes"
        ? id
          ? c.orm.routes.update({ where, data: route })
          : c.orm.routes.create({ data: { ...route, is_sample: sampleData } })
        : kind === "jurisdictions"
          ? id
            ? c.orm.jurisdictions.update({ where, data: region })
            : c.orm.jurisdictions.create({
                data: { ...region, is_sample: sampleData },
              })
          : kind === "organizations"
            ? id
              ? c.orm.organizations.update({ where, data: org })
              : c.orm.organizations.create({
                  data: { ...org, is_sample: sampleData },
                })
            : id
              ? c.orm.issuing_authorities.update({ where, data: required })
              : c.orm.issuing_authorities.create({
                  data: { ...required, is_sample: sampleData },
                }));
      await audit(c, u, kind, row.id, id ? "UPDATE" : "CREATE", before, row);
      return camel<Entry>(row);
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23505")
      throw new ApiError(409, "Mã hoặc tên đơn vị đã tồn tại.");
    throw e;
  }
}
