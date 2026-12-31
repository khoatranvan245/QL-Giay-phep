import * as modCommon from "./bridge.js";
import * as modUtil from "./util.js";
// Chuyển từ nghiệp vụ Windows 0.2.0 cho Next.js.

import ExcelJS from "exceljs";

const ST = {
  DA_HUY: "Đã hủy (nhập nhầm)",
  CHUA_DEN: "Chưa đến thời gian thi công",
  DANG_THI_CONG: "Đang thi công",
  SAP_HET_HAN: "Sắp hết hạn",
  DA_HET_HAN: "Đã hết hạn",
  DA_HOAN_THANH: "Đã hoàn thành",
  DA_TAM_DUNG: "Đã tạm dừng",
  DA_THU_HOI: "Đã thu hồi",
  DA_CHAM_DUT: "Đã chấm dứt hiệu lực",
};
const IST = {
  CHUA_KIEM_TRA: "Chưa kiểm tra",
  DA_KIEM_TRA: "Đã kiểm tra",
  CO_TON_TAI: "Có tồn tại cần khắc phục",
  DANG_KHAC_PHUC: "Đang khắc phục",
  DA_KHAC_PHUC: "Đã khắc phục (chờ xác nhận)",
  CHUA_KHAC_PHUC: "Chưa khắc phục",
  DA_HOAN_THANH: "Đã hoàn thành xử lý",
};
const FST = {
  CAN_KHAC_PHUC: "Cần khắc phục",
  DANG_KHAC_PHUC: "Đang khắc phục",
  DA_KHAC_PHUC: "Đã khắc phục, chờ xác nhận",
  CHUA_KHAC_PHUC: "Chưa khắc phục",
  DA_HOAN_THANH: "Đã hoàn thành xử lý",
};
const ISS = { KHU: "Khu QLĐB III cấp", KHAC: "Cơ quan khác cấp" };
const d8 = (s) =>
  s ? String(s).slice(0, 10).split("-").reverse().join("/") : "";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const OPEN_F = `('CAN_KHAC_PHUC','DANG_KHAC_PHUC','CHUA_KHAC_PHUC')`;
