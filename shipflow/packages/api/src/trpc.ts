import {initTRPC, TRPCError} from '@trpc/server';
import superjson from 'superjson';
import {ZodError} from 'zod';
import {db, organizationMembers} from '@shipflow/db';
import {eq, and} from 'drizzle-orm';
import type {Session} from '@shipflow/auth';

/**
 * tRPC context. `apps/web` builds this per-request from the BetterAuth
 * session (see apps/web/src/server/context.ts) and passes it in here —
 * this package stays framework-agnostic.
 */
export interface Context {
  session: Session | null;
  activeOrganizationId: string | null;
}

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({shape, error}) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError: error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

/** Requires a signed-in user. */
export const protectedProcedure = t.procedure.use(({ctx, next}) => {
  if (!ctx.session?.user) {
    throw new TRPCError({code: 'UNAUTHORIZED'});
  }
  return next({ctx: {...ctx, session: ctx.session}});
});

/** Requires a signed-in user AND an active organization the user belongs to. Resolves + attaches the member's role. */
export const orgProcedure = protectedProcedure.use(async ({ctx, next}) => {
  if (!ctx.activeOrganizationId) {
    throw new TRPCError({code: 'BAD_REQUEST', message: 'No active organization selected.'});
  }
  const [membership] = await db
    .select()
    .from(organizationMembers)
    .where(
      and(
        eq(organizationMembers.organizationId, ctx.activeOrganizationId),
        eq(organizationMembers.userId, ctx.session!.user.id),
      ),
    );
  if (!membership) {
    throw new TRPCError({code: 'FORBIDDEN', message: 'You are not a member of this organization.'});
  }
  return next({
    ctx: {...ctx, organizationId: ctx.activeOrganizationId, role: membership.role},
  });
});

/** For orgProcedure routes that should only be callable by owner/admin. */
export const adminProcedure = orgProcedure.use(({ctx, next}) => {
  if (ctx.role !== 'owner' && ctx.role !== 'admin') {
    throw new TRPCError({code: 'FORBIDDEN', message: 'Requires admin or owner role.'});
  }
  return next({ctx});
});
