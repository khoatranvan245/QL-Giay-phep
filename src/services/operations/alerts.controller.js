import * as modCommon from "./bridge.js";
import * as modUtil from "./util.js";
// Chuyển từ nghiệp vụ Windows 0.2.0 cho Next.js.

const HANDLING = ["CHUA_XU_LY", "DA_DON_DOC", "DA_PHAN_HOI", "DONG"];
export class AlertsController {
  constructor({ db, audit, alerts }) {
    Object.assign(this, { db, audit, alerts });
  }

  async settings() {
    return modUtil.camelRow(
      await this.db.one(
        `SELECT thresholds, updated_at FROM alert_settings WHERE id = 1`,
      ),
    );
  }

  async setSettings(body, u) {
    const t = body?.thresholds;
    if (
      !Array.isArray(t) ||
      !t.length ||
      t.length > 6 ||
      t.some((x) => !Number.isInteger(x) || x < 1 || x > 365) ||
      new Set(t).size !== t.length
    )
      throw new modCommon.BadRequestException(
        "Mốc cảnh báo phải là 1–6 số ngày nguyên khác nhau, từ 1 đến 365",
      );
    const sorted = [...t].sort((a, b) => b - a);
    const before = await this.db.one(
      `SELECT thresholds FROM alert_settings WHERE id = 1`,
    );
    await this.db.query(
      `UPDATE alert_settings SET thresholds = $1, updated_by = $2, updated_at = now() WHERE id = 1`,
      [sorted, u.id],
    );
    await this.audit.log(
      "alert_settings",
      "1",
      "UPDATE",
      before,
      { thresholds: sorted },
      u,
    );
    await this.alerts.refresh();
    return { thresholds: sorted };
  }

  async refresh() {
    await this.alerts.refresh();
    return { ok: true };
  }
  /** Danh sách giấy phép sắp hết hạn / đã hết hạn kèm tình trạng xử lý cảnh báo. */

  async list(bucket = "sap_het_han", officeId, handling, page, pageSize) {
    await this.alerts.refresh();
    const { p, s, offset } = modUtil.pageParams(page, pageSize);
    const where = [`v.status = $1`];
    const params = [bucket === "da_het_han" ? "DA_HET_HAN" : "SAP_HET_HAN"];
    if (officeId) {
      params.push(officeId);
      where.push(`p.office_id = $${params.length}`);
    }
    if (handling) {
      params.push(handling);
      where.push(
        `COALESCE(al.handling_status, 'CHUA_XU_LY') = $${params.length}`,
      );
    }
    const base = `FROM permits p JOIN permit_status_v v ON v.id = p.id JOIN offices f ON f.id = p.office_id
      JOIN organizations o ON o.id = p.organization_id JOIN routes r ON r.id = p.route_id
      LEFT JOIN LATERAL (SELECT * FROM alerts a WHERE a.permit_id = p.id AND a.threshold=CASE WHEN v.days_left<0 THEN 'QUA_HAN' ELSE (SELECT min(t)::text FROM alert_settings cfg,unnest(cfg.thresholds) t WHERE cfg.id=1 AND t>=v.days_left) END ORDER BY a.created_at DESC LIMIT 1) al ON true
      WHERE ${where.join(" AND ")}`;
    const total = Number(
      (await this.db.one(`SELECT count(*) ${base}`, params)).count,
    );
    const rows = await this.db.query(
      `SELECT p.id AS permit_id, p.code, p.permit_no, p.issuer_type, p.work_name, o.name AS organization_name, r.code AS route_code,
              p.km_start_m, p.km_end_m, f.id AS office_id, f.name AS office_name, v.effective_end_date, v.days_left, v.is_extended,
              al.id AS alert_id, al.threshold, COALESCE(al.handling_status, 'CHUA_XU_LY') AS handling_status, al.note, al.handled_at
       ${base} ORDER BY v.effective_end_date ASC, p.code LIMIT ${s} OFFSET ${offset}`,
      params,
    );
    return { items: rows.map(modUtil.camelRow), total, page: p, pageSize: s };
  }

  async handle(id, body, u) {
    if (!HANDLING.includes(body?.handlingStatus))
      throw new modCommon.BadRequestException("Tình trạng xử lý không hợp lệ");
    const a = await this.db.one(
      `SELECT a.*, p.office_id FROM alerts a JOIN permits p ON p.id = a.permit_id WHERE a.id = $1`,
      [id],
    );
    if (!a) throw new modCommon.NotFoundException("Không tìm thấy cảnh báo");
    modUtil.assertOffice(u, a.office_id);
    const note = (body.note ?? "").toString().slice(0, 1000) || null;
    await this.db.query(
      `UPDATE alerts SET handling_status = $2, note = $3, handled_by = $4, handled_at = now() WHERE id = $1`,
      [id, body.handlingStatus, note, u.id],
    );
    await this.audit.log(
      "alert",
      id,
      "HANDLE",
      { handlingStatus: a.handling_status, note: a.note },
      { handlingStatus: body.handlingStatus, note },
      u,
    );
    return { ok: true };
  }
}
