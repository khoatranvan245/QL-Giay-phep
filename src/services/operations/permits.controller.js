import { sampleData } from "@/lib/data-mode";
import * as modCommon from "./bridge.js";
import * as modUtil from "./util.js";
// Chuyển từ nghiệp vụ Windows 0.2.0 cho Next.js.

import ExcelJS from "exceljs";

const XLSX =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const COLS = [
  "Số giấy phép",
  "Ngày cấp",
  "Mã cơ quan cấp",
  "Loại (KHU/KHAC)",
  "Đơn vị thi công",
  "Công trình, hạng mục",
  "Nội dung thi công",
  "Mã tuyến",
  "Km bắt đầu",
  "Km kết thúc",
  "Mã Văn phòng",
  "Ngày bắt đầu",
  "Ngày kết thúc",
  "Điều kiện",
];
async function insertPermit(c, d, u, audit, source = "manual") {
  const confirmed = u.permissions.includes("permit.confirm");
  const code = (
    await c.query(
      `SELECT 'GP-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY') || '-' || lpad(nextval('permit_code_seq')::text, 6, '0') AS code`,
    )
  ).rows[0].code;
  const r = await c.query(
    `INSERT INTO permits (is_sample,code, permit_no, issue_date, authority_id, issuer_type, organization_id, work_name, content, route_id, km_start_m, km_end_m,
       jurisdiction_id, office_id, start_date, end_date, conditions, confirmed_at, confirmed_by, created_by, updated_by)
     VALUES (${sampleData},$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16, ${confirmed ? "now()" : "NULL"}, $17, $18, $18) RETURNING id, code`,
    [
      code,
      d.permitNo,
      d.issueDate,
      d.authorityId,
      d.issuerType,
      d.organizationId,
      d.workName,
      d.content,
      d.routeId,
      d.kmStartM,
      d.kmEndM,
      d.jurisdictionId,
      d.officeId,
      d.startDate,
      d.endDate,
      d.conditions,
      confirmed ? u.id : null,
      u.id,
    ],
  );
  await audit.log(
    "permit",
    r.rows[0].id,
    "CREATE",
    null,
    { ...d, code, source, confirmed },
    u,
    c,
  );
  return r.rows[0];
}
export class PermitsController {
  constructor({ db, audit, files, alerts }) {
    Object.assign(this, { db, audit, files, alerts });
  }
  // ---------- Thống kê, mẫu Excel ----------

  async counts() {
    const rows = await this.db.query(
      `SELECT v.status, p.issuer_type, count(*)::int AS n FROM permits p JOIN permit_status_v v ON v.id = p.id WHERE p.voided_at IS NULL GROUP BY 1, 2`,
    );
    return rows.map(modUtil.camelRow);
  }
  /** Biểu mẫu Excel nhập giấy phép: có danh sách chọn (loại, cơ quan cấp, tuyến, Văn phòng) lấy từ danh mục hiện hành. */

