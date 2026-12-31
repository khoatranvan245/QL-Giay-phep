import { migrate } from "./migrate.mjs";
import { dbName, owner, secret, configure } from "./local.mjs";

if (import.meta.main) {
  if (process.env.VERCEL) throw Error("Chỉ dùng cho database mẫu local");
  const password = secret("web-password");
  if (!/^[0-9a-f]{64}$/.test(password))
    throw Error("Invalid local role password");
  const admin = await owner("postgres");
  try {
    if (
      !(
        await admin.query("SELECT 1 FROM pg_database WHERE datname=$1", [
          dbName,
        ])
      ).rowCount
    )
      await admin.query("CREATE DATABASE giayphep_phase2");
    if (
      !(await admin.query("SELECT 1 FROM pg_roles WHERE rolname='gp_web'"))
        .rowCount
    )
      await admin.query("CREATE ROLE gp_web LOGIN PASSWORD '" + password + "'");
  } finally {
    await admin.end();
  }
  const db = await owner();
  try {
    await migrate(db);
    configure(password);
  } finally {
    await db.end();
  }
}
