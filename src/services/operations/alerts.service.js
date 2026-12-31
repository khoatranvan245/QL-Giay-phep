// Chuyển từ nghiệp vụ Windows 0.2.0 cho Next.js.

// Mức cảnh báo hiện hành của từng giấy phép: QUA_HAN hoặc mốc nhỏ nhất còn >= số ngày còn lại (15/07/03, cấu hình được).
const CURRENT = `
  SELECT v.id AS permit_id,
    CASE WHEN v.days_left < 0 THEN 'QUA_HAN'
         ELSE (SELECT min(t)::text FROM alert_settings s, unnest(s.thresholds) t WHERE s.id = 1 AND t >= v.days_left) END AS lab
  FROM permit_status_v v WHERE v.status IN ('DA_HET_HAN', 'SAP_HET_HAN')`;
export const FINDING_STATUS_SQL = `
  UPDATE inspections i SET status = s.st, version=i.version+1, updated_at = now()
  FROM (SELECT inspection_id, CASE
      WHEN bool_and(status = 'DA_HOAN_THANH') THEN 'DA_HOAN_THANH'
      WHEN bool_or(status = 'CHUA_KHAC_PHUC') THEN 'CHUA_KHAC_PHUC'
      WHEN bool_or(status = 'DANG_KHAC_PHUC') THEN 'DANG_KHAC_PHUC'
      WHEN bool_and(status IN ('DA_KHAC_PHUC','DA_HOAN_THANH')) THEN 'DA_KHAC_PHUC'
      ELSE 'CO_TON_TAI' END AS st
    FROM findings GROUP BY inspection_id) s
  WHERE i.id = s.inspection_id AND i.status <> s.st`;
export class AlertsService {
  constructor({ db }) {
    Object.assign(this, { db });
  }
  async refresh() {
    await this.db.tx(async (c) => {
      await c.query(`INSERT INTO alerts (permit_id, threshold) SELECT permit_id, lab FROM (${CURRENT}) cur WHERE lab IS NOT NULL
        ON CONFLICT (permit_id, threshold) DO UPDATE SET handling_status = 'CHUA_XU_LY', note = NULL, handled_by = NULL, handled_at = NULL
        WHERE alerts.handling_status = 'DONG' AND alerts.note LIKE 'Tự đóng%'`);
      await c.query(`UPDATE alerts a SET handling_status = 'DONG', note = 'Tự đóng: không còn thuộc diện cảnh báo', handled_at = now()
        WHERE a.handling_status <> 'DONG' AND NOT EXISTS (SELECT 1 FROM (${CURRENT}) cur WHERE cur.permit_id = a.permit_id AND cur.lab = a.threshold)`);
      await c.query(`UPDATE findings SET status = 'CHUA_KHAC_PHUC', updated_at = now()
        WHERE due_date < (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND status IN ('CAN_KHAC_PHUC','DANG_KHAC_PHUC')`);
      await c.query(FINDING_STATUS_SQL);
    });
  }
}
