import { sampleData } from "@/lib/data-mode";
import * as modCommon from "./bridge.js";
import * as modUtil from "./util.js";
// Chuyển từ nghiệp vụ Windows 0.2.0 cho Next.js.

import ExcelJS from "exceljs";

const XLSX =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const S = {
  routes: {
    sheet: "Tuyến đường",
    cols: ["Mã tuyến", "Tên tuyến", "Loại đường (QL/CAO_TOC/KHAC)"],
  },
  authorities: {
    sheet: "Cơ quan cấp phép",
    cols: ["Mã cơ quan", "Tên cơ quan"],
  },
  jurisdictions: {
    sheet: "Địa bàn",
    cols: ["Mã địa bàn", "Tên địa bàn", "Mã Văn phòng phụ trách"],
  },
  organizations: {
    sheet: "Đơn vị thi công",
    cols: ["Tên đơn vị", "Mã số thuế", "Địa chỉ"],
  },
};
/** Nhập hàng loạt danh mục ban đầu (tuyến, cơ quan cấp, địa bàn, đơn vị thi công) từ Excel; nhập tất cả hoặc không nhập gì. */
export class CatalogImportController {
  constructor({ db, audit }) {
    Object.assign(this, { db, audit });
  }

  async template(res) {
    const wb = new ExcelJS.Workbook();
    for (const v of Object.values(S)) {
      const ws = wb.addWorksheet(v.sheet, {
        views: [{ state: "frozen", ySplit: 1 }],
      });
      ws.addRow(v.cols).font = { bold: true };
      v.cols.forEach((_, i) => (ws.getColumn(i + 1).width = 30));
    }
    const h = wb.addWorksheet("Hướng dẫn");
    [
      "Điền từng danh mục vào đúng sheet, giữ nguyên dòng tiêu đề (dòng 1).",
      "Mã là duy nhất trong từng danh mục; mã/tên đã có trong hệ thống bị báo trùng và không được nhập.",
      "Địa bàn: cột Mã Văn phòng phụ trách phải là mã Văn phòng đã có (có thể để trống).",
      "Nhập tất cả hoặc không nhập dòng nào.",
    ].forEach((t) => h.addRow([t]));
    h.getColumn(1).width = 120;
    res.set({
      "Content-Type": XLSX,
      "Content-Disposition": 'attachment; filename="mau-nhap-danh-muc.xlsx"',
    });
    return new modCommon.StreamableFile(
      Buffer.from(await wb.xlsx.writeBuffer()),
    );
  }
  async parse(body) {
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
    if (!Object.values(S).some((v) => wb.getWorksheet(v.sheet)))
      throw new modCommon.BadRequestException(
        "Thiếu trang danh mục. Hãy tải mẫu Excel.",
      );
    const offices = new Map(
      (
        await this.db.query(
          `SELECT lower(code) c, id FROM offices WHERE is_active`,
        )
      ).map((r) => [r.c, r.id]),
    );
    const have = {
      routes: new Set(
        (await this.db.query(`SELECT lower(code) c FROM routes`)).map(
          (r) => r.c,
        ),
      ),
      authorities: new Set(
        (
          await this.db.query(`SELECT lower(code) c FROM issuing_authorities`)
        ).map((r) => r.c),
      ),
      jurisdictions: new Set(
        (await this.db.query(`SELECT lower(code) c FROM jurisdictions`)).map(
          (r) => r.c,
        ),
      ),
      organizations: new Set(
        (
          await this.db.query(`SELECT lower(btrim(name)) c FROM organizations`)
        ).map((r) => r.c),
      ),
    };
    const out = {};
    for (const [key, v] of Object.entries(S)) {
      const ws = wb.getWorksheet(v.sheet);
      const res = { rows: [], errors: [] };
      out[key] = res;
      if (!ws) continue;
      if (ws.rowCount > 2001)
        throw new modCommon.BadRequestException(
          "Tối đa 2.000 dòng cho mỗi danh mục.",
        );
      const head = v.cols.map((_, i) =>
        String(ws.getRow(1).getCell(i + 1).text ?? "").trim(),
      );
      if (head.join("|") !== v.cols.join("|")) {
        res.errors.push({ row: 1, error: "Sai tiêu đề cột so với biểu mẫu" });
        continue;
      }
      const seen = new Set();
      ws.eachRow({ includeEmpty: false }, (row, n) => {
        if (n === 1) return;
        const t = (i) =>
          String(row.getCell(i).text ?? "")
            .trim()
            .replace(/\s+/g, " ");
        if (v.cols.every((_, i) => !t(i + 1))) return;
        const key2 = t(1).toLowerCase();
        const e = (m) => res.errors.push({ row: n, error: m });
        if (!t(1)) {
          e("Thiếu mã/tên");
          return;
        }
        if (key !== "organizations" && !t(2)) e("Thiếu tên");
        if (v.cols.some((_, i) => t(i + 1).length > 300)) e("Quá dài");
        if (key !== "organizations" && !/^[A-Za-z0-9._\- ]{1,40}$/.test(t(1)))
          e("Mã chỉ gồm chữ, số, . _ - (tối đa 40 ký tự)");
        if (seen.has(key2)) e("Trùng với dòng khác trong tệp");
        seen.add(key2);
        if (have[key].has(key2)) e("Đã có trong hệ thống");
        let cls = "QL",
          off = null;
        if (key === "routes") {
          cls = (t(3) || "QL").toUpperCase();
          if (!["QL", "CAO_TOC", "KHAC"].includes(cls))
            e("Loại đường phải là QL, CAO_TOC hoặc KHAC");
        }
        if (key === "jurisdictions" && t(3)) {
          off = offices.get(t(3).toLowerCase()) ?? null;
          if (!off) e("Mã Văn phòng chưa có trong danh mục");
        }
        res.rows.push({ row: n, a: t(1), b: t(2), c: t(3), cls, off });
      });
    }
    return out;
  }

