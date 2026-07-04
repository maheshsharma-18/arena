import {z} from 'zod';
import {router, orgProcedure} from '../trpc';
import {db, prds, featureRequests, projects} from '@shipflow/db';
import {eq, and} from 'drizzle-orm';
import {TRPCError} from '@trpc/server';
import {inngest} from '@shipflow/inngest';

export const prdRouter = router({
  getByFeatureRequest: orgProcedure.input(z.object({featureRequestId: z.string()})).query(async ({ctx, input}) => {
    const [row] = await db
      .select({prd: prds, project: projects})
      .from(prds)
      .innerJoin(featureRequests, eq(featureRequests.id, prds.featureRequestId))
      .innerJoin(projects, eq(projects.id, featureRequests.projectId))
      .where(and(eq(prds.featureRequestId, input.featureRequestId), eq(projects.organizationId, ctx.organizationId)));
    if (!row) throw new TRPCError({code: 'NOT_FOUND'});
    return row.prd;
  }),

  update: orgProcedure
    .input(
      z.object({
        id: z.string(),
        problemStatement: z.string().optional(),
        goals: z.array(z.string()).optional(),
        nonGoals: z.array(z.string()).optional(),
        userStories: z.array(z.string()).optional(),
        acceptanceCriteria: z.array(z.string()).optional(),
        edgeCases: z.array(z.string()).optional(),
        successMetrics: z.array(z.string()).optional(),
      }),
    )
    .mutation(async ({input}) => {
      const {id, ...rest} = input;
      const [row] = await db
        .update(prds)
        .set({...rest, updatedAt: new Date()})
        .where(eq(prds.id, id))
        .returning();
      return row;
    }),

  /** Human review approves the PRD → triggers task generation (Phase 2). */
  approve: orgProcedure.input(z.object({id: z.string()})).mutation(async ({input}) => {
    const [row] = await db
      .update(prds)
      .set({status: 'approved', updatedAt: new Date()})
      .where(eq(prds.id, input.id))
      .returning();
    if (!row) throw new TRPCError({code: 'NOT_FOUND'});

    await inngest.send({
      name: 'prd/approved',
      data: {prdId: row.id, featureRequestId: row.featureRequestId},
    });

    return row;
  }),
});
