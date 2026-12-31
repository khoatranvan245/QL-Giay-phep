import { sampleData } from "@/lib/data-mode";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { transaction } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { audit, revokeAll } from "@/lib/audit";
import { token } from "@/lib/session";
import type { Session } from "@/types/session";
import type { users } from "@prisma/client";
import type { Database } from "@/lib/db";

const placeholder = bcrypt.hash(randomBytes(24).toString("hex"), 12);
export function passwordPolicy(password: unknown): asserts password is string {
  if (
    typeof password !== "string" ||
    password.length < 10 ||
    password.length > 72 ||
    Buffer.byteLength(password) > 72 ||
    !/[a-zA-Z]/.test(password) ||
    !/[0-9]/.test(password)
  )
    throw new ApiError(
      400,
      "Mật khẩu cần từ 10 đến 72 ký tự, có chữ Latin và số, tối đa 72 byte.",
    );
}
async function newSession(c: Database, id: string, version: number) {
  const s = await c.orm.user_sessions.create({
    data: { user_id: id, expires_at: new Date(Date.now() + 8 * 3600000) },
    select: { id: true },
  });
  return token(id, s.id, version);
}
export async function authenticate(username: unknown, password: unknown) {
  if (
    typeof username !== "string" ||
    !username.trim() ||
    username.length > 50 ||
    typeof password !== "string" ||
    !password ||
    password.length > 200
  )
    throw new ApiError(400, "Vui lòng nhập tài khoản và mật khẩu.");
  const result = await transaction(async (c) => {
    const {
      rows: [u],
    } = await c.query<
      Pick<
        users,
        | "id"
        | "username"
        | "password_hash"
        | "failed_attempts"
        | "token_version"
        | "is_active"
        | "must_change_password"
      > & { locked: boolean | null }
    >(
      `SELECT id,username,password_hash,failed_attempts,token_version,is_active,must_change_password,
      locked_until>now() AS locked FROM users WHERE lower(username)=lower($1) AND is_sample = ${sampleData} FOR UPDATE`,
      [username.trim()],
    );
    if (u?.locked) {
      await audit(c, u, "auth", u.id, "LOGIN_BLOCKED");
      return "locked" as const;
    }
    const ok = await bcrypt.compare(
      password,
      u?.password_hash ?? (await placeholder),
    );
    if (!u) return null;
    if (!u.is_active) {
      await audit(c, u, "auth", u.id, "LOGIN_INACTIVE");
      return null;
    }
    if (!ok || Buffer.byteLength(password) > 72) {
      const lock = u.failed_attempts >= 4;
      await c.query(
        `UPDATE users SET failed_attempts=$2,locked_until=CASE WHEN $3 THEN now()+interval '15 minutes' END WHERE id=$1`,
        [u.id, lock ? 0 : u.failed_attempts + 1, lock],
      );
      await audit(c, u, "auth", u.id, lock ? "ACCOUNT_LOCKED" : "LOGIN_FAILED");
      return null;
    }
    await c.orm.users.update({
      where: { id: u.id },
      data: {
        failed_attempts: 0,
        locked_until: null,
        last_login_at: new Date(),
      },
      select: { id: true },
    });
    await audit(c, u, "auth", u.id, "LOGIN");
    return {
      jwt: await newSession(c, u.id, u.token_version),
      mustChangePassword: u.must_change_password,
    };
  });
  if (!result) throw new ApiError(401, "Tài khoản hoặc mật khẩu không đúng.");
  if (result === "locked")
    throw new ApiError(
      429,
      "Tài khoản tạm khóa. Vui lòng thử lại sau 15 phút hoặc liên hệ quản trị.",
    );
  return result;
}
export async function changePassword(
  user: Session,
  body: Record<string, unknown>,
) {
  const { currentPassword, newPassword } = body;
  passwordPolicy(newPassword);
  if (
    typeof currentPassword !== "string" ||
    Buffer.byteLength(currentPassword) > 72 ||
    newPassword === currentPassword
  )
    throw new ApiError(
      400,
      "Nhập mật khẩu hiện tại và chọn mật khẩu mới khác mật khẩu cũ.",
    );
  return transaction(async (c) => {
    const {
      rows: [u],
    } = await c.query(
      `SELECT u.password_hash FROM users u JOIN user_sessions s ON s.user_id=u.id
    WHERE u.id=$1 AND s.id=$2 AND s.revoked_at IS NULL AND u.is_active AND u.is_sample = ${sampleData} FOR UPDATE OF u,s`,
      [user.id, user.sid],
    );
    if (!u || !(await bcrypt.compare(currentPassword, u.password_hash)))
      throw new ApiError(400, "Mật khẩu hiện tại không đúng.");
    const r = await c.orm.users.update({
      where: { id: user.id },
      data: {
        password_hash: await bcrypt.hash(newPassword, 12),
        must_change_password: false,
        token_version: { increment: 1 },
        updated_at: new Date(),
      },
      select: { token_version: true },
    });
    await revokeAll(c, user.id);
    await audit(c, user, "auth", user.id, "PASSWORD_CHANGED");
    return newSession(c, user.id, r.token_version);
  });
}
export async function revokeSession(user: Session) {
  await transaction(async (c) => {
    await c.orm.user_sessions.updateMany({
      where: { id: user.sid, user_id: user.id },
      data: { revoked_at: new Date() },
    });
    await audit(c, user, "auth", user.id, "LOGOUT");
  });
}