  async preview(req) {
    const r = await this.parse(req.body);
    return Object.fromEntries(
      Object.entries(r).map(([k, v]) => [
        k,
        { total: v.rows.length, errors: v.errors },
      ]),
    );
  }

  async commit(req, u) {
    const r = await this.parse(req.body);
    const n = Object.values(r).reduce((a, v) => a + v.errors.length, 0);
    if (n) {
      const f = Object.entries(r).find(([, v]) => v.errors.length);
      throw new modCommon.BadRequestException(
        `Có ${n} lỗi (${S[f[0]].sheet}, dòng ${f[1].errors[0].row}: ${f[1].errors[0].error}). Chưa nhập gì; hãy xem trước và sửa tệp`,
      );
    }
    try {
      const counts = await this.db.tx(async (c) => {
        const cnt = {};
        await c.orm.routes.createMany({
          data: r.routes.rows.map((x) => ({
            is_sample: sampleData,
            code: x.a,
            name: x.b,
            road_class: x.cls,
          })),
        });
        await c.orm.issuing_authorities.createMany({
          data: r.authorities.rows.map((x) => ({
            is_sample: sampleData,
            code: x.a,
            name: x.b,
          })),
        });
        await c.orm.jurisdictions.createMany({
          data: r.jurisdictions.rows.map((x) => ({
            is_sample: sampleData,
            code: x.a,
            name: x.b,
            office_id: x.off,
          })),
        });
        await c.orm.organizations.createMany({
          data: r.organizations.rows.map((x) => ({
            is_sample: sampleData,
            name: x.a,
            tax_code: x.b || null,
            address: x.c || null,
          })),
        });
        for (const [k, v] of Object.entries(r)) cnt[k] = v.rows.length;
        await this.audit.log("catalog", null, "IMPORT", null, cnt, u, c);
        return cnt;
      });
      return { imported: counts };
    } catch (e) {
      modUtil.mapPgError(e);
    }
  }
}
