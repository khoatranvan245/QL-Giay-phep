import { sampleData } from "@/lib/data-mode";
import { transaction } from "@/lib/db";
import { audit } from "@/lib/audit";
import { ApiError } from "@/lib/http";
import { AlertsService } from "./alerts.service.js";
import { NotificationsService } from "./notifications.service.js";
import { FilesService } from "./files.service.js";

// All steps of a request use the same PostgreSQL client, including audit and status updates.
export async function runOperation(work, lock = false) {
  const files = new FilesService();
  let pending;
  const save = files.save.bind(files);
  files.save = async (...args) => {
    const f = await save(...args);
    pending = [f.storageKey, args[2]];
    return f;
  };
  try {
    return await transaction(async (c) => {
      if (lock) await c.query("SELECT pg_advisory_xact_lock(245785)");
      const mixed = await c.query(
        `SELECT 1 FROM users WHERE is_sample <> $1 UNION ALL SELECT 1 FROM permits WHERE is_sample <> $1 UNION ALL SELECT 1 FROM inspections WHERE is_sample <> $1 UNION ALL SELECT 1 FROM offices WHERE is_sample <> $1 UNION ALL SELECT 1 FROM routes WHERE is_sample <> $1 UNION ALL SELECT 1 FROM organizations WHERE is_sample <> $1 UNION ALL SELECT 1 FROM issuing_authorities WHERE is_sample <> $1 UNION ALL SELECT 1 FROM jurisdictions WHERE is_sample <> $1 LIMIT 1`,
        [sampleData],
      );
      if (mixed.rowCount)
        throw new ApiError(
          409,
          "Phát hiện dữ liệu khác môi trường. Kiểm tra cấu hình database.",
        );
      const db = {
        orm: c.orm,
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
    if (pending)
      await files
        .remove(...pending)
        .catch(() => console.error("Storage cleanup failed", pending[0]));
    throw e;
  }
}
export function refreshAlerts() {
  return runOperation(async ({ alerts, notif }) => {
    await alerts.refresh();
    if (notif.enabled && process.env.GP_DIGEST_ENABLED === "true")
      await notif.tick();
  }, true);
}
