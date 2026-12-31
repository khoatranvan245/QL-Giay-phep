import { postgresOptions, poolLimit } from "./postgres-config.mjs";
import { Pool, types, type PoolClient } from "pg";

types.setTypeParser(1082, (value) => value);
const state = globalThis as typeof globalThis & { gpPool?: Pool };

export function db() {
  return (state.gpPool ??= new Pool({
    ...postgresOptions(process.env.DATABASE_URL),
    max: poolLimit(),
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 10000,
    statement_timeout: 10000,
  }).on("error", () => console.error("PostgreSQL connection lost")));
}

export async function transaction<T>(fn: (c: PoolClient) => Promise<T>) {
  const c = await db().connect();
  try {
    await c.query("BEGIN");
    const result = await fn(c);
    await c.query("COMMIT");
    return result;
  } catch (error) {
    await c.query("ROLLBACK");
    throw error;
  } finally {
    c.release();
  }
}
