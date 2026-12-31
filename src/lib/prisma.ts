import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { postgresOptions, poolLimit } from "./postgres-config.mjs";
const state = globalThis as typeof globalThis & { gpPrisma?: PrismaClient };
export function prisma() {
  return (state.gpPrisma ??= new PrismaClient({
    adapter: new PrismaPg({
      ...postgresOptions(process.env.DATABASE_URL),
      max: poolLimit(),
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 10000,
      statement_timeout: 10000,
    }),
    transactionOptions: { maxWait: 10000, timeout: 120000 },
  }));
}
