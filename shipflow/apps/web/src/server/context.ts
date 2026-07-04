import 'server-only';
import type {Context} from '@shipflow/api';
import {auth} from '@shipflow/auth';
import {db, users} from '@shipflow/db';
import {eq} from 'drizzle-orm';

/**
 * Builds the tRPC context for a single request: resolves the BetterAuth
 * session from cookies, then looks up the user's `activeOrganizationId`
 * (set at signup/onboarding, switchable later in settings) so every
 * `orgProcedure` has a tenant to scope queries to without the client having
 * to pass an org id on every call.
 */
export async function createContext(headers: Headers): Promise<Context> {
  const session = await auth.api.getSession({headers});

  let activeOrganizationId: string | null = null;
  if (session?.user) {
    const [user] = await db.select().from(users).where(eq(users.id, session.user.id));
    activeOrganizationId = user?.activeOrganizationId ?? null;
  }

  return {
    session: session as Context['session'],
    activeOrganizationId,
  };
}