const TODAY = `(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date`;
const MAX_ROWS = 20000;
export class ReportsController {
  constructor({ db, audit }) {
    Object.assign(this, { db, audit });
  }
  /** Điều kiện lọc dùng chung; Văn phòng luôn bị giới hạn trong địa bàn được phân công. */
  filter(q, u, a, dateCol) {
    const w = ["p.voided_at IS NULL"];
    const add = (c, v) => {
      a.push(v);
      w.push(c.replace("?", `$${a.length}`));
    };
    for (const k of [
      "officeId",
      "routeId",
      "authorityId",
      "organizationId",
      "jurisdictionId",
    ])
      if (q[k] && !UUID.test(q[k]))
        throw new modCommon.BadRequestException("Tiêu chí lọc không hợp lệ");
    for (const k of ["from", "to"])
      if (q[k] && !modUtil.validDate(q[k]))
        throw new modCommon.BadRequestException(
          "Ngày lọc không hợp lệ (YYYY-MM-DD)",
        );
    const scope = u.isOfficeScoped ? u.officeIds : null;
    if (scope) {
      if (q.officeId && !scope.includes(q.officeId))
        throw new modCommon.ForbiddenException(
          "Chỉ xem được dữ liệu của Văn phòng được phân công",
        );
      add("p.office_id = ANY(?::uuid[])", q.officeId ? [q.officeId] : scope);
    } else if (q.officeId) add("p.office_id = ?", q.officeId);
    if (q.from) add(`${dateCol} >= ?`, q.from);
    if (q.to) add(`${dateCol} <= ?`, q.to);
    if (q.issuerType && ["KHU", "KHAC"].includes(q.issuerType))
      add("p.issuer_type = ?", q.issuerType);
    if (q.status && ST[q.status]) add("v.status = ?", q.status);
    if (q.routeId) add("p.route_id = ?", q.routeId);
    if (q.authorityId) add("p.authority_id = ?", q.authorityId);
    if (q.organizationId) add("p.organization_id = ?", q.organizationId);
    if (q.jurisdictionId) add("p.jurisdiction_id = ?", q.jurisdictionId);
    return w.join(" AND ");
  }
  async stats(q, u) {
    const a = [];
    const w = this.filter(q, u, a, "p.issue_date");
    const from = `FROM permits p JOIN permit_status_v v ON v.id = p.id WHERE ${w}`;
    const hasF = (cond) =>
      `EXISTS (SELECT 1 FROM findings f JOIN inspections i ON i.id = f.inspection_id WHERE i.permit_id = p.id ${cond})`;
    const c = await this.db.one(
      `SELECT count(*)::int AS total,
      count(*) FILTER (WHERE p.issuer_type = 'KHU')::int AS khu, count(*) FILTER (WHERE p.issuer_type = 'KHAC')::int AS khac,
      count(*) FILTER (WHERE v.status = 'DANG_THI_CONG')::int AS dang_thi_cong, count(*) FILTER (WHERE v.status = 'SAP_HET_HAN')::int AS sap_het_han,
      count(*) FILTER (WHERE v.status = 'DA_HET_HAN')::int AS da_het_han, count(*) FILTER (WHERE v.status = 'DA_HOAN_THANH')::int AS da_hoan_thanh,
      count(*) FILTER (WHERE v.status = 'CHUA_DEN')::int AS chua_den, count(*) FILTER (WHERE v.status = 'DA_TAM_DUNG')::int AS da_tam_dung,
      count(*) FILTER (WHERE v.status IN ('DA_THU_HOI','DA_CHAM_DUT'))::int AS da_thu_hoi,
      count(*) FILTER (WHERE p.confirmed_at IS NULL)::int AS cho_xac_nhan,
      count(*) FILTER (WHERE v.status IN ('DANG_THI_CONG','SAP_HET_HAN','DA_HET_HAN')
        AND NOT EXISTS (SELECT 1 FROM inspections i WHERE i.permit_id = p.id AND i.status <> 'CHUA_KIEM_TRA'))::int AS chua_kiem_tra,
      count(*) FILTER (WHERE ${hasF("")})::int AS co_ton_tai,
      count(*) FILTER (WHERE ${hasF(`AND f.status IN ${OPEN_F}`)})::int AS chua_khac_phuc,
      count(*) FILTER (WHERE ${hasF(`AND f.status IN ${OPEN_F} AND f.due_date < ${TODAY}`)})::int AS qua_han_khac_phuc
      ${from}`,
      a,
    );
    const fcount = await this.db.one(
      `SELECT count(*)::int AS tong, count(*) FILTER (WHERE f.status <> 'DA_HOAN_THANH')::int AS chua_xong
      FROM findings f JOIN inspections i ON i.id = f.inspection_id JOIN permits p ON p.id = i.permit_id JOIN permit_status_v v ON v.id = p.id WHERE ${w}`,
      a,
    );
    const grp = async (label, join, order = "n DESC", limit = 50) =>
      await this.db.query(
        `SELECT ${label} AS label, count(*)::int AS n FROM permits p JOIN permit_status_v v ON v.id = p.id ${join} WHERE ${w} GROUP BY 1 ORDER BY ${order} LIMIT ${limit}`,
        a,
      );
    const byOffice = await this.db.query(
      `SELECT f.name AS label, count(*)::int AS tong,
      count(*) FILTER (WHERE v.status = 'DANG_THI_CONG')::int AS dang_thi_cong, count(*) FILTER (WHERE v.status = 'SAP_HET_HAN')::int AS sap_het_han,
      count(*) FILTER (WHERE v.status = 'DA_HET_HAN')::int AS da_het_han,
      count(*) FILTER (WHERE v.status IN ('DANG_THI_CONG','SAP_HET_HAN','DA_HET_HAN') AND NOT EXISTS (SELECT 1 FROM inspections i WHERE i.permit_id = p.id AND i.status <> 'CHUA_KIEM_TRA'))::int AS chua_kiem_tra,
      count(*) FILTER (WHERE ${hasF(`AND f.status IN ${OPEN_F}`)})::int AS chua_khac_phuc
      FROM permits p JOIN permit_status_v v ON v.id = p.id JOIN offices f ON f.id = p.office_id WHERE ${w} GROUP BY f.name ORDER BY f.name`,
      a,
    );
    const inspResults = await this.db.query(
      `SELECT i.status AS label, count(*)::int AS n FROM inspections i JOIN permits p ON p.id = i.permit_id JOIN permit_status_v v ON v.id = p.id WHERE ${w} GROUP BY 1`,
      a,
    );
    const expiring = await this.db.query(
      `SELECT p.id, p.permit_no, o.name AS organization_name, f.name AS office_name, v.effective_end_date, v.days_left, v.status
      FROM permits p JOIN permit_status_v v ON v.id = p.id JOIN organizations o ON o.id = p.organization_id JOIN offices f ON f.id = p.office_id
      WHERE ${w} AND v.status IN ('SAP_HET_HAN','DA_HET_HAN') ORDER BY v.effective_end_date LIMIT 8`,
      a,
    );
    return {
      counts: modUtil.camelRow(c),
      findings: modUtil.camelRow(fcount),
      byOffice: byOffice.map(modUtil.camelRow),
      byStatus: (await grp("v.status", "")).map((x) => ({
        key: x.label,
        label: ST[x.label] ?? x.label,
        n: x.n,
      })),
      byRoute: await grp(
        `r.code || ' – ' || r.name`,
        "JOIN routes r ON r.id = p.route_id",
        "n DESC, 1",
        15,
      ),
      byJurisdiction: await grp(
        `COALESCE(j.name, 'Chưa gán địa bàn')`,
        "LEFT JOIN jurisdictions j ON j.id = p.jurisdiction_id",
        "n DESC, 1",
        15,
      ),
      byAuthority: await grp(
        "a.name",
        "JOIN issuing_authorities a ON a.id = p.authority_id",
        "n DESC, 1",
        15,
      ),
      byOrganization: await grp(
        "o.name",
        "JOIN organizations o ON o.id = p.organization_id",
        "n DESC, 1",
        10,
      ),
      byMonth: await grp(`to_char(p.issue_date, 'YYYY-MM')`, "", "1", 24),
      inspectionResults: inspResults.map((x) => ({
        key: x.label,
        label: IST[x.label] ?? x.label,
        n: x.n,
      })),
      expiring: expiring.map(modUtil.camelRow),
    };
  }

