import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { sampleData } from "@/lib/data-mode";
import bcrypt from "bcryptjs";
import type { Database } from "@/lib/db";
import { db, transaction } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { audit, revokeAll } from "@/lib/audit";
import {
  roles,
  type RoleCode,
  type Session,
  type Account,
  type Page,
} from "@/types/session";
import { passwordPolicy } from "./auth";
import {
  active,
  checkFields,
  paging,
  text,
  uuid,
  type Body,
} from "./directory";
const fields = `SELECT u.is_sample AS "isSample",u.id,u.username,u.full_name AS "fullName",u.email,u.phone,u.role_code AS "roleCode",r.name AS "roleName",
 u.is_active AS "isActive",coalesce(u.locked_until>now(),false) AS "isLocked",u.must_change_password AS "mustChangePassword",
 u.last_login_at AS "lastLoginAt",u.created_at AS "createdAt",
 coalesce((SELECT json_agg(json_build_object('id',o.id,'name',o.name) ORDER BY o.code)
 FROM user_offices x JOIN offices o ON x.office_id=o.id WHERE x.user_id=u.id AND o.is_sample = ${sampleData}),'[]') AS offices
 FROM users u JOIN roles r ON u.role_code=r.code WHERE u.is_sample = ${sampleData}`;
export async function account(id: string, c?: Database) {
  const result = await (c ?? db()).query<Account>(
    fields + " AND u.id=$1" + (c ? " FOR UPDATE OF u" : ""),
    [uuid(id)],
  );
  if (!result.rowCount) throw new ApiError(404, "Không tìm thấy tài khoản.");
  return result.rows[0];
}
export async function accounts(q: URLSearchParams): Promise<Page<Account>> {
  const { page, pageSize, offset } = paging(q);
  const search = q.get("q")?.trim();
  const where: Prisma.usersWhereInput = {
    is_sample: sampleData,
    role_code: q.get("role") || undefined,
    ...(search
      ? {
          OR: [
            { username: { contains: search, mode: "insensitive" } },
            { full_name: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const orm = prisma();
  const [total, rows] = await Promise.all([
    orm.users.count({ where }),
    orm.users.findMany({
      where,
      skip: offset,
      take: pageSize,
      orderBy: [{ created_at: "desc" }, { id: "asc" }],
      select: {
        id: true,
        username: true,
        full_name: true,
        email: true,
        phone: true,
        role_code: true,
        roles: { select: { name: true } },
        is_active: true,
        is_sample: true,
        locked_until: true,
        must_change_password: true,
        last_login_at: true,
        created_at: true,
        user_offices: {
          where: { offices: { is_sample: sampleData } },
          orderBy: { offices: { code: "asc" } },
          select: { offices: { select: { id: true, name: true } } },
        },
      },
    }),
  ]);
  const items = rows.map((u) => ({
    id: u.id,
    username: u.username,
    fullName: u.full_name,
    email: u.email,
    phone: u.phone,
    roleCode: u.role_code as RoleCode,
    roleName: u.roles.name,
    isActive: u.is_active,
    isSample: u.is_sample,
    isLocked: !!u.locked_until && u.locked_until.getTime() > Date.now(),
    mustChangePassword: u.must_change_password,
    lastLoginAt: u.last_login_at?.toISOString() ?? null,
    createdAt: u.created_at.toISOString(),
    offices: u.user_offices.map((x) => x.offices),
  }));
  return { items, total, page, pageSize };
}
function contact(v: unknown, max: number) {
  return v == null || v === "" ? null : text(v, max);
}
async function officeIds(c: Database, role: RoleCode, v: unknown) {
  if (!Array.isArray(v))
    throw new ApiError(400, "Danh sách Văn phòng không hợp lệ.");
  if (role !== "VAN_PHONG") {
    if (v.length)
      throw new ApiError(400, "Chỉ tài khoản Văn phòng được gán địa bàn.");
    return [];
  }
  const ids = v.map(uuid).sort();
  if (!ids.length || new Set(ids).size !== ids.length)
    throw new ApiError(400, "Chọn ít nhất một Văn phòng, không chọn trùng.");
  const count = await c.orm.offices.count({
    where: { id: { in: ids }, is_active: true, is_sample: sampleData },
  });
  if (count !== ids.length)
    throw new ApiError(400, "Văn phòng không hợp lệ hoặc đã ngừng hoạt động.");
  return ids;
}
export async function saveAccount(actor: Session, b: Body, id?: string) {
  checkFields(b, [
    "fullName",
    "phone",
    "email",
    "roleCode",
    "officeIds",
    ...(id ? ["isActive"] : ["username", "password"]),
  ]);
  let hash: string | undefined;
  if (!id) {
    passwordPolicy(b.password);
    hash = await bcrypt.hash(b.password, 12);
  }
  try {
    return await transaction(async (c) => {
      await c.query("SELECT pg_advisory_xact_lock(245784)");
      const prev = id ? await account(id, c) : null;
      const username = prev?.username ?? text(b.username, 50, 3);
      if (!/^[a-zA-Z0-9._-]{3,50}$/.test(username))
        throw new ApiError(
          400,
          "Tên đăng nhập cần 3–50 ký tự gồm chữ không dấu, số, dấu chấm, gạch ngang hoặc gạch dưới.",
        );
      const role = (
        b.roleCode === undefined ? prev?.roleCode : b.roleCode
      ) as RoleCode;
      if (!roles.includes(role))
        throw new ApiError(400, "Vai trò không hợp lệ.");
      const name = text(
        b.fullName === undefined ? prev?.fullName : b.fullName,
        100,
        2,
      );
      const email = contact(b.email === undefined ? prev?.email : b.email, 254);
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        throw new ApiError(400, "Email không hợp lệ.");
      const phone = contact(b.phone === undefined ? prev?.phone : b.phone, 30);
      const enabled =
        b.isActive === undefined
          ? (prev?.isActive ?? true)
          : active(b.isActive);
      const oldIds = prev?.offices.map((o) => o.id).sort() ?? [];
      const ids = await officeIds(
        c,
        role,
        b.officeIds === undefined
          ? role === "VAN_PHONG"
            ? oldIds
            : []
          : b.officeIds,
      );
      if (prev?.id === actor.id && (!enabled || role !== prev.roleCode))
        throw new ApiError(400, "Không thể tự khóa hoặc đổi vai trò của mình.");
      if (
        prev?.roleCode === "QUAN_TRI" &&
        prev.isActive &&
        (!enabled || role !== "QUAN_TRI")
      ) {
        const other = await c.orm.users.findFirst({
          where: {
            is_sample: sampleData,
            is_active: true,
            role_code: "QUAN_TRI",
            id: { not: prev.id },
          },
          select: { id: true },
        });
        if (!other)
          throw new ApiError(
            400,
            "Cần giữ ít nhất một quản trị viên hoạt động.",
          );
      }
      let target: string;
      if (prev) {
        target = prev.id;
        const invalidate =
          role !== prev.roleCode ||
          enabled !== prev.isActive ||
          String(ids) !== String(oldIds);
        await c.orm.users.update({
          where: { id: target },
          data: {
            full_name: name,
            email,
            phone,
            role_code: role,
            is_active: enabled,
            token_version: { increment: invalidate ? 1 : 0 },
            updated_at: new Date(),
          },
          select: { id: true },
        });
        if (invalidate) await revokeAll(c, target);
        await c.orm.user_offices.deleteMany({ where: { user_id: target } });
      } else {
        if (!username || !hash)
          throw new ApiError(400, "Thiếu tài khoản hoặc mật khẩu");
        target = (
          await c.orm.users.create({
            data: {
              username,
              full_name: name,
              email,
              phone,
              role_code: role,
              password_hash: hash,
              is_sample: sampleData,
              must_change_password: true,
            },
            select: { id: true },
          })
        ).id;
      }
      if (ids.length)
        await c.orm.user_offices.createMany({
          data: ids.map((office_id) => ({ user_id: target, office_id })),
        });
      const next = await account(target, c);
      const summary = (u: Account) => ({
        username: u.username,
        fullName: u.fullName,
        roleCode: u.roleCode,
        isActive: u.isActive,
        officeIds: u.offices.map((o) => o.id),
      });
      await audit(
        c,
        actor,
        "user",
        target,
        prev ? "UPDATE" : "CREATE",
        prev ? summary(prev) : null,
        summary(next),
      );
      return next;
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23505")
      throw new ApiError(409, "Tên đăng nhập đã tồn tại.");
    throw e;
  }
}
export async function manageAccess(
  actor: Session,
  id: string,
  mode: "reset" | "unlock",
  b: Body,
) {
  let hash: string | undefined;
  if (mode === "reset") {
    if (uuid(id) === actor.id)
      throw new ApiError(
        400,
        "Hãy dùng mục Đổi mật khẩu cho tài khoản của mình.",
      );
    checkFields(b, ["password"]);
    passwordPolicy(b.password);
    hash = await bcrypt.hash(b.password, 12);
  }
  await transaction(async (c) => {
    const u = await account(id, c);
    if (hash) {
      await c.orm.users.update({
        where: { id },
        data: {
          password_hash: hash,
          must_change_password: true,
          failed_attempts: 0,
          locked_until: null,
          token_version: { increment: 1 },
          updated_at: new Date(),
        },
        select: { id: true },
      });
      await revokeAll(c, id);
    } else
      await c.orm.users.update({
        where: { id },
        data: { locked_until: null, failed_attempts: 0 },
        select: { id: true },
      });
    await audit(
      c,
      actor,
      "user",
      id,
      hash ? "RESET_PASSWORD" : "UNLOCK",
      null,
      { username: u.username },
    );
  });
  return { ok: true };
}