  async template(res) {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Giấy phép", {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    const dm = wb.addWorksheet("Danh mục");
    const hd = ws.addRow(COLS);
    hd.font = { bold: true };
    hd.alignment = { wrapText: true, vertical: "middle" };
    hd.eachCell((c) => {
      c.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFDDE5EA" },
      };
    });
    [18, 13, 16, 12, 30, 34, 34, 14, 14, 14, 16, 13, 13, 34].forEach(
      (w, i) => (ws.getColumn(i + 1).width = w),
    );
    const cats = {
      au: await this.db.query(
        `SELECT code, name FROM issuing_authorities WHERE is_active ORDER BY code`,
      ),
      rt: await this.db.query(
        `SELECT code, name FROM routes WHERE is_active ORDER BY code`,
      ),
      of: await this.db.query(
        `SELECT code, name FROM offices WHERE is_active ORDER BY code`,
      ),
    };
    dm.addRow([
      "Mã cơ quan cấp",
      "Tên cơ quan cấp",
      "",
      "Mã tuyến",
      "Tên tuyến",
      "",
      "Mã Văn phòng",
      "Tên Văn phòng",
    ]).font = { bold: true };
    const n = Math.max(cats.au.length, cats.rt.length, cats.of.length);
    for (let i = 0; i < n; i++)
      dm.addRow([
        cats.au[i]?.code,
        cats.au[i]?.name,
        "",
        cats.rt[i]?.code,
        cats.rt[i]?.name,
        "",
        cats.of[i]?.code,
        cats.of[i]?.name,
      ]);
    [18, 34, 3, 14, 30, 3, 16, 30].forEach(
      (w, i) => (dm.getColumn(i + 1).width = w),
    );
    const list = (col, len) => ({
      type: "list",
      allowBlank: false,
      formulae: [`'Danh mục'!$${col}$2:$${col}$${Math.max(2, len + 1)}`],
      showErrorMessage: true,
      errorTitle: "Giá trị không có trong danh mục",
      error: 'Chọn mã có trong sheet "Danh mục"',
    });
    for (let r = 2; r <= 2001; r++) {
      ws.getCell(r, 4).dataValidation = {
        type: "list",
        allowBlank: false,
        formulae: ['"KHU,KHAC"'],
        showErrorMessage: true,
        error: "Chỉ nhập KHU hoặc KHAC",
      };
      if (cats.au.length)
        ws.getCell(r, 3).dataValidation = list("A", cats.au.length);
      if (cats.rt.length)
        ws.getCell(r, 8).dataValidation = list("D", cats.rt.length);
      if (cats.of.length)
        ws.getCell(r, 11).dataValidation = list("G", cats.of.length);
    }
    for (const c of [2, 12, 13]) ws.getColumn(c).numFmt = "dd/mm/yyyy";
    ws.getColumn(1).numFmt = "@";
    const help = wb.addWorksheet("Hướng dẫn");
    [
      "MỖI DÒNG LÀ MỘT GIẤY PHÉP. Giữ nguyên tên cột ở dòng 1; không chèn thêm cột, không để dòng ví dụ.",
      "Ngày: dd/mm/yyyy. Km: dạng Km123+500 hoặc 123+500.",
      "Loại: KHU (do Khu QLĐB III cấp) hoặc KHAC (do cơ quan khác cấp). Bắt buộc ghi rõ, hệ thống không tự suy diễn.",
      'Mã cơ quan cấp, Mã tuyến, Mã Văn phòng: chọn từ danh sách (lấy từ sheet "Danh mục"). Mã chưa có thì nhờ quản trị/Phòng thêm vào danh mục trước.',
      "Đơn vị thi công chưa có trong hệ thống sẽ được tạo mới theo tên; hệ thống liệt kê đơn vị mới ở bước xem trước để bạn soát lỗi chính tả.",
      "LỖI (chặn nhập): thiếu thông tin bắt buộc, sai định dạng, mã không có trong danh mục, trùng số giấy phép trong cùng cơ quan cấp (trong tệp hoặc đã có trong hệ thống), ngày/Km đảo ngược.",
      "CẢNH BÁO (không chặn): nghi trùng (cùng đơn vị, tuyến, lý trình và thời gian giao nhau nhưng khác số), thiếu nội dung/điều kiện, giấy phép đã quá hạn, ngày bắt đầu trước ngày cấp.",
      'Nhập tất cả hoặc không nhập dòng nào: có dòng lỗi thì chưa ghi gì. Dùng "Tải báo cáo kiểm tra" để lấy tệp Excel đánh dấu từng dòng.',
      "Tối đa 2.000 dòng mỗi lần. Giấy phép do Phòng nhập được xác nhận ngay; do Văn phòng nhập sẽ chờ Phòng xác nhận.",
    ].forEach((t) => help.addRow([t]));
    help.getColumn(1).width = 140;
    help.getRow(1).font = { bold: true };
    res.set({
      "Content-Type": XLSX,
      "Content-Disposition": 'attachment; filename="mau-nhap-giay-phep.xlsx"',
    });
    return new modCommon.StreamableFile(
      Buffer.from(await wb.xlsx.writeBuffer()),
    );
  }
  // ---------- Nhập Excel ----------
  async parseSheet(body, u) {
    if (!Buffer.isBuffer(body) || !body.length)
      throw new modCommon.BadRequestException("Chưa chọn tệp Excel (.xlsx)");
    const wb = new ExcelJS.Workbook();
    try {
      await wb.xlsx.load(body);
    } catch {
      throw new modCommon.BadRequestException(
        "Không đọc được tệp. Hãy dùng tệp .xlsx theo biểu mẫu",
      );
    }
    const ws = wb.worksheets[0];
    if (!ws) throw new modCommon.BadRequestException("Tệp không có bảng tính");
    const head = COLS.map((_, i) =>
      String(ws.getRow(1).getCell(i + 1).text ?? "").trim(),
    );
    if (head.join("|") !== COLS.join("|"))
      throw new modCommon.BadRequestException(
        "Sai biểu mẫu: dòng 1 phải đúng tên các cột của mẫu nhập Excel",
      );
    if (ws.rowCount > 2001)
      throw new modCommon.BadRequestException("Tối đa 2000 dòng mỗi lần nhập");
    const cat = async (sql) =>
      new Map(
        (await this.db.query(sql)).map((r) => [
          String(r.code).toLowerCase(),
          r.id,
        ]),
      );
    const auth = await cat(
      `SELECT id, code FROM issuing_authorities WHERE is_active`,
    );
    const routes = await cat(`SELECT id, code FROM routes WHERE is_active`);
    const offices = await cat(`SELECT id, code FROM offices WHERE is_active`);
    const norm = (v) => v.replace(/\s+/g, " ").trim();
    const orgs = new Map(
      (
        await this.db.query(
          `SELECT id, lower(btrim(regexp_replace(name, '\\s+', ' ', 'g'))) AS n,is_active FROM organizations`,
        )
      ).map((r) => [r.n, r.is_active ? r.id : false]),
    );
    const asDate = (cell) => {
      const v = cell.value;
      if (v instanceof Date)
        return isNaN(v.getTime()) ? null : v.toISOString().slice(0, 10);
      const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(
        String(cell.text ?? "").trim(),
      );
      if (!m) return null;
      const iso = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
      return modUtil.validDate(iso) ? iso : null;
    };
    const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const rows = [];
    ws.eachRow({ includeEmpty: false }, (row, n) => {
      if (n === 1) return;
      const t = (i) => String(row.getCell(i).text ?? "").trim();
      if (COLS.every((_, i) => !t(i + 1))) return;
      const err = [],
        warn = [];
      const issuerType = t(4).toUpperCase();
      if (!["KHU", "KHAC"].includes(issuerType))
        err.push("Loại phải là KHU hoặc KHAC");
      const authorityId = auth.get(t(3).toLowerCase());
      if (!authorityId) err.push("Mã cơ quan cấp chưa có trong danh mục");
      const routeId = routes.get(t(8).toLowerCase());
      if (!routeId) err.push("Mã tuyến chưa có trong danh mục");
      const officeId = offices.get(t(11).toLowerCase());
      if (!officeId) err.push("Mã Văn phòng chưa có trong danh mục");
      else if (u.isOfficeScoped && !u.officeIds.includes(officeId))
        err.push("Văn phòng không thuộc phạm vi được phân công");
      const issueDate = asDate(row.getCell(2));
      if (!issueDate) err.push("Ngày cấp không hợp lệ (dd/mm/yyyy)");
      const startDate = asDate(row.getCell(12));
      if (!startDate) err.push("Ngày bắt đầu không hợp lệ (dd/mm/yyyy)");
      const endDate = asDate(row.getCell(13));
      if (!endDate) err.push("Ngày kết thúc không hợp lệ (dd/mm/yyyy)");
      if (startDate && endDate && startDate > endDate)
        err.push("Ngày bắt đầu sau ngày kết thúc");
      const kmStartM =
        modUtil.parseKm(row.getCell(9).value ?? t(9)) ?? modUtil.parseKm(t(9));
      if (kmStartM == null) err.push("Km bắt đầu không hợp lệ (Km123+500)");
      const kmEndM =
        modUtil.parseKm(row.getCell(10).value ?? t(10)) ??
        modUtil.parseKm(t(10));
      if (kmEndM == null) err.push("Km kết thúc không hợp lệ (Km123+500)");
      if (kmStartM != null && kmEndM != null && kmStartM > kmEndM)
        err.push("Km bắt đầu lớn hơn Km kết thúc");
      if (!t(1)) err.push("Thiếu số giấy phép");
      if (!t(5)) err.push("Thiếu đơn vị thi công");
      if (!t(6)) err.push("Thiếu tên công trình");
      if (t(1).length > 100) err.push("Số giấy phép quá dài");
      if (!t(7)) warn.push("Thiếu nội dung thi công");
      if (!t(14)) warn.push("Thiếu điều kiện, yêu cầu trong giấy phép");
      if (issueDate && startDate && startDate < issueDate)
        warn.push("Ngày bắt đầu thi công trước ngày cấp");
      if (endDate && endDate < today)
        warn.push(
          "Giấy phép đã quá hạn tại thời điểm nhập (sẽ hiện trong danh sách Đã hết hạn)",
        );
      const orgName = norm(t(5));
      if (orgs.get(orgName.toLowerCase()) === false)
        err.push("Đơn vị thi công đã ngừng hoạt động");
      if (
        orgName.length > 300 ||
        t(6).length > 500 ||
        t(7).length > 4000 ||
        t(14).length > 8000
      )
        err.push("Nội dung vượt giới hạn của hồ sơ");
      if ([kmStartM, kmEndM].some((m) => m != null && (m < 0 || m > 5000000)))
        err.push("Lý trình ngoài khoảng 0 đến 5.000.000 mét");
      rows.push({
        row: n,
        raw: COLS.map((_, i) => t(i + 1)),
        permitNo: t(1),
        issueDate,
        authorityId,
        issuerType,
        orgName,
        organizationId: orgs.get(orgName.toLowerCase()) ?? null,
        workName: t(6),
        content: t(7) || null,
        routeId,
        kmStartM,
        kmEndM,
        officeId,
        startDate,
        endDate,
        conditions: t(14) || null,
        errors: err,
        warnings: warn,
      });
    });
    // trùng số giấy phép trong tệp
    const seen = new Map();
    for (const r of rows) {
      if (!r.permitNo || !r.authorityId) continue;
      const k = `${r.permitNo.toLowerCase().trim()}|${r.authorityId}`;
      if (seen.has(k))
        r.errors.push(`Trùng số giấy phép với dòng ${seen.get(k)} trong tệp`);
      else seen.set(k, r.row);
    }
    // trùng với dữ liệu đã có
    const existing = await this.db.query(
      `SELECT permit_no, authority_id, organization_id, route_id, km_start_m, km_end_m, start_date, end_date FROM permits WHERE voided_at IS NULL`,
    );
    const ex = new Set(
      existing.map(
        (e) => `${String(e.permit_no).toLowerCase().trim()}|${e.authority_id}`,
      ),
    );
    const byKey = new Map();
    for (const e of existing) {
      const k = `${e.organization_id}|${e.route_id}`;
      (byKey.get(k) ?? byKey.set(k, []).get(k)).push(e);
    }
    for (const r of rows) {
      if (
        r.authorityId &&
        r.permitNo &&
        ex.has(`${r.permitNo.toLowerCase().trim()}|${r.authorityId}`)
      )
        r.errors.push(
          "Giấy phép đã có trong hệ thống (cùng số, cùng cơ quan cấp)",
        );
      if (
        r.organizationId &&
        r.routeId &&
        r.kmStartM != null &&
        r.kmEndM != null &&
        r.startDate &&
        r.endDate
      ) {
        const hit = (byKey.get(`${r.organizationId}|${r.routeId}`) ?? []).find(
          (e) =>
            String(e.permit_no).toLowerCase().trim() !==
              r.permitNo.toLowerCase().trim() &&
            e.km_start_m <= r.kmEndM &&
            e.km_end_m >= r.kmStartM &&
            e.start_date <= r.endDate &&
            e.end_date >= r.startDate,
        );
        if (hit)
          r.warnings.push(
            `Nghi trùng giấy phép ${hit.permit_no} đã có (cùng đơn vị, tuyến, lý trình và thời gian giao nhau)`,
          );
      }
    }
    for (let i = 0; i < rows.length; i++)
      for (let j = 0; j < i; j++) {
        const a = rows[i],
          b = rows[j];
        if (
          a.routeId &&
          a.routeId === b.routeId &&
          a.orgName.toLowerCase() === b.orgName.toLowerCase() &&
          a.permitNo !== b.permitNo &&
          a.kmStartM != null &&
          b.kmStartM != null &&
          a.startDate &&
          b.startDate &&
          b.kmStartM <= a.kmEndM &&
          b.kmEndM >= a.kmStartM &&
          b.startDate <= a.endDate &&
          b.endDate >= a.startDate
        ) {
          a.warnings.push(
            `Nghi trùng với dòng ${b.row} trong tệp (cùng đơn vị, tuyến, lý trình, thời gian giao nhau)`,
          );
          break;
        }
      }
    return rows;
  }
  summary(rows) {
    const bad = rows.filter((r) => r.errors.length),
      warn = rows.filter((r) => !r.errors.length && r.warnings.length);
    const newOrgs = [
      ...new Set(
        rows
          .filter((r) => !r.errors.length && !r.organizationId)
          .map((r) => r.orgName),
      ),
    ];
    return {
      total: rows.length,
      valid: rows.length - bad.length,
      invalid: bad.length,
      withWarnings: warn.length,
      errors: bad.map((r) => ({
        row: r.row,
        permitNo: r.permitNo,
        errors: r.errors,
      })),
      warnings: rows
        .filter((r) => !r.errors.length && r.warnings.length)
        .map((r) => ({
          row: r.row,
          permitNo: r.permitNo,
          warnings: r.warnings,
        })),
      newOrganizations: newOrgs,
    };
  }

  async preview(req, u) {
    return this.summary(await this.parseSheet(req.body, u));
  }
  /** Tệp Excel kết quả kiểm tra: từng dòng kèm Kết quả (Hợp lệ/Cảnh báo/Lỗi) và chi tiết. */

  async report(req, u, res) {
    const rows = await this.parseSheet(req.body, u);
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Kết quả kiểm tra", {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    const h = ws.addRow(["Dòng", ...COLS, "Kết quả", "Chi tiết"]);
    h.font = { bold: true };
    for (const r of rows) {
      const kq = r.errors.length
        ? "LỖI"
        : r.warnings.length
          ? "CẢNH BÁO"
          : "HỢP LỆ";
      const row = ws.addRow([
        r.row,
        ...r.raw,
        kq,
        [...r.errors, ...r.warnings].join("; "),
      ]);
      const col = r.errors.length
        ? "FFFAD4D0"
        : r.warnings.length
          ? "FFFCEFC7"
          : "FFD9F0E3";
      row.getCell(COLS.length + 2).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: col },
      };
    }
    [
      6,
      ...[18, 13, 16, 12, 30, 34, 34, 14, 14, 14, 16, 13, 13, 34],
      12,
      70,
    ].forEach((w, i) => (ws.getColumn(i + 1).width = w));
    res.set({
      "Content-Type": XLSX,
      "Content-Disposition":
        'attachment; filename="ket-qua-kiem-tra-nhap-excel.xlsx"',
    });
    return new modCommon.StreamableFile(
      Buffer.from(await wb.xlsx.writeBuffer()),
    );
  }

  async commit(req, u) {
    const rows = await this.parseSheet(req.body, u);
    if (!rows.length)
      throw new modCommon.BadRequestException("Tệp không có dòng dữ liệu");
    const bad = rows.filter((r) => r.errors.length);
    if (bad.length)
      throw new modCommon.BadRequestException(
        `Có ${bad.length} dòng lỗi (ví dụ dòng ${bad[0].row}: ${bad[0].errors[0]}). Chưa nhập dòng nào; hãy xem trước và sửa tệp`,
      );
    try {
      const codes = await this.db.tx(async (c) => {
        const out = [];
        const created = new Map();
        for (const r of rows) {
          let orgId = r.organizationId ?? created.get(r.orgName.toLowerCase());
          if (!orgId) {
            orgId = (
              await c.query(
                `INSERT INTO organizations (is_sample,name) VALUES (${sampleData},$1) RETURNING id`,
                [r.orgName],
              )
            ).rows[0].id;
            created.set(r.orgName.toLowerCase(), orgId);
            await this.audit.log(
              "organizations",
              orgId,
              "CREATE",
              null,
              { name: r.orgName, source: "import" },
              u,
              c,
            );
          }
          const p = await insertPermit(
            c,
            { ...r, organizationId: orgId, jurisdictionId: null },
            u,
            this.audit,
            "import",
          );
          out.push(p.code);
        }
        await this.audit.log(
          "permit",
          null,
          "IMPORT",
          null,
          { count: out.length },
          u,
          c,
        );
        return out;
      });
      await this.alerts.refresh();
      return { imported: codes.length };
    } catch (e) {
      modUtil.mapPgError(e);
    }
  }
  // ---------- Tệp ----------

  async upload(id, req, kind = "GIAY_PHEP", name, u) {
    if (!["GIAY_PHEP", "LIEN_QUAN"].includes(kind))
      throw new modCommon.BadRequestException("Loại tệp không hợp lệ");
    const p = await this.db.one(
      `SELECT office_id FROM permits WHERE id = $1 AND voided_at IS NULL FOR SHARE`,
      [id],
    );
    if (!p) throw new modCommon.NotFoundException("Không tìm thấy giấy phép");
    modUtil.assertOffice(u, p.office_id);
    const f = await this.files.save(req.body, name, "permits");
    const r = await this.db.one(
      `INSERT INTO permit_files (permit_id, kind, file_name, storage_key, mime, size_bytes, sha256, uploaded_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [id, kind, f.fileName, f.storageKey, f.mime, f.sizeBytes, f.sha256, u.id],
    );
    await this.audit.log(
      "permit",
      id,
      "FILE_UPLOAD",
      null,
      { fileId: r.id, kind, fileName: f.fileName, sha256: f.sha256 },
      u,
    );
    return { id: r.id, fileName: f.fileName };
  }

  async download(id, fileId, res) {
    const f = await this.db.one(
      `SELECT * FROM permit_files WHERE id = $1 AND permit_id = $2`,
      [fileId, id],
    );
    if (!f) throw new modCommon.NotFoundException("Không tìm thấy tệp");
    res.set({
      "Content-Type": f.mime,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(f.file_name)}`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    });
    return new modCommon.StreamableFile(
      await this.files.open(f.storage_key, "permits"),
    );
  }
}