  async dashboard(q, u) {
    const s = await this.stats(q, u);
    return {
      ...s,
      scope: (u.isOfficeScoped ? u.officeIds : null) ? "office" : "all",
      generatedAt: new Date().toISOString(),
    };
  }
  // ---------- Xuất báo cáo ----------
  async tableOf(type, q, u) {
    const a = [];
    if (type === "permits" || type === "expiring") {
      const qq = { ...q };
      if (type === "expiring" && !ST[qq.status]) delete qq.status;
      const w =
        this.filter(qq, u, a, "p.issue_date") +
        (type === "expiring"
          ? ` AND v.status IN ('SAP_HET_HAN','DA_HET_HAN')${q.status ? "" : ""}`
          : "");
      const rows = await this.db.query(
        `SELECT p.code, p.permit_no, p.issuer_type, au.name AS authority, o.name AS org, p.work_name, r.code AS route, p.km_start_m, p.km_end_m,
        f.name AS office, j.name AS jur, p.issue_date, p.start_date, p.end_date, v.effective_end_date, v.days_left, v.status, p.progress_percent, p.confirmed_at
        FROM permits p JOIN permit_status_v v ON v.id = p.id JOIN issuing_authorities au ON au.id = p.authority_id JOIN organizations o ON o.id = p.organization_id
        JOIN routes r ON r.id = p.route_id JOIN offices f ON f.id = p.office_id LEFT JOIN jurisdictions j ON j.id = p.jurisdiction_id
        WHERE ${w} ORDER BY ${type === "expiring" ? "v.effective_end_date" : "p.issue_date DESC, p.code"} LIMIT ${MAX_ROWS}`,
        a,
      );
      return {
        title:
          type === "expiring"
            ? "DANH SÁCH GIẤY PHÉP SẮP HẾT HẠN VÀ ĐÃ HẾT HẠN"
            : "DANH SÁCH GIẤY PHÉP THI CÔNG",
        columns: [
          { header: "STT", key: "stt", width: 8 },
          { header: "Mã nội bộ", key: "code", width: 19, pdfHide: true },
          { header: "Số giấy phép", key: "no", width: 16 },
          { header: "Loại", key: "iss", width: 16 },
          { header: "Cơ quan cấp", key: "au", width: 20 },
          { header: "Đơn vị thi công", key: "org", width: 26 },
          { header: "Công trình, hạng mục", key: "work", width: 30 },
          { header: "Tuyến", key: "route", width: 9 },
          { header: "Lý trình", key: "km", width: 22 },
          { header: "Văn phòng", key: "off", width: 18 },
          { header: "Địa bàn", key: "jur", width: 14, pdfHide: true },
          { header: "Ngày cấp", key: "issue", width: 14 },
          { header: "Hết hạn (hiệu lực)", key: "end", width: 14 },
          { header: "Còn/quá (ngày)", key: "dl", width: 10 },
          { header: "Trạng thái", key: "st", width: 16 },
        ],
        rows: rows.map((r, i) => ({
          stt: i + 1,
          code: r.code,
          no: r.permit_no,
          iss: ISS[r.issuer_type],
          au: r.authority,
          org: r.org,
          work: r.work_name,
          route: r.route,
          km: `${modUtil.fmtKm(r.km_start_m)} – ${modUtil.fmtKm(r.km_end_m)}`,
          off: r.office,
          jur: r.jur ?? "",
          issue: d8(r.issue_date),
          end: d8(r.effective_end_date),
          dl: r.days_left,
          st: ST[r.status],
        })),
      };
    }
    if (type === "inspections") {
      const w = this.filter(q, u, a, "i.inspect_date");
      const rows = await this.db.query(
        `SELECT i.code, i.inspect_date, p.permit_no, o.name AS org, f.name AS office, i.location, i.inspectors, i.result, i.compliance, i.status,
        (SELECT count(*) FROM findings x WHERE x.inspection_id = i.id)::int AS fn, (SELECT count(*) FROM findings x WHERE x.inspection_id = i.id AND x.status <> 'DA_HOAN_THANH')::int AS fo
        FROM inspections i JOIN permits p ON p.id = i.permit_id JOIN permit_status_v v ON v.id = p.id JOIN organizations o ON o.id = p.organization_id JOIN offices f ON f.id = i.office_id
        WHERE ${w} ORDER BY i.inspect_date DESC, i.code LIMIT ${MAX_ROWS}`,
        a,
      );
      return {
        title: "DANH SÁCH KIỂM TRA HIỆN TRƯỜNG",
        columns: [
          { header: "STT", key: "stt", width: 8 },
          { header: "Mã đợt", key: "code", width: 16 },
          { header: "Ngày", key: "date", width: 14 },
          { header: "Số giấy phép", key: "no", width: 16 },
          { header: "Đơn vị thi công", key: "org", width: 26 },
          { header: "Văn phòng", key: "off", width: 18 },
          { header: "Địa điểm", key: "loc", width: 20 },
          { header: "Người kiểm tra", key: "who", width: 20 },
          { header: "Kết quả kiểm tra", key: "res", width: 30 },
          { header: "Tồn tại (chưa xong/tổng)", key: "fn", width: 12 },
          { header: "Trạng thái", key: "st", width: 20 },
        ],
        rows: rows.map((r, i) => ({
          stt: i + 1,
          code: r.code,
          date: d8(r.inspect_date),
          no: r.permit_no,
          org: r.org,
          off: r.office,
          loc: r.location ?? "",
          who: r.inspectors,
          res: r.result ?? "",
          fn: `${r.fo}/${r.fn}`,
          st: IST[r.status],
        })),
      };
    }
    if (type === "findings") {
      const w = this.filter(q, u, a, "i.inspect_date");
      const rows = await this.db.query(
        `SELECT i.code, p.permit_no, f.name AS office, x.description, x.requirement, x.due_date, x.status,
        (x.due_date < ${TODAY} AND x.status <> 'DA_HOAN_THANH') AS overdue
        FROM findings x JOIN inspections i ON i.id = x.inspection_id JOIN permits p ON p.id = i.permit_id JOIN permit_status_v v ON v.id = p.id JOIN offices f ON f.id = i.office_id
        WHERE ${w} AND ${q.scope === "all" ? "TRUE" : `x.status <> 'DA_HOAN_THANH'`} ORDER BY x.due_date NULLS LAST, i.code LIMIT ${MAX_ROWS}`,
        a,
      );
      return {
        title: "DANH SÁCH TỒN TẠI, VI PHẠM CẦN THEO DÕI KHẮC PHỤC",
        columns: [
          { header: "STT", key: "stt", width: 8 },
          { header: "Đợt kiểm tra", key: "code", width: 16 },
          { header: "Số giấy phép", key: "no", width: 16 },
          { header: "Văn phòng", key: "off", width: 18 },
          { header: "Tồn tại", key: "d", width: 38 },
          { header: "Yêu cầu khắc phục", key: "r", width: 30 },
          { header: "Thời hạn", key: "due", width: 14 },
          { header: "Quá hạn", key: "ov", width: 8 },
          { header: "Trạng thái", key: "st", width: 22 },
        ],
        rows: rows.map((r, i) => ({
          stt: i + 1,
          code: r.code,
          no: r.permit_no,
          off: r.office,
          d: r.description,
          r: r.requirement ?? "",
          due: d8(r.due_date),
          ov: r.overdue ? "Có" : "",
          st: FST[r.status],
        })),
      };
    }
    throw new modCommon.BadRequestException("Loại báo cáo không hợp lệ");
  }
  async summaryTables(q, u) {
    const s = await this.stats(q, u);
    const c = s.counts;
    const col = (h, k, w = 12) => ({ header: h, key: k, width: w });
    const two = (arr, head) => ({
      title: head,
      columns: [col("Nội dung", "l", 44), col("Số lượng", "n", 12)],
      rows: arr.map((x) => ({ l: x.label, n: x.n })),
    });
    return [
      {
        title: "I. CHỈ SỐ TỔNG QUAN",
        columns: [col("Chỉ tiêu", "l", 52), col("Số lượng", "n", 12)],
        rows: [
          ["Tổng số giấy phép đang quản lý", c.total],
          ["Do Khu QLĐB III cấp", c.khu],
          ["Do cơ quan khác cấp", c.khac],
          ["Đang thi công", c.dangThiCong],
          ["Sắp hết hạn", c.sapHetHan],
          ["Đã hết hạn", c.daHetHan],
          ["Đã hoàn thành", c.daHoanThanh],
          ["Chưa đến thời gian thi công", c.chuaDen],
          ["Đã tạm dừng", c.daTamDung],
          ["Đã thu hồi, chấm dứt", c.daThuHoi],
          ["Giấy phép đang thi công chưa được kiểm tra", c.chuaKiemTra],
          ["Giấy phép phát hiện tồn tại, vi phạm", c.coTonTai],
          ["Giấy phép còn tồn tại chưa khắc phục", c.chuaKhacPhuc],
          ["Giấy phép có tồn tại quá hạn khắc phục", c.quaHanKhacPhuc],
        ].map(([l, n]) => ({ l, n })),
      },
      {
        title: "II. THEO VĂN PHÒNG QUẢN LÝ ĐƯỜNG BỘ",
        columns: [
          col("Văn phòng", "l", 32),
          col("Tổng", "tong", 9),
          col("Đang thi công", "a", 11),
          col("Sắp hết hạn", "b", 11),
          col("Đã hết hạn", "c", 11),
          col("Chưa kiểm tra", "d", 11),
          col("Tồn tại chưa khắc phục", "e", 14),
        ],
        rows: s.byOffice.map((o) => ({
          l: o.label,
          tong: o.tong,
          a: o.dangThiCong,
          b: o.sapHetHan,
          c: o.daHetHan,
          d: o.chuaKiemTra,
          e: o.chuaKhacPhuc,
        })),
      },
      two(s.byStatus, "III. THEO TRẠNG THÁI GIẤY PHÉP"),
      two(s.byRoute, "IV. THEO TUYẾN ĐƯỜNG"),
      two(s.byJurisdiction, "V. THEO ĐỊA BÀN"),
      two(s.byAuthority, "VI. THEO CƠ QUAN CẤP PHÉP"),
      two(s.byOrganization, "VII. THEO ĐƠN VỊ THI CÔNG (10 đơn vị nhiều nhất)"),
      two(s.byMonth, "VIII. THEO THỜI GIAN CẤP PHÉP (tháng)"),
      two(s.inspectionResults, "IX. KẾT QUẢ KIỂM TRA HIỆN TRƯỜNG"),
    ];
  }
  async subtitle(q, u) {
    const parts = [];
    if (q.from || q.to)
      parts.push(
        `Thời gian: ${q.from ? d8(q.from) : "…"} – ${q.to ? d8(q.to) : "…"}`,
      );
    const scope = u.isOfficeScoped ? u.officeIds : null;
    if (q.officeId)
      parts.push(
        `Văn phòng: ${(await this.db.orm.offices.findUnique({ where: { id: q.officeId }, select: { name: true } }))?.name ?? ""}`,
      );
    else if (scope) parts.push("Phạm vi: Văn phòng được phân công");
    if (q.issuerType && ISS[q.issuerType])
      parts.push(`Loại: ${ISS[q.issuerType]}`);
    if (q.status && ST[q.status]) parts.push(`Trạng thái: ${ST[q.status]}`);
    parts.push(
      `Ngày lập: ${new Date(Date.now() + 7 * 3600e3).toISOString().slice(8, 10)}/${new Date(Date.now() + 7 * 3600e3).toISOString().slice(5, 7)}/${new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 4)}`,
    );
    return parts.join(" · ");
  }

