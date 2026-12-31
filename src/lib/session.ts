import { sampleData } from "@/lib/data-mode";
import type { Session, User } from "@/types/session";
import { SignJWT, jwtVerify } from "jose";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { ApiError } from "./http";

export const cookieName = "gp_phase2";
export const options = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 28800,
  secure: Boolean(process.env.VERCEL) || process.env.COOKIE_SECURE === "true",
};
function key() {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw Error("Thiếu khóa phiên");
  return new TextEncoder().encode(value);
}
export function token(id: string, sid: string, version: number) {
  return new SignJWT({ sid, version })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(id)
    .setIssuer("gp-phase2")
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(key());
}
export async function session(): Promise<Session | null> {
  const raw = (await cookies()).get(cookieName)?.value;
  if (!raw) return null;
  const result = await jwtVerify(raw, key(), {
    algorithms: ["HS256"],
    issuer: "gp-phase2",
  }).catch(() => null);
  if (!result?.payload.sub || typeof result.payload.sid !== "string")
    return null;
  const { sub, sid, version } = result.payload;
  const rows = await prisma().$queryRaw<
    User[]
  >`SELECT u.is_sample AS "isSample",u.id,u.username,u.email,u.phone,u.role_code AS "roleCode",u.must_change_password AS "mustChangePassword",
       r.is_office_scoped AS "isOfficeScoped",
       ARRAY(SELECT o.id FROM offices o JOIN user_offices a ON a.office_id=o.id 
         WHERE a.user_id=u.id AND o.is_active AND o.is_sample = ${sampleData} ORDER BY o.code) AS "officeIds",u.full_name AS "fullName",r.name AS "roleName",
       ARRAY(SELECT permission_code FROM role_permissions WHERE role_code=u.role_code) AS permissions
       FROM users u JOIN roles r ON r.code=u.role_code JOIN user_sessions s ON s.user_id=u.id
       WHERE u.id=${sub}::uuid AND s.id=${sid}::uuid AND u.token_version=${version} AND u.is_sample = ${sampleData} AND u.is_active
         
         AND (u.locked_until IS NULL OR u.locked_until<=now()) AND s.revoked_at IS NULL AND s.expires_at>now()`;
  return rows[0] ? { ...rows[0], sid } : null;
}
export async function requireUser(permission?: string, allowPending = false) {
  const user = await session();
  if (!user) throw new ApiError(401, "Vui lòng đăng nhập lại.");
  if (user.mustChangePassword && !allowPending)
    throw new ApiError(
      403,
      "Cần đổi mật khẩu trước khi sử dụng.",
      "MUST_CHANGE_PASSWORD",
    );
  if (permission && !user.permissions.includes(permission))
    throw new ApiError(403, "Không có quyền thực hiện.");
  return user;
}

export async function pageUser(permission?: string, allowPending = false) {
  const user = await session();
  if (!user) redirect("/login");
  if (user.mustChangePassword && !allowPending) redirect("/change-password");
  if (permission && !user.permissions.includes(permission))
    redirect(permission === "permit.read" ? "/change-password" : "/dashboard");
  const { sid: _private, ...profile } = user;
  return profile;
}
