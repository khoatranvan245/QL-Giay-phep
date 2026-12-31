import type { PoolClient } from "pg";
export async function audit(
  c: PoolClient,
  actor: { id: string; username: string },
  entity: string,
  id: string,
  action: string,
  before: unknown = null,
  after: unknown = null,
) {
  await c.query(
    `INSERT INTO audit_logs(entity,entity_id,action,before,after,user_id,username)
    VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [entity, id, action, before, after, actor.id, actor.username],
  );
}
export async function revokeAll(c: PoolClient, id: string) {
  await c.query(
    "UPDATE user_sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL",
    [id],
  );
}
