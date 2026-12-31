import { sampleData } from "@/lib/data-mode";
import * as modCommon from "./bridge.js";
import * as modAlertsService from "./alerts.service.js";
import * as modUtil from "./util.js";
// Chuyển từ nghiệp vụ Windows 0.2.0 cho Next.js.

const OPEN = ["CAN_KHAC_PHUC", "DANG_KHAC_PHUC", "CHUA_KHAC_PHUC"];
const txt = (v, max, name, required = false) => {
  const s = v == null ? "" : String(v).trim();
  if (required && !s)
    throw new modCommon.BadRequestException(`${name} không được để trống`);
  if (s.length > max)
    throw new modCommon.BadRequestException(
      `${name} quá dài (tối đa ${max} ký tự)`,
    );
  return s || null;
};
const date = (v, name, required = true) => {
  if (v == null || v === "") {
    if (required)
      throw new modCommon.BadRequestException(`${name} không được để trống`);
    return null;
  }
  if (typeof v !== "string" || !modUtil.validDate(v))
    throw new modCommon.BadRequestException(
      `${name} không hợp lệ (YYYY-MM-DD)`,
    );
  return v;
};
const km = (v, name) => {
  if (v == null || v === "") return null;
  if (!Number.isInteger(v) || v < 0)
    throw new modCommon.BadRequestException(`${name} không hợp lệ`);
  return v;
};
const INSP = `
  SELECT i.id, i.code, i.permit_id, i.office_id, f.name AS office_name, i.inspect_date, i.location, i.route_id, i.km_from_m, i.km_to_m, i.inspectors,
    i.content, i.result, i.actual_status, i.compliance, i.status, i.version, i.is_sample, i.created_at, i.updated_at,
    p.code AS permit_code, p.permit_no, p.work_name, o.name AS organization_name, p.issuer_type,
    (SELECT count(*) FROM findings x WHERE x.inspection_id = i.id)::int AS findings_count,
    (SELECT count(*) FROM findings x WHERE x.inspection_id = i.id AND x.status IN ('CAN_KHAC_PHUC','DANG_KHAC_PHUC','CHUA_KHAC_PHUC','DA_KHAC_PHUC'))::int AS open_findings
  FROM inspections i JOIN permits p ON p.id = i.permit_id JOIN offices f ON f.id = i.office_id JOIN organizations o ON o.id = p.organization_id`;
export class InspectionsController {
  constructor({ db, audit, files }) {
    Object.assign(this, { db, audit, files });
  }
  async recalc(inspectionId, c = this.db) {
    await c.query(`${modAlertsService.FINDING_STATUS_SQL} AND i.id = $1`, [
      inspectionId,
    ]);
  }
  async loadFinding(id) {
    const f = await this.db.one(
      `SELECT f.*, i.office_id, i.id AS insp_id FROM findings f JOIN inspections i ON i.id = f.inspection_id WHERE f.id = $1`,
      [id],
    );
    if (!f) throw new modCommon.NotFoundException("Không tìm thấy tồn tại");
    return f;
  }

  async list(q) {
    const { p, s, offset } = modUtil.pageParams(q.page, q.pageSize);
    const w = [];
    const a = [];
    const add = (cond, v) => {
      a.push(v);
      w.push(cond.replace("?", `$${a.length}`));
    };
    if (q.permitId) add("i.permit_id = ?", q.permitId);
    if (q.officeId) add("i.office_id = ?", q.officeId);
    if (q.status) add("i.status = ?", q.status);
    if (q.from && modUtil.DATE_RE.test(q.from))
      add("i.inspect_date >= ?", q.from);
    if (q.to && modUtil.DATE_RE.test(q.to)) add("i.inspect_date <= ?", q.to);
    if (q.q) {
      a.push(`%${q.q}%`);
      w.push(
        `(i.code ILIKE $${a.length} OR p.permit_no ILIKE $${a.length} OR p.work_name ILIKE $${a.length} OR o.name ILIKE $${a.length})`,
      );
    }
    const where = w.length ? "WHERE " + w.join(" AND ") : "";
    const total = Number(
      (await this.db.one(`SELECT count(*) FROM (${INSP} ${where}) t`, a)).count,
    );
    const rows = await this.db.query(
      `${INSP} ${where} ORDER BY i.inspect_date DESC, i.code DESC LIMIT ${s} OFFSET ${offset}`,
      a,
    );
    return { items: rows.map(modUtil.camelRow), total, page: p, pageSize: s };
  }
  /** Danh sách tồn tại cần theo dõi khắc phục, kèm cờ quá hạn. */

