import env from "@next/env";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { databaseUrl, postgresOptions } from "../src/lib/postgres-config.mjs";

env.loadEnvConfig(process.cwd(), true);
const url = databaseUrl(process.env.DATABASE_URL);
if (
  process.env.VERCEL ||
  !url.hostname.endsWith(".pooler.supabase.com") ||
  !url.username.startsWith("gp_web.")
)
  throw Error("Chỉ chạy trên máy quản trị với kết nối gp_web Supabase.");
const apply = process.argv.includes("--apply");
const db = new PrismaClient({
  adapter: new PrismaPg({
    ...postgresOptions(url.href),
    max: 1,
    connectionTimeoutMillis: 10000,
  }),
});
const offices = [1, 2, 3, 4].map((i) => ({
  code: "VP-III-" + i,
  name: "Văn phòng QLĐB III." + i,
}));
const accounts = [
  ["qltcgt", "Phòng QL,TCGT", "PHONG_QL_TCGT"],
  ["qlbt", "Phòng QLBT", "PHONG_QLBT"],
  ...offices.map((o, i) => ["vp" + (i + 1), o.name, "VAN_PHONG", o.code]),
];
const file = join("data", "tai-khoan-supabase.txt");
const created = [];
async function audit(tx, entity, id, after) {
  await tx.audit_logs.create({
    data: {
      entity,
      entity_id: id,
      action: "CREATE",
      after,
      username: "provision-units",
    },
    select: { id: true },
  });
}
try {
  const result = await db.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(245784)`;
      const units = new Map();
      let added = 0;
      for (const { code, name } of offices) {
        let office = await tx.offices.findFirst({
          where: {
            OR: [
              { code: { equals: code, mode: "insensitive" } },
              { name: { equals: name, mode: "insensitive" } },
            ],
          },
        });
        if (
          office &&
          (office.is_sample ||
            !office.is_active ||
            office.code !== code ||
            office.name !== name)
        )
          throw Error("Conflict " + code);
        if (!office) {
          added++;
          if (apply) {
            office = await tx.offices.create({
              data: { code, name, is_sample: false },
            });
            await audit(tx, "office", office.id, { code, name });
          }
        }
        units.set(code, office?.id);
      }
      const missing = [];
      for (const [username, full_name, role_code, code] of accounts) {
        const office_id = units.get(code);
        const old = await tx.users.findFirst({
          where: { username: { equals: username, mode: "insensitive" } },
          select: {
            role_code: true,
            is_sample: true,
            is_active: true,
            user_offices: { select: { office_id: true } },
          },
        });
        if (old) {
          if (
            old.role_code !== role_code ||
            old.is_sample ||
            !old.is_active ||
            old.user_offices.length !== (code ? 1 : 0) ||
            (code && old.user_offices[0].office_id !== office_id)
          )
            throw Error("Conflict " + username);
          continue;
        }
        missing.push(username);
        if (!apply) continue;
        const password = "Gp!" + randomBytes(24).toString("hex") + "7";
        const user = await tx.users.create({
          data: {
            username,
            full_name,
            role_code,
            is_sample: false,
            must_change_password: true,
            password_hash: await bcrypt.hash(password, 12),
          },
          select: { id: true },
        });
        if (code)
          await tx.user_offices.create({
            data: { user_id: user.id, office_id },
          });
        await audit(tx, "user", user.id, {
          username,
          role_code,
          offices: code ? [code] : [],
        });
        created.push([username, full_name, password].join(" | "));
      }
      if (created.length) {
        mkdirSync("data", { recursive: true });
        const target = existsSync(file)
          ? join("data", "tai-khoan-supabase-" + Date.now() + ".txt")
          : file;
        writeFileSync(
          target,
          [
            "Bắt buộc đổi mật khẩu ở lần đăng nhập đầu tiên.",
            "Tài khoản | Đơn vị | Mật khẩu tạm",
            ...created,
            "",
          ].join("\n"),
          { flag: "wx", mode: 0o600 },
        );
        console.log("Credential file:", target);
      }
      return { apply, offices: added, accounts: missing };
    },
    { timeout: 60000, maxWait: 15000 },
  );
  console.log(result);
} catch (error) {
  console.error(
    "Provision failed",
    error.code || "unknown",
    error.message.startsWith("Conflict ") ? error.message : "",
    error.meta?.driverAdapterError?.cause?.originalCode || "",
  );
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
