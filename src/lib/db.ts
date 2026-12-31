import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

// PostgreSQL DATE is a calendar day, while timestamptz retains its time.
const dayColumns = new Set([
  "issue_date",
  "start_date",
  "end_date",
  "new_end_date",
  "effective_end_date",
  "due_date",
  "inspect_date",
  "doc_date",
]);
export function apiRow<T extends Record<string, unknown>>(row: T) {
  return Object.fromEntries(
    Object.entries(row).map(([k, v]) => [
      k,
      typeof v === "bigint"
        ? String(v)
        : v instanceof Date && dayColumns.has(k)
          ? v.toISOString().slice(0, 10)
          : v,
    ]),
  );
}

// Only SQL templates built by services are accepted here. Bind values separately,
// including repeated placeholders used by the search and reporting queries.
function bind(sql: string, args: unknown[]) {
  const strings = sql.split(/\$(\d+)/g);
  const params: unknown[] = [];
  const literals = [strings[0]];
  for (let i = 1; i < strings.length; i += 2) {
    const index = Number(strings[i]) - 1;
    if (index < 0 || index >= args.length) throw Error("Missing SQL parameter");
    params.push(args[index] ?? null);
    literals.push(strings[i + 1]);
  }
  return Prisma.sql(literals, ...params);
}
function translate(e: unknown): never {
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    const driver = e.meta?.driverAdapterError as
      | { cause?: { originalCode?: string } }
      | undefined;
    const code =
      driver?.cause?.originalCode ??
      (e.code === "P2010" ? e.meta?.code : undefined) ??
      (
        { P2002: "23505", P2003: "23503", P2025: "P0002" } as Record<
          string,
          string
        >
      )[e.code];
    if (code)
      throw Object.assign(Error("PostgreSQL query failed"), { code, cause: e });
  }
  throw e;
}
export class Database {
  constructor(readonly orm: Prisma.TransactionClient) {}
  async query<T = Record<string, any>>(
    sql: string,
    args: unknown[] = [],
  ): Promise<{ rows: T[]; rowCount: number }> {
    try {
      const bound = bind(sql, args);
      if (
        /^\s*(?:SET\b|SELECT pg_advisory_xact_lock\b)/i.test(sql) ||
        (/^\s*(INSERT|UPDATE|DELETE)\b/i.test(sql) &&
          !/\bRETURNING\b/i.test(sql))
      ) {
        const rowCount = await this.orm.$executeRaw(bound);
        return { rows: [], rowCount };
      }
      const rows = await this.orm.$queryRaw<Record<string, unknown>[]>(bound);
      return { rows: rows.map(apiRow) as T[], rowCount: rows.length };
    } catch (e) {
      translate(e);
    }
  }
}
export function db() {
  return new Database(prisma());
}
export async function transaction<T>(fn: (db: Database) => Promise<T>) {
  try {
    return await prisma().$transaction((tx) => fn(new Database(tx)));
  } catch (e) {
    translate(e);
  }
}