  async findings(q) {
    const { p, s, offset } = modUtil.pageParams(q.page, q.pageSize);
    const w = [];
    const a = [];
    if (q.scope !== "all") w.push(`f.status <> 'DA_HOAN_THANH'`);
    if (q.status) {
      a.push(q.status);
      w.push(`f.status = $${a.length}`);
    }
    if (q.officeId) {
      a.push(q.officeId);
      w.push(`i.office_id = $${a.length}`);
    }
    if (q.overdue === "true")
      w.push(
        `f.due_date < (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND f.status <> 'DA_HOAN_THANH'`,
      );
    const where = w.length ? "WHERE " + w.join(" AND ") : "";
    const base = `FROM findings f JOIN inspections i ON i.id = f.inspection_id JOIN permits p ON p.id = i.permit_id JOIN offices o ON o.id = i.office_id ${where}`;
    const total = Number(
      (await this.db.one(`SELECT count(*) ${base}`, a)).count,
    );
    const rows = await this.db.query(
      `SELECT f.id, f.description, f.requirement, f.due_date, f.status, i.id AS inspection_id, i.code AS inspection_code, p.id AS permit_id, p.permit_no,
         p.work_name, o.id AS office_id, o.name AS office_name,
         (f.due_date < (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND f.status <> 'DA_HOAN_THANH') AS overdue
       ${base} ORDER BY f.due_date NULLS LAST, f.created_at LIMIT ${s} OFFSET ${offset}`,
      a,
    );
    return { items: rows.map(modUtil.camelRow), total, page: p, pageSize: s };
  }

  async get(id) {
    const i = await this.db.one(`${INSP} WHERE i.id = $1`, [id]);
    if (!i)
      throw new modCommon.NotFoundException("Không tìm thấy đợt kiểm tra");
    const findings = await this.db.query(
      `SELECT f.*, (f.due_date < (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND f.status <> 'DA_HOAN_THANH') AS overdue
      FROM findings f WHERE f.inspection_id = $1 ORDER BY f.created_at`,
      [id],
    );
    const rem = await this.db.query(
      `SELECT r.*, u.full_name AS reported_by_name, v.full_name AS verified_by_name FROM finding_remediations r
      LEFT JOIN users u ON u.id = r.reported_by LEFT JOIN users v ON v.id = r.verified_by
      WHERE r.finding_id = ANY($1::uuid[]) ORDER BY r.reported_at`,
      [findings.map((f) => f.id)],
    );
    const files = await this.db.query(
      `SELECT x.id, x.finding_id, x.kind, x.file_name, x.mime, x.size_bytes, x.uploaded_at, u.full_name AS uploaded_by_name
      FROM inspection_files x LEFT JOIN users u ON u.id = x.uploaded_by WHERE x.inspection_id = $1 ORDER BY x.uploaded_at`,
      [id],
    );
    return {
      ...modUtil.camelRow(i),
      findings: findings.map((f) => ({
        ...modUtil.camelRow(f),
        remediations: rem
          .filter((r) => r.finding_id === f.id)
          .map(modUtil.camelRow),
      })),
      files: files.map(modUtil.camelRow),
    };
  }

