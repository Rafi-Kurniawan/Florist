/**
 * Default options for interactive Prisma transactions.
 * Remote PostgreSQL connections (e.g. cross-region Supabase) can exceed Prisma's
 * 5s default timeout when reserving delivery slots, stock, and creating orders.
 */
export const PRISMA_TX_OPTIONS = {
  maxWait: 10000,
  timeout: 30000,
} as const;
