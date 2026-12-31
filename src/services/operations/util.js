import * as modCommon from "./bridge.js";
// Chuyển từ nghiệp vụ Windows 0.2.0 cho Next.js.

export const camel = (s) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
export function camelRow(r) {
  if (!r) return r;
  const o = {};
  for (const k of Object.keys(r)) o[camel(k)] = r[k];
  return o;
}
/** Văn phòng chỉ được thao tác trên dữ liệu thuộc Văn phòng được phân công. */
export function assertOffice(u, officeId) {
  if (u.isOfficeScoped && !u.officeIds.includes(officeId))
    throw new modCommon.ForbiddenException(
      "Giấy phép/dữ liệu này không thuộc Văn phòng được phân công của bạn",
    );
}
export function mapPgError(e) {
  if (e?.code === "23505")
    throw new modCommon.ConflictException(
      "Dữ liệu đã tồn tại (trùng số giấy phép của cùng cơ quan cấp hoặc mã đã dùng)",
    );
  if (e?.code === "23514")
    throw new modCommon.BadRequestException(
      "Dữ liệu không hợp lệ (kiểm tra Km, ngày bắt đầu/kết thúc)",
    );
  if (e?.code === "23503")
    throw new modCommon.BadRequestException("Tham chiếu danh mục không hợp lệ");
  throw e;
}
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
/** Ngày dương lịch hợp lệ (loại 31/02, 30/02, 29/02 năm không nhuận...). */
export function validDate(s) {
  if (!DATE_RE.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return (
    t.getUTCFullYear() === y &&
    t.getUTCMonth() === m - 1 &&
    t.getUTCDate() === d
  );
}
export function pageParams(page, pageSize, def = 20) {
  const p = Math.max(1, parseInt(page ?? "1") || 1);
  const s = Math.min(
    100,
    Math.max(1, parseInt(pageSize ?? String(def)) || def),
  );
  return { p, s, offset: (p - 1) * s };
}
export const fmtKm = (m) =>
  `Km${Math.floor(m / 1000)}+${String(m % 1000).padStart(3, "0")}`;
export function parseKm(v) {
  if (typeof v === "number" && Number.isFinite(v)) return Math.round(v);
  const m = /^\s*(?:km)?\s*(\d+)\s*\+\s*(\d{1,3})\s*$/i.exec(String(v ?? ""));
  return m ? Number(m[1]) * 1000 + Number(m[2].padEnd(3, "0")) : null;
}