  async export(q, u, res) {
    const type = q.type ?? "permits",
      format = q.format ?? "xlsx";
    if (!["xlsx", "pdf"].includes(format))
      throw new modCommon.BadRequestException("Định dạng không hợp lệ");
    const tables =
      type === "summary"
        ? await this.summaryTables(q, u)
        : [await this.tableOf(type, q, u)];
    const title =
      type === "summary"
        ? "BÁO CÁO TỔNG HỢP TÌNH HÌNH GIẤY PHÉP THI CÔNG"
        : tables[0].title;
    const sub = await this.subtitle(q, u);
    await this.audit.log(
      "report",
      null,
      "EXPORT",
      null,
      {
        type,
        format,
        filters: q,
        rows: tables.reduce((n, t) => n + t.rows.length, 0),
      },
      u,
    );
    const fname = `bao-cao-${type}-${new Date().toISOString().slice(0, 10)}.${format}`;
    res.set({
      "Content-Disposition": `attachment; filename="${fname}"`,
      "Cache-Control": "no-store",
    });
    if (format === "xlsx") {
      res.set(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      return new modCommon.StreamableFile(
        await this.toXlsx(title, sub, tables),
      );
    }
    res.set("Content-Type", "application/pdf");
    return new modCommon.StreamableFile(
      await this.toPdf(title, sub, tables, type !== "summary"),
    );
  }
  async toXlsx(title, sub, tables) {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Báo cáo", {
      views: [{ state: "frozen", ySplit: tables.length === 1 ? 4 : 3 }],
    });
    const maxCols = Math.max(...tables.map((t) => t.columns.length));
    ws.addRow(["KHU QUẢN LÝ ĐƯỜNG BỘ III"]).font = { bold: true };
    const t = ws.addRow([title]);
    t.font = { bold: true, size: 14 };
    ws.mergeCells(t.number, 1, t.number, maxCols);
    const s = ws.addRow([sub]);
    ws.mergeCells(s.number, 1, s.number, maxCols);
    const widths = [];
    for (const tb of tables) {
      if (tables.length > 1) {
        ws.addRow([]);
        ws.addRow([tb.title]).font = { bold: true };
      }
      const h = ws.addRow(tb.columns.map((c) => c.header));
      h.font = { bold: true };
      h.eachCell((c) => {
        c.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFDDE5EA" },
        };
        c.border = { bottom: { style: "thin" } };
        c.alignment = { wrapText: true, vertical: "middle" };
      });
      if (tables.length === 1)
        ws.autoFilter = {
          from: { row: h.number, column: 1 },
          to: { row: h.number, column: tb.columns.length },
        };
      for (const r of tb.rows) {
        const row = ws.addRow(tb.columns.map((c) => r[c.key]));
        row.alignment = { vertical: "top", wrapText: true };
      }
      tb.columns.forEach(
        (c, i) => (widths[i] = Math.max(widths[i] ?? 8, c.width)),
      );
    }
    widths.forEach((w, i) => (ws.getColumn(i + 1).width = w));
    ws.pageSetup = {
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    };
    return Buffer.from(await wb.xlsx.writeBuffer());
  }
  toPdf(title, sub, tables, landscape) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const PdfPrinter = require("pdfmake");
    const vfs = require("pdfmake/build/vfs_fonts");
    const v = vfs.pdfMake ? vfs.pdfMake.vfs : vfs;
    const printer = new PdfPrinter({
      Roboto: {
        normal: Buffer.from(v["Roboto-Regular.ttf"], "base64"),
        bold: Buffer.from(v["Roboto-Medium.ttf"], "base64"),
        italics: Buffer.from(v["Roboto-Italic.ttf"], "base64"),
        bolditalics: Buffer.from(v["Roboto-MediumItalic.ttf"], "base64"),
      },
    });
    const content = [
      { text: "KHU QUẢN LÝ ĐƯỜNG BỘ III", bold: true, fontSize: 10 },
      {
        text: title,
        bold: true,
        fontSize: 14,
        alignment: "center",
        margin: [0, 6, 0, 2],
      },
      { text: sub, fontSize: 8, alignment: "center", margin: [0, 0, 0, 8] },
    ];
    for (let tb of tables) {
      if (tables.length > 1)
        content.push({
          text: tb.title,
          bold: true,
          fontSize: 10,
          margin: [0, 8, 0, 3],
        });
      tb = { ...tb, columns: tb.columns.filter((c) => !c.pdfHide) }; // cột phụ (có trong Excel) được bỏ khỏi PDF để vừa khổ giấy
      content.push({
        table: {
          headerRows: 1,
          widths: tb.columns.map((c) =>
            landscape
              ? c.width <= 14
                ? Math.max(26, Math.round(c.width * 4.4))
                : "*"
              : c.width > 20
                ? "*"
                : "auto",
          ),
          body: [
            tb.columns.map((c) => ({
              text: c.header,
              bold: true,
              fillColor: "#dde5ea",
              fontSize: 7.5,
            })),
            ...tb.rows.map((r) =>
              tb.columns.map((c) => ({
                text: String(r[c.key] ?? ""),
                fontSize: 7.5,
              })),
            ),
          ],
        },
        layout: {
          hLineWidth: () => 0.4,
          vLineWidth: () => 0.4,
          hLineColor: () => "#9aa7b0",
          vLineColor: () => "#9aa7b0",
          paddingTop: () => 2,
          paddingBottom: () => 2,
        },
      });
      if (!tb.rows.length)
        content.push({
          text: "Không có dữ liệu theo tiêu chí đã chọn.",
          italics: true,
          fontSize: 8,
          margin: [0, 3, 0, 0],
        });
    }
    const doc = printer.createPdfKitDocument({
      pageSize: "A4",
      pageOrientation: landscape ? "landscape" : "portrait",
      pageMargins: [28, 28, 28, 36],
      defaultStyle: { font: "Roboto" },
      content,
      footer: (p, n) => ({
        text: `Trang ${p}/${n}`,
        alignment: "right",
        fontSize: 7,
        margin: [0, 8, 28, 0],
      }),
    });
    return new Promise((resolve, reject) => {
      const ch = [];
      doc.on("data", (c) => ch.push(c));
      doc.on("end", () => resolve(Buffer.concat(ch)));
      doc.on("error", reject);
      doc.end();
    });
  }
}
