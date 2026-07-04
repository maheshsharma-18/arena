import {drizzle} from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import {getEnv} from '@shipflow/config';
import * as schema from './schema';

const env = getEnv();

// A single shared postgres.js connection pool, reused across hot-reloads in
// dev via globalThis (standard Next.js + Drizzle pattern) to avoid exhausting
// connections.
const globalForDb = globalThis as unknown as {
  __shipflowQueryClient?: ReturnType<typeof postgres>;
};

const queryClient = globalForDb.__shipflowQueryClient ?? postgres(env.DATABASE_URL, {max: 10});

if (env.NODE_ENV !== 'production') {
  globalForDb.__shipflowQueryClient = queryClient;
}

export const db = drizzle(queryClient, {schema});
export type Database = typeof db;
export {schema};