  async create(b, u) {
    const permit = await this.db
      .one(
        `SELECT id, office_id, route_id FROM permits WHERE id = $1 AND voided_at IS NULL FOR SHARE`,
        [b?.permitId],
      )
      .catch(() => undefined);
    if (!permit)
      throw new modCommon.BadRequestException("Chọn giấy phép được kiểm tra");
    modUtil.assertOffice(u, permit.office_id);
    const status = b.status ?? "DA_KIEM_TRA";
    if (!["CHUA_KIEM_TRA", "DA_KIEM_TRA"].includes(status))
      throw new modCommon.BadRequestException(
        "Trạng thái ban đầu chỉ là Chưa kiểm tra hoặc Đã kiểm tra",
      );
    const d = {
      inspect_date: date(b.inspectDate, "Ngày kiểm tra"),
      location: txt(b.location, 500, "Địa điểm"),
      km_from_m: km(b.kmFromM, "Km từ"),
      km_to_m: km(b.kmToM, "Km đến"),
      inspectors: txt(b.inspectors, 500, "Người kiểm tra", true),
      content: txt(b.content, 4000, "Nội dung kiểm tra"),
      result: txt(b.result, 4000, "Kết quả kiểm tra"),
      actual_status: txt(b.actualStatus, 1000, "Tình trạng thi công thực tế"),
      compliance: txt(b.compliance, 2000, "Chấp hành điều kiện giấy phép"),
    };
    if (d.km_from_m != null && d.km_to_m != null && d.km_from_m > d.km_to_m)
      throw new modCommon.BadRequestException(
        "Km từ phải nhỏ hơn hoặc bằng Km đến",
      );
    const initial = Array.isArray(b.findings) ? b.findings : [];
    try {
      const id = await this.db.tx(async (c) => {
        const code = (
          await c.query(
            `SELECT 'KT-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY') || '-' || lpad(nextval('inspection_code_seq')::text, 6, '0') AS code`,
          )
        ).rows[0].code;
        const r = await c.query(
          `INSERT INTO inspections (is_sample,code, permit_id, office_id, inspect_date, location, route_id, km_from_m, km_to_m, inspectors, content, result, actual_status, compliance, status, created_by, updated_by)
           VALUES (${sampleData},$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$15) RETURNING id`,
          [
            code,
            permit.id,
            permit.office_id,
            d.inspect_date,
            d.location,
            permit.route_id,
            d.km_from_m,
            d.km_to_m,
            d.inspectors,
            d.content,
            d.result,
            d.actual_status,
            d.compliance,
            status,
            u.id,
          ],
        );
        const iid = r.rows[0].id;
        for (const f of initial) {
          await c.query(
            `INSERT INTO findings (inspection_id, description, requirement, due_date) VALUES ($1,$2,$3,$4)`,
            [
              iid,
              txt(f.description, 2000, "Mô tả tồn tại", true),
              txt(f.requirement, 2000, "Yêu cầu khắc phục"),
              date(f.dueDate, "Thời hạn khắc phục", false),
            ],
          );
        }
        if (initial.length)
          await c.query(
            `${modAlertsService.FINDING_STATUS_SQL} AND i.id = $1`,
            [iid],
          );
        await this.audit.log(
          "inspection",
          iid,
          "CREATE",
          null,
          { code, permitId: permit.id, ...d, findings: initial.length },
          u,
          c,
        );
        return iid;
      });
      return this.get(id);
    } catch (e) {
      modUtil.mapPgError(e);
    }
  }

  async update(id, b, u) {
    const cur = await this.db.one(
      `SELECT * FROM inspections WHERE id = $1 FOR UPDATE`,
      [id],
    );
    if (!cur)
      throw new modCommon.NotFoundException("Không tìm thấy đợt kiểm tra");
    modUtil.assertOffice(u, cur.office_id);
    const ver =
      b.version === undefined || b.version === null ? null : Number(b.version);
    if (!Number.isInteger(ver))
      throw new modCommon.BadRequestException("Phiên bản dữ liệu không hợp lệ");
    if (ver !== null && ver !== cur.version)
      throw new modCommon.ConflictException(
        "Dữ liệu đã được người khác cập nhật. Hãy tải lại trang để xem bản mới nhất rồi thao tác lại",
      );
    const has = (k) => b[k] !== undefined;
    const d = {
      inspect_date: has("inspectDate")
        ? date(b.inspectDate, "Ngày kiểm tra")
        : cur.inspect_date,
      location: has("location")
        ? txt(b.location, 500, "Địa điểm")
        : cur.location,
      inspectors: has("inspectors")
        ? txt(b.inspectors, 500, "Người kiểm tra", true)
        : cur.inspectors,
      content: has("content")
        ? txt(b.content, 4000, "Nội dung kiểm tra")
        : cur.content,
      result: has("result")
        ? txt(b.result, 4000, "Kết quả kiểm tra")
        : cur.result,
      actual_status: has("actualStatus")
        ? txt(b.actualStatus, 1000, "Tình trạng thi công thực tế")
        : cur.actual_status,
      compliance: has("compliance")
        ? txt(b.compliance, 2000, "Chấp hành điều kiện giấy phép")
        : cur.compliance,
    };
    let status = cur.status;
    if (has("status")) {
      if (b.status !== "DA_KIEM_TRA" || cur.status !== "CHUA_KIEM_TRA")
        throw new modCommon.BadRequestException(
          "Chỉ chuyển được từ Chưa kiểm tra sang Đã kiểm tra; các trạng thái còn lại do hệ thống tính theo tồn tại",
        );
      status = "DA_KIEM_TRA";
    }
    await this.db.tx(async (c) => {
      await c.query(
        `UPDATE inspections SET inspect_date=$2, location=$3, inspectors=$4, content=$5, result=$6, actual_status=$7, compliance=$8, status=$9, updated_by=$10, updated_at=now(), version = version + 1 WHERE id=$1`,
        [
          id,
          d.inspect_date,
          d.location,
          d.inspectors,
          d.content,
          d.result,
          d.actual_status,
          d.compliance,
          status,
          u.id,
        ],
      );
      const before = {},
        after = {};
      for (const k of Object.keys(d))
        if (String(cur[k] ?? "") !== String(d[k] ?? "")) {
          before[k] = cur[k];
          after[k] = d[k];
        }
      if (status !== cur.status) {
        before.status = cur.status;
        after.status = status;
      }
      if (Object.keys(after).length)
        await this.audit.log("inspection", id, "UPDATE", before, after, u, c);
    });
    return this.get(id);
  }
  // ---------- Tồn tại và khắc phục ----------

