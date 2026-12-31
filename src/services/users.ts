import { sampleData } from "@/lib/data-mode";
import bcrypt from "bcryptjs";
import type { PoolClient } from "pg";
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
export async function account(id: string, c?: PoolClient) {
  const result = await (c ?? db()).query<Account>(
    fields + " AND u.id=$1" + (c ? " FOR UPDATE OF u" : ""),
    [uuid(id)],
  );
  if (!result.rowCount) throw new ApiError(404, "Không tìm thấy tài khoản.");
  return result.rows[0];
}
export async function accounts(q: URLSearchParams): Promise<Page<Account>> {
  const { page, pageSize, offset } = paging(q);
  const args = [q.get("role") || null, "%" + (q.get("q") ?? "").trim() + "%"];
  const filter =
    " AND ($1::text IS NULL OR u.role_code=$1) AND (u.username ILIKE $2 OR u.full_name ILIKE $2)";
  const {
    rows: [n],
  } = await db().query(
    `SELECT count(*)::int AS total FROM users u WHERE u.is_sample = ${sampleData}` +
      filter,
    args,
  );
  const items = (
    await db().query<Account>(
      fields + filter + " ORDER BY u.created_at DESC,u.id LIMIT $3 OFFSET $4",
      [...args, pageSize, offset],
    )
  ).rows;
  return { items, total: n.total, page, pageSize };
}
function contact(v: unknown, max: number) {
  return v == null || v === "" ? null : text(v, max);
}
async function officeIds(c: PoolClient, role: RoleCode, v: unknown) {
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
  const result = await c.query(
    `SELECT id FROM offices WHERE id=ANY($1::uuid[]) AND is_active AND is_sample = ${sampleData}`,
    [ids],
  );
  if (result.rowCount !== ids.length)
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
        const other = await c.query(
          `SELECT 1 FROM users WHERE is_sample = ${sampleData} AND is_active AND role_code='QUAN_TRI' AND id<>$1`,
          [id],
        );
        if (!other.rowCount)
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
        await c.query(
          `UPDATE users SET full_name=$2,email=$3,phone=$4,role_code=$5,is_active=$6,
      token_version=token_version+$7,updated_at=now() WHERE id=$1`,
          [target, name, email, phone, role, enabled, invalidate ? 1 : 0],
        );
        if (invalidate) await revokeAll(c, target);
        await c.query("DELETE FROM user_offices WHERE user_id=$1", [target]);
      } else {
        const result = await c.query(
          `INSERT INTO users(username,full_name,email,phone,role_code,password_hash,is_sample,must_change_password)
      VALUES($1,$2,$3,$4,$5,$6,${sampleData},true) RETURNING id`,
          [username, name, email, phone, role, hash],
        );
        target = result.rows[0].id;
      }
      for (const oid of ids)
        await c.query(
          "INSERT INTO user_offices(user_id,office_id) VALUES($1,$2)",
          [target, oid],
        );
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
      await c.query(
        `UPDATE users SET password_hash=$2,must_change_password=true,failed_attempts=0,locked_until=NULL,
      token_version=token_version+1,updated_at=now() WHERE id=$1`,
        [id, hash],
      );
      await revokeAll(c, id);
    } else
      await c.query(
        "UPDATE users SET locked_until=NULL,failed_attempts=0 WHERE id=$1",
        [id],
      );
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
