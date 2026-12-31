import * as modMiscController from "./misc.controller.js";
// Chuyển từ nghiệp vụ Windows 0.2.0 cho Next.js.

import nodemailer from "nodemailer";

const TODAY = `(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date`;
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const d8 = (s) =>
  s ? String(s).slice(0, 10).split("-").reverse().join("/") : "";
/** Thông báo email hằng ngày (tùy chọn): bật khi cấu hình SMTP_HOST. Nội dung theo phạm vi của từng người nhận. */
export class NotificationsService {
  constructor({ db, alerts }) {
    Object.assign(this, { db, alerts });
    this.running = false;
  }
  get enabled() {
    return process.env.GP_EMAIL_ENABLED === "true" && !!process.env.SMTP_HOST;
  }
  transport() {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }
  async tick() {
    const hour = Number(process.env.DIGEST_HOUR ?? 7);
    const now = await this.db.one(
      `SELECT ${TODAY}::text AS d, extract(hour from now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::int AS h`,
    );
    if (now.h < hour) return;
    const done = (
      await this.db.one(
        `SELECT value FROM system_state WHERE key = 'digest_done'`,
      )
    )?.value;
    if (done === now.d) return;
    const att =
      (
        await this.db.one(
          `SELECT value FROM system_state WHERE key = 'digest_attempts'`,
        )
      )?.value ?? "";
    const [ad, an] = att.split(":");
    const n = ad === now.d ? Number(an) : 0;
    if (n >= 3) return;
    await this.db.query(
      `INSERT INTO system_state (key, value) VALUES ('digest_attempts', $1) ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = now()`,
      [`${now.d}:${n + 1}`],
    );
    const r = await this.sendDigest();
    if (r.failed === 0)
      await this.db.query(
        `INSERT INTO system_state (key, value) VALUES ('digest_done', $1) ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = now()`,
        [now.d],
      );
  }
  /** Gửi bản tổng hợp cảnh báo cho từng người có email. Trả về số thư đã gửi/lỗi/bỏ qua (không có nội dung). */
  async sendDigest() {
    if (this.running) return { sent: 0, failed: 0, skipped: 0 };
    this.running = true;
    try {
      await this.alerts.refresh();
      const users = await this.db
        .query(`SELECT u.id, u.full_name, u.email, r.is_office_scoped,
          COALESCE((SELECT array_agg(office_id) FROM user_offices WHERE user_id = u.id), '{}') AS offices,
          EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_code = u.role_code AND rp.permission_code = 'permit.confirm') AS can_confirm,
          EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_code = u.role_code AND rp.permission_code = 'system.config') AS can_config
        FROM users u JOIN roles r ON r.code = u.role_code
        WHERE u.is_active AND u.email IS NOT NULL AND u.email <> '' AND EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_code = u.role_code AND rp.permission_code = 'alert.read')`);
      const tr = this.transport();
      const out = { sent: 0, failed: 0, skipped: 0 };
      const base = (process.env.APP_URL ?? "").replace(/\/$/, "");
      for (const u of users) {
        if (
          await this.db.one(
            "SELECT 1 FROM notification_log WHERE user_id=$1 AND status='SENT' AND kind='DIGEST' AND (at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date=" +
              TODAY,
            [u.id],
          )
        ) {
          out.skipped++;
          continue;
        }
        const sc = u.is_office_scoped
          ? ` AND p.office_id = ANY($1::uuid[])`
          : ``;
        const pa = u.is_office_scoped ? [u.offices] : [];
        const list = (status) =>
          this.db.query(
            `SELECT p.id, p.permit_no, o.name AS org, f.name AS office, v.effective_end_date, v.days_left FROM permits p JOIN permit_status_v v ON v.id = p.id
          JOIN organizations o ON o.id = p.organization_id JOIN offices f ON f.id = p.office_id WHERE p.voided_at IS NULL AND v.status = '${status}'${sc} ORDER BY v.effective_end_date LIMIT 40`,
            pa,
          );
        const sap = await list("SAP_HET_HAN"),
          het = await list("DA_HET_HAN");
        const ov = await this.db.query(
          `SELECT x.description, x.due_date, p.permit_no, i.code FROM findings x JOIN inspections i ON i.id = x.inspection_id JOIN permits p ON p.id = i.permit_id
          WHERE x.status <> 'DA_HOAN_THANH' AND x.due_date < ${TODAY}${sc} ORDER BY x.due_date LIMIT 40`,
          pa,
        );
        const rq = u.can_confirm
          ? await this.db.query(
              `SELECT count(*)::int AS n FROM permit_requests WHERE status = 'CHO_XU_LY'`,
            )
          : [{ n: 0 }];
        const bk = u.can_config
          ? modMiscController.readBackupStatus()?.problem
          : undefined;
        const items =
          sap.length + het.length + ov.length + rq[0].n + (bk ? 1 : 0);
        if (!items) {
          out.skipped++;
          continue;
        }
        const date = d8((await this.db.one(`SELECT ${TODAY}::text AS d`)).d);
        const subject = `[Giấy phép thi công] ${date}: ${sap.length} sắp hết hạn, ${het.length} đã hết hạn, ${ov.length} tồn tại quá hạn khắc phục${rq[0].n ? `, ${rq[0].n} đề xuất chờ xử lý` : ""}${bk ? ", CẢNH BÁO SAO LƯU" : ""}`;
        const li = (a, f) =>
          a.length
            ? `<ul>${a.map((x) => `<li>${f(x)}</li>`).join("")}</ul>`
            : "<p><i>Không có.</i></p>";
        const html =
          `<p>Kính gửi ${esc(u.full_name)},</p><p>Tổng hợp cảnh báo ngày ${date}${u.is_office_scoped ? " (địa bàn Văn phòng được phân công)" : ""}:</p>` +
          `<h3>Giấy phép sắp hết hạn (${sap.length})</h3>${li(sap, (x) => `${esc(x.permit_no)} – ${esc(x.org)} (${esc(x.office)}): hạn ${d8(x.effective_end_date)}, còn ${x.days_left} ngày`)}` +
          `<h3>Giấy phép đã hết hạn (${het.length})</h3>${li(het, (x) => `${esc(x.permit_no)} – ${esc(x.org)} (${esc(x.office)}): hạn ${d8(x.effective_end_date)}, quá ${-x.days_left} ngày`)}` +
          `<h3>Tồn tại quá hạn khắc phục (${ov.length})</h3>${li(ov, (x) => `${esc(x.permit_no)} / ${esc(x.code)}: ${esc(x.description)} (hạn ${d8(x.due_date)})`)}` +
          (rq[0].n
            ? `<h3>Đề xuất của Văn phòng chờ xử lý: ${rq[0].n}</h3>`
            : "") +
          (bk
            ? `<h3 style="color:#b3372e">Cảnh báo sao lưu dữ liệu</h3><p>${esc(bk)}. Hãy kiểm tra trước khi dữ liệu có rủi ro.</p>`
            : "") +
          `<p>${base ? `<a href="${esc(base)}/alerts">Mở hệ thống</a>` : "Đăng nhập hệ thống để xem chi tiết."}</p><p><small>Thư tự động; cảnh báo chỉ để theo dõi, không thay đổi hiệu lực giấy phép.</small></p>`;
        const text = `Tổng hợp cảnh báo ${date}: ${sap.length} sắp hết hạn, ${het.length} đã hết hạn, ${ov.length} tồn tại quá hạn khắc phục. Đăng nhập hệ thống để xem chi tiết.`;
        try {
          await tr.sendMail({
            from: process.env.SMTP_FROM ?? "giayphep@localhost",
            to: u.email,
            subject,
            html,
            text,
          });
          await this.db.orm.notification_log.create({
            data: {
              kind: "DIGEST",
              user_id: u.id,
              recipient: u.email,
              subject,
              items,
              status: "SENT",
            },
            select: { id: true },
          });
          out.sent++;
        } catch (e) {
          await this.db.orm.notification_log.create({
            data: {
              kind: "DIGEST",
              user_id: u.id,
              recipient: u.email,
              subject,
              items,
              status: "FAILED",
              error: String(e.message).slice(0, 500),
            },
            select: { id: true },
          });
          out.failed++;
        }
      }
      return out;
    } finally {
      this.running = false;
    }
  }
}