  async addFinding(id, b, u) {
    const i = await this.db.one(
      `SELECT office_id FROM inspections WHERE id = $1`,
      [id],
    );
    if (!i)
      throw new modCommon.NotFoundException("Không tìm thấy đợt kiểm tra");
    modUtil.assertOffice(u, i.office_id);
    const d = {
      description: txt(b?.description, 2000, "Mô tả tồn tại", true),
      requirement: txt(b?.requirement, 2000, "Yêu cầu khắc phục"),
      due: date(b?.dueDate, "Thời hạn khắc phục", false),
    };
    await this.db.tx(async (c) => {
      const r = await c.query(
        `INSERT INTO findings (inspection_id, description, requirement, due_date) VALUES ($1,$2,$3,$4) RETURNING id`,
        [id, d.description, d.requirement, d.due],
      );
      await c.query(
        `UPDATE inspections SET status = 'CO_TON_TAI', version=version+1, updated_at = now() WHERE id = $1 AND status IN ('CHUA_KIEM_TRA','DA_KIEM_TRA')`,
        [id],
      );
      await c.query(`${modAlertsService.FINDING_STATUS_SQL} AND i.id = $1`, [
        id,
      ]);
      await this.audit.log(
        "inspection",
        id,
        "FINDING_ADD",
        null,
        { findingId: r.rows[0].id, ...d },
        u,
        c,
      );
    });
    return this.get(id);
  }

  async updateFinding(id, b, u) {
    const f = await this.loadFinding(id);
    modUtil.assertOffice(u, f.office_id);
    if (f.status === "DA_HOAN_THANH")
      throw new modCommon.BadRequestException(
        "Tồn tại đã hoàn thành xử lý, không sửa",
      );
    const d = {
      description:
        b.description !== undefined
          ? txt(b.description, 2000, "Mô tả tồn tại", true)
          : f.description,
      requirement:
        b.requirement !== undefined
          ? txt(b.requirement, 2000, "Yêu cầu khắc phục")
          : f.requirement,
      due_date:
        b.dueDate !== undefined
          ? date(b.dueDate, "Thời hạn khắc phục", false)
          : f.due_date,
    };
    let status = f.status;
    if (b.status !== undefined) {
      if (b.status !== "DANG_KHAC_PHUC" || !OPEN.includes(f.status))
        throw new modCommon.BadRequestException(
          "Chỉ chuyển sang Đang khắc phục; báo kết quả khắc phục dùng chức năng riêng",
        );
      status = "DANG_KHAC_PHUC";
    }
    await this.db.tx(async (c) => {
      await c.query(
        `UPDATE findings SET description=$2, requirement=$3, due_date=$4, status=$5, updated_at=now() WHERE id=$1`,
        [id, d.description, d.requirement, d.due_date, status],
      );
      await c.query(`${modAlertsService.FINDING_STATUS_SQL} AND i.id = $1`, [
        f.insp_id,
      ]);
      await this.audit.log(
        "finding",
        id,
        "UPDATE",
        {
          description: f.description,
          requirement: f.requirement,
          dueDate: f.due_date,
          status: f.status,
        },
        { ...d, status },
        u,
        c,
      );
    });
    return this.get(f.insp_id);
  }

