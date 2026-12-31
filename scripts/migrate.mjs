import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import pg from "pg";
import nextEnv from "@next/env";
import { postgresOptions } from "../src/lib/postgres-config.mjs";

const files = new URL("../db/migrations/", import.meta.url);

export async function migrateDirect(value) {
  const config = postgresOptions(value, true);
  const client = new pg.Client({ ...config, connectionTimeoutMillis: 10000 });
  try {
    await client.connect();
    await client.query("SET search_path TO public");
    const role = await client.query(
      "SELECT 1 FROM pg_roles WHERE rolname='gp_web' AND rolcanlogin AND NOT rolsuper",
    );
    if (!role.rowCount)
      throw Error(
        "Tạo role gp_web LOGIN không có quyền superuser trước khi chạy migration",
      );
    await migrate(client);
  } finally {
    await client.end();
  }
}

if (import.meta.main) {
  if (!process.env.DATABASE_URL && existsSync(".env.migration.local"))
    process.loadEnvFile(".env.migration.local");
  nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
  try {
    await migrateDirect(process.env.DATABASE_URL);
  } catch (error) {
    console.error(
      "Migration thất bại:",
      error.code || error.message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[URL]"),
    );
    process.exitCode = 1;
  }
}

export async function migrate(db) {
  await db.query("BEGIN");
  try {
    await migrateInTransaction(db);
    await db.query("COMMIT");
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}

export async function migrateInTransaction(db) {
  await db.query("SELECT pg_advisory_xact_lock(245782)");
  await db.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations(name text PRIMARY KEY, sha256 text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())",
  );
  const applied = new Map(
    (await db.query("SELECT name,sha256 FROM schema_migrations")).rows.map(
      (r) => [r.name, r.sha256],
    ),
  );
  const names = readdirSync(files)
    .filter((n) => /^\d{3}_.+\.sql$/.test(n))
    .sort();
  if (names.length < 9 || [...applied.keys()].some((n) => !names.includes(n)))
    throw Error("Missing migration");
  for (const name of names) {
    const sql = readFileSync(new URL(name, files), "utf8");
    const hash = createHash("sha256").update(sql).digest("hex");
    if (applied.has(name)) {
      if (applied.get(name) !== hash)
        throw Error("Migration đã thay đổi " + name);
      continue;
    }
    await db.query(sql);
    await db.query("INSERT INTO schema_migrations(name,sha256) VALUES($1,$2)", [
      name,
      hash,
    ]);
    console.log("Prepared", name);
  }
  await db.query(`GRANT USAGE ON SCHEMA public TO gp_web;
    GRANT SELECT ON users,roles,role_permissions,offices,issuing_authorities,organizations,routes,permit_status_v TO gp_web;
    GRANT SELECT, INSERT ON permits TO gp_web;
    GRANT UPDATE(failed_attempts,locked_until,last_login_at) ON users TO gp_web;
    GRANT SELECT,INSERT,UPDATE(revoked_at) ON user_sessions TO gp_web;
    GRANT SELECT,INSERT ON audit_logs,offices TO gp_web;
    GRANT SELECT ON permissions TO gp_web;
    GRANT INSERT ON users TO gp_web;
    GRANT UPDATE(full_name,email,phone,password_hash,role_code,is_active,must_change_password,token_version,updated_at) ON users TO gp_web;
    GRANT SELECT,INSERT,DELETE ON user_offices TO gp_web;
    GRANT UPDATE(name,is_active) ON offices TO gp_web;
    GRANT UPDATE(permit_no,issue_date,issuer_type,authority_id,organization_id,work_name,content,route_id,km_start_m,km_end_m,jurisdiction_id,office_id,start_date,end_date,conditions,progress_note,progress_percent,progress_updated_at,updated_at,updated_by,version,confirmed_at,confirmed_by,voided_at,voided_by,void_reason) ON permits TO gp_web;
    GRANT SELECT,INSERT ON permit_events,permit_requests TO gp_web;
    GRANT UPDATE(status,handled_by,handled_at,response) ON permit_requests TO gp_web;
    GRANT SELECT ON inspections,findings,permit_files TO gp_web;
    GRANT SELECT,INSERT ON jurisdictions,routes,organizations,issuing_authorities TO gp_web;
    GRANT UPDATE(code,name,is_active,office_id) ON jurisdictions TO gp_web;
    GRANT UPDATE(code,name,is_active,road_class) ON routes TO gp_web;
    GRANT UPDATE(code,name,is_active,tax_code,address) ON organizations TO gp_web;
    GRANT UPDATE(code,name,is_active) ON issuing_authorities TO gp_web;
    GRANT SELECT,INSERT,UPDATE ON inspections,findings,finding_remediations,alerts TO gp_web;
    GRANT SELECT,UPDATE ON alert_settings TO gp_web;
    GRANT SELECT,INSERT ON inspection_files,permit_files,notification_log TO gp_web;
    GRANT SELECT,INSERT,UPDATE ON system_state TO gp_web;
    GRANT USAGE ON SEQUENCE inspection_code_seq,notification_log_id_seq TO gp_web;
    GRANT USAGE ON SEQUENCE permit_code_seq,audit_logs_id_seq TO gp_web;`);

  console.log(
    "SQL ready:",
    names.length,
    "migrations;",
    applied.size,
    "already applied",
  );
}
