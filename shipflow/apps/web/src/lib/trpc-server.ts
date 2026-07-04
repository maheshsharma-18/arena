import 'server-only';
import {cache} from 'react';
import {headers} from 'next/headers';
import {appRouter} from '@shipflow/api';
import {createContext} from '@/server/context';

/**
 * Server Component-friendly tRPC caller. Lets pages/layouts call
 * `trpc.project.list()` directly during SSR without an HTTP round trip,
 * while client components still go through the real HTTP tRPC client
 * (`src/lib/trpc-client.ts`) for interactivity.
 */
export const getServerTrpc = cache(async () => {
  const heads = new Headers(await headers());
  heads.set('x-trpc-source', 'rsc');
  const ctx = await createContext(heads);
  return appRouter.createCaller(ctx);
});
