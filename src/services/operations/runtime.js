import { transaction } from "@/lib/db";
import { audit } from "@/lib/audit";
import { ApiError } from "@/lib/http";
import { AlertsService } from "./alerts.service.js";
import { NotificationsService } from "./notifications.service.js";
import { FilesService } from "./files.service.js";
import { unlink } from "node:fs/promises";
import { join } from "node:path";

// All steps of a request use the same PostgreSQL client, including audit and status updates.
export async function runOperation(work, lock = false) {
  const files = new FilesService();
  let pending;
  const save = files.save.bind(files);
  files.save = async (...args) => {
    const f = await save(...args);
    pending = join(files.root, f.storageKey);
    return f;
  };
  try {
    return await transaction(async (c) => {
      if (lock) await c.query("SELECT pg_advisory_xact_lock(245785)");
      const mixed = await c.query(
        `SELECT 1 FROM users WHERE NOT is_sample UNION ALL SELECT 1 FROM permits WHERE NOT is_sample UNION ALL SELECT 1 FROM inspections WHERE NOT is_sample UNION ALL SELECT 1 FROM offices WHERE NOT is_sample UNION ALL SELECT 1 FROM routes WHERE NOT is_sample UNION ALL SELECT 1 FROM organizations WHERE NOT is_sample UNION ALL SELECT 1 FROM issuing_authorities WHERE NOT is_sample UNION ALL SELECT 1 FROM jurisdictions WHERE NOT is_sample LIMIT 1`,
      );
      if (mixed.rowCount)
        throw new ApiError(
          409,
          "Chỉ sử dụng chức năng này trên cơ sở dữ liệu mẫu.",
        );
      const db = {
        query: async (...args) => (await c.query(...args)).rows,
        one: async (...args) => (await c.query(...args)).rows[0],
        tx: (fn) => fn(c),
      };
      const logger = {
        log: (entity, id, action, before, after, user) =>
          audit(c, user, entity, id, action, before, after),
      };
      const alerts = new AlertsService({ db });
      const notif = new NotificationsService({ db, alerts });
      return work({
        db,
        audit: logger,
        auditSvc: logger,
        alerts,
        files,
        notif,
      });
    });
  } catch (e) {
    if (pending) await unlink(pending).catch(() => {});
    throw e;
  }
}
export function refreshLocal() {
  return runOperation(async ({ alerts, notif }) => {
    await alerts.refresh();
    if (notif.enabled && process.env.GP_DIGEST_ENABLED === "true")
      await notif.tick();
  }, true);
}
