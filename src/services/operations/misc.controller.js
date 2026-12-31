import * as modCommon from "./bridge.js";
import * as modUtil from "./util.js";
// Chuyển từ nghiệp vụ Windows 0.2.0 cho Next.js.

import * as modFs from "fs";
import * as modPath from "path";
export function readBackupStatus() {
  const dir = process.env.BACKUP_DIR;
  if (!dir)
    return {
      problem:
        "Chưa có dữ liệu sao lưu (chưa cấu hình BACKUP_DIR hoặc sao lưu tự động)",
    };
  try {
    const j = JSON.parse(
      modFs.readFileSync(modPath.join(dir, "status.json"), "utf8"),
    );
    const age = (Date.now() - new Date(j.at).getTime()) / 3600e3;
    const problem = !j.ok
      ? "Lần sao lưu gần nhất thất bại"
      : !j.verified
        ? "Bản sao lưu gần nhất chưa qua kiểm tra phục hồi"
        : age > 36
          ? `Đã ${Math.floor(age)} giờ chưa có bản sao lưu mới`
          : undefined;
    return { ...j, ageHours: Math.round(age * 10) / 10, problem };
  } catch {
    return {
      problem:
        "Chưa có dữ liệu sao lưu (chưa cấu hình hoặc chưa chạy sao lưu tự động)",
    };
  }
}

export class MiscController {
  constructor({ db, auditSvc, notif }) {
    Object.assign(this, { db, auditSvc, notif });
  }

  async health() {
    await this.db.query("SELECT 1");
    return { status: "ok" };
  }

  async info() {
    const { permits, users } = this.db.orm;
    const sample =
      (await permits.findFirst({
        where: { is_sample: true },
        select: { id: true },
      })) ??
      (await users.findFirst({
        where: { is_sample: true },
        select: { id: true },
      }));
    return {
      hasSampleData: !!sample,
      hasRealPermits: !!(await permits.findFirst({
        where: { is_sample: false },
        select: { id: true },
      })),
    };
  }

  async status() {
    const [db] = await this.db.query(
      `SELECT pg_database_size(current_database())::bigint AS bytes, (SELECT count(*) FROM permits WHERE voided_at IS NULL)::int AS permits, (SELECT count(*) FROM users WHERE is_active)::int AS users`,
    );
    const al = await this.db.orm.alert_settings.findUniqueOrThrow({
      where: { id: 1 },
      select: { thresholds: true },
    });
    return {
      backup: readBackupStatus(),
      emailEnabled: this.notif.enabled,
      dbBytes: Number(db.bytes),
      permits: db.permits,
      activeUsers: db.users,
      alertThresholds: al.thresholds,
      serverTime: new Date().toISOString(),
    };
  }

  async notifications() {
    const log = await this.db.orm.notification_log.findMany({
      orderBy: { id: "desc" },
      take: 100,
      omit: { user_id: true },
    });
    return {
      emailEnabled: this.notif.enabled,
      log: log.map((row) => modUtil.camelRow({ ...row, id: String(row.id) })),
    };
  }
  /** Chạy thử gửi thông báo ngay (quản trị kiểm tra cấu hình SMTP). */

  async runDigest(actor) {
    if (!this.notif.enabled)
      throw new modCommon.BadRequestException(
        "Email đang tắt hoặc chưa có cấu hình SMTP.",
      );
    const r = await this.notif.sendDigest();
    await this.auditSvc.log("system", null, "DIGEST_RUN", null, r, actor);
    return r;
  }
}