  async remediate(id, b, u) {
    const f = await this.loadFinding(id);
    modUtil.assertOffice(u, f.office_id);
    if (f.status === "DA_HOAN_THANH")
      throw new modCommon.BadRequestException("Tồn tại đã hoàn thành xử lý");
    if (f.status === "DA_KHAC_PHUC")
      throw new modCommon.BadRequestException(
        "Đã báo kết quả khắc phục, đang chờ Phòng xác nhận",
      );
    const result = txt(b?.result, 3000, "Kết quả khắc phục", true);
    await this.db.tx(async (c) => {
      const cl = await c.query(
        `UPDATE findings SET status = 'DA_KHAC_PHUC', updated_at = now() WHERE id = $1 AND status IN ('CAN_KHAC_PHUC','DANG_KHAC_PHUC','CHUA_KHAC_PHUC')`,
        [id],
      );
      if (!cl.rowCount)
        throw new modCommon.ConflictException(
          "Tồn tại này vừa được cập nhật bởi người khác, hãy tải lại trang",
        );
      await c.query(
        `INSERT INTO finding_remediations (finding_id, result, reported_by) VALUES ($1,$2,$3)`,
        [id, result, u.id],
      );
      await c.query(`${modAlertsService.FINDING_STATUS_SQL} AND i.id = $1`, [
        f.insp_id,
      ]);
      await this.audit.log(
        "finding",
        id,
        "REMEDIATION",
        { status: f.status },
        { status: "DA_KHAC_PHUC", result },
        u,
        c,
      );
    });
    return this.get(f.insp_id);
  }

  async verify(id, b, u) {
    const f = await this.loadFinding(id);
    if (f.status !== "DA_KHAC_PHUC")
      throw new modCommon.BadRequestException(
        "Chỉ xác nhận tồn tại đã được báo khắc phục",
      );
    modUtil.assertOffice(u, f.office_id);
    if (typeof b.accept !== "boolean")
      throw new modCommon.BadRequestException(
        "Chọn xác nhận hoặc yêu cầu khắc phục lại.",
      );
    const accept = b.accept;
    await this.db.tx(async (c) => {
      const vf = await c.query(
        `UPDATE findings SET status = $2, updated_at = now() WHERE id = $1 AND status = 'DA_KHAC_PHUC'`,
        [id, accept ? "DA_HOAN_THANH" : "DANG_KHAC_PHUC"],
      );
      if (!vf.rowCount)
        throw new modCommon.ConflictException(
          "Tồn tại này vừa được xử lý bởi người khác, hãy tải lại trang",
        );
      if (accept)
        await c.query(
          `UPDATE finding_remediations SET verified_by = $2, verified_at = now() WHERE id=(SELECT id FROM finding_remediations WHERE finding_id=$1 ORDER BY reported_at DESC,id DESC LIMIT 1) AND verified_at IS NULL`,
          [id, u.id],
        );
      await c.query(`${modAlertsService.FINDING_STATUS_SQL} AND i.id = $1`, [
        f.insp_id,
      ]);
      await this.audit.log(
        "finding",
        id,
        accept ? "VERIFY" : "REJECT_REMEDIATION",
        { status: f.status },
        { status: accept ? "DA_HOAN_THANH" : "DANG_KHAC_PHUC" },
        u,
        c,
      );
    });
    return this.get(f.insp_id);
  }
  // ---------- Ảnh, biên bản ----------

  async upload(id, req, kind = "ANH", findingId, name, u) {
    if (!["ANH", "BIEN_BAN"].includes(kind))
      throw new modCommon.BadRequestException("Loại tệp không hợp lệ");
    const i = await this.db.one(
      `SELECT office_id FROM inspections WHERE id = $1`,
      [id],
    );
    if (!i)
      throw new modCommon.NotFoundException("Không tìm thấy đợt kiểm tra");
    modUtil.assertOffice(u, i.office_id);
    if (
      findingId &&
      !(await this.db.one(
        `SELECT 1 FROM findings WHERE id = $1 AND inspection_id = $2`,
        [findingId, id],
      ))
    )
      throw new modCommon.BadRequestException(
        "Tồn tại không thuộc đợt kiểm tra này",
      );
    const f = await this.files.save(req.body, name, "inspections");
    if (kind === "ANH" && f.mime === "application/pdf")
      throw new modCommon.BadRequestException(
        "Ảnh hiện trường phải là JPG, PNG hoặc WEBP",
      );
    const r = await this.db.one(
      `INSERT INTO inspection_files (inspection_id, finding_id, kind, file_name, storage_key, mime, size_bytes, sha256, uploaded_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [
        id,
        findingId || null,
        kind,
        f.fileName,
        f.storageKey,
        f.mime,
        f.sizeBytes,
        f.sha256,
        u.id,
      ],
    );
    await this.audit.log(
      "inspection",
      id,
      "FILE_UPLOAD",
      null,
      { fileId: r.id, kind, fileName: f.fileName, sha256: f.sha256 },
      u,
    );
    return { id: r.id };
  }

  async download(id, fileId, res) {
    const f = await this.db.one(
      `SELECT * FROM inspection_files WHERE id = $1 AND inspection_id = $2`,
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
      await this.files.open(f.storage_key, "inspections"),
    );
  }
}
