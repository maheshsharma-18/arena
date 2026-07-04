import {z} from 'zod';
import {router, adminProcedure, orgProcedure} from '../trpc';
import {db, releases, featureRequests} from '@shipflow/db';
import {eq} from 'drizzle-orm';
import {TRPCError} from '@trpc/server';

export const releaseRouter = router({
  getByFeatureRequest: orgProcedure.input(z.object({featureRequestId: z.string()})).query(async ({input}) => {
    const [row] = await db.select().from(releases).where(eq(releases.featureRequestId, input.featureRequestId));
    return row ?? null;
  }),

  /** Phase 5: only owner/admin can approve or reject a release. */
  approve: adminProcedure
    .input(z.object({id: z.string(), notes: z.string().optional()}))
    .mutation(async ({ctx, input}) => {
      const [row] = await db
        .update(releases)
        .set({status: 'approved', approvedBy: ctx.session.user.id, approvedAt: new Date(), notes: input.notes})
        .where(eq(releases.id, input.id))
        .returning();
      if (!row) throw new TRPCError({code: 'NOT_FOUND'});
      await db
        .update(featureRequests)
        .set({status: 'approved', updatedAt: new Date()})
        .where(eq(featureRequests.id, row.featureRequestId));
      return row;
    }),

  reject: adminProcedure
    .input(z.object({id: z.string(), notes: z.string().min(1)}))
    .mutation(async ({ctx, input}) => {
      const [row] = await db
        .update(releases)
        .set({status: 'rejected', approvedBy: ctx.session.user.id, approvedAt: new Date(), notes: input.notes})
        .where(eq(releases.id, input.id))
        .returning();
      if (!row) throw new TRPCError({code: 'NOT_FOUND'});
      await db
        .update(featureRequests)
        .set({status: 'fix_needed', updatedAt: new Date()})
        .where(eq(featureRequests.id, row.featureRequestId));
      return row;
    }),

  markShipped: adminProcedure.input(z.object({id: z.string()})).mutation(async ({input}) => {
    const [row] = await db
      .update(releases)
      .set({status: 'shipped'})
      .where(eq(releases.id, input.id))
      .returning();
    if (!row) throw new TRPCError({code: 'NOT_FOUND'});
    await db
      .update(featureRequests)
      .set({status: 'shipped', updatedAt: new Date()})
      .where(eq(featureRequests.id, row.featureRequestId));
    return row;
  }),
});
