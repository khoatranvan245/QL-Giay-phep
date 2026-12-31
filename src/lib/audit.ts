import type { Database } from "./db";
import { Prisma } from "@prisma/client";
function snapshot(v: unknown) {
  return v == null
    ? Prisma.DbNull
    : JSON.parse(
        JSON.stringify(v, (_, x) => (typeof x === "bigint" ? String(x) : x)),
      );
}
export async function audit(
  c: Database,
  actor: { id: string; username: string },
  entity: string,
  id: string | null,
  action: string,
  before: unknown = null,
  after: unknown = null,
) {
  await c.orm.audit_logs.create({
    data: {
      entity,
      entity_id: id,
      action,
      before: snapshot(before),
      after: snapshot(after),
      user_id: actor.id,
      username: actor.username,
    },
    select: { id: true },
  });
}
export async function revokeAll(c: Database, id: string) {
  await c.orm.user_sessions.updateMany({
    where: { user_id: id, revoked_at: null },
    data: { revoked_at: new Date() },
  });
}
