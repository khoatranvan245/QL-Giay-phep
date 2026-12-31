import { join } from "node:path";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { dir, owner } from "./local.mjs";

if (import.meta.main) {
  const db = await owner();
  try {
    await seed(db, dir);
  } finally {
    await db.end();
  }
}
export async function seed(db, dir) {
  try {
    if (
      (await db.query("SELECT 1 FROM users WHERE NOT is_sample LIMIT 1"))
        .rowCount
    )
      throw Error("Dừng tạo mẫu vì đã có người dùng thật");
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock(245783)");
    const file = join(dir, "tai-khoan.txt");
    const existing = (
      await db.query(
        "SELECT password_hash FROM users WHERE username='demo.gp' AND is_sample",
      )
    ).rows[0];
    if (!existing) {
      if (!existsSync(file))
        writeFileSync(
          file,
          "Tài khoản: demo.gp\nMật khẩu: Gp7" +
            randomBytes(12).toString("base64url") +
            "\n",
          { flag: "wx", mode: 0o600 },
        );
      const password = readFileSync(file, "utf8").match(/Mật khẩu: (\S+)/)[1];
      await db.query(
        `INSERT INTO users(username,password_hash,full_name,role_code,must_change_password,is_sample)
     VALUES ('demo.gp',$1,'Cán bộ thử nghiệm','PHONG_QL_TCGT',false,true)`,
        [await bcrypt.hash(password, 12)],
      );
    }
    // Chỉ cấp tài khoản một lần. Khởi động lại không được ghi đè mật khẩu hay phân công.
    const units = [
      ["admin", "Quản trị hệ thống", "QUAN_TRI"],
      ["qltcgt", "Phòng QL,TCGT", "PHONG_QL_TCGT"],
      ["qlbt", "Phòng QLBT", "PHONG_QLBT"],
      ...[1, 2, 3, 4].map((i) => [
        "vp" + i,
        "Văn phòng QLĐB III." + i,
        "VAN_PHONG",
        "VP-III-" + i,
      ]),
    ];
    const credentials = join(dir, "tai-khoan-don-vi.txt");
    const marker = "phase3_sample_units";
    if (
      !(await db.query("SELECT 1 FROM system_state WHERE key=$1", [marker]))
        .rowCount
    ) {
      await db.query(`UPDATE offices SET code='VP-III-1',name='Văn phòng QLĐB III.1'
      WHERE code='DEMO' AND is_sample AND NOT EXISTS(SELECT FROM offices WHERE code='VP-III-1');
    INSERT INTO issuing_authorities(code,name,is_sample) VALUES ('DEMO','Khu QLĐB III (mẫu)',true) ON CONFLICT DO NOTHING;
    INSERT INTO organizations(code,name,is_sample) VALUES ('DEMO','Đơn vị thi công mẫu',true) ON CONFLICT DO NOTHING;
    INSERT INTO routes(code,name,is_sample) VALUES ('DEMO','Quốc lộ 1',true) ON CONFLICT DO NOTHING;`);
      if (!existsSync(credentials)) {
        const lines = units.map(
          ([name, label]) =>
            name +
            " | " +
            label +
            " | Gp7" +
            randomBytes(14).toString("base64url"),
        );
        writeFileSync(
          credentials,
          [
            "Tài khoản | Đơn vị | Mật khẩu tạm",
            "Đổi mật khẩu ngay khi đăng nhập lần đầu. Chỉ dùng nội bộ trên máy thử.",
            ...lines,
            "",
          ].join("\n"),
          { flag: "wx", mode: 0o600 },
        );
      }
      const lines = readFileSync(credentials, "utf8").split(/\r?\n/);
      for (const [name, label, role, code] of units) {
        const password = lines
          .find((l) => l.startsWith(name + " | "))
          ?.split(" | ")[2];
        if (!password) throw Error("Thiếu mật khẩu tạm cho " + name);
        const {
          rows: [u],
        } = await db.query(
          `INSERT INTO users(username,full_name,role_code,password_hash,is_sample,must_change_password)
        VALUES($1,$2,$3,$4,true,true) RETURNING id`,
          [name, label, role, await bcrypt.hash(password, 12)],
        );
        if (code) {
          await db.query(
            "INSERT INTO offices(code,name,is_sample) VALUES($1,$2,true) ON CONFLICT DO NOTHING",
            [code, label],
          );
          const assigned = await db.query(
            `INSERT INTO user_offices(user_id,office_id)
            SELECT $1,id FROM offices WHERE code=$2 AND is_sample AND is_active`,
            [u.id, code],
          );
          if (!assigned.rowCount)
            throw Error("Không thể gán Văn phòng " + code);
        }
      }
      await db.query("INSERT INTO system_state(key,value) VALUES($1,'ready')", [
        marker,
      ]);
    }
    await db.query("COMMIT");
    console.log("Danh sách mật khẩu tạm ban đầu:", credentials);
    console.log("Tài khoản thử nghiệm lưu tại", file);
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  }
}
