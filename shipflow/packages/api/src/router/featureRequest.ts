import {z} from 'zod';
import {router, orgProcedure} from '../trpc';
import {db, featureRequests, projects, featureRequestStatusEnum} from '@shipflow/db';
import {eq, and, desc} from 'drizzle-orm';
import {TRPCError} from '@trpc/server';

export const featureRequestRouter = router({
  listByProject: orgProcedure.input(z.object({projectId: z.string()})).query(async ({ctx, input}) => {
    const [project] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, input.projectId), eq(projects.organizationId, ctx.organizationId)));
    if (!project) throw new TRPCError({code: 'NOT_FOUND'});

    return db
      .select()
      .from(featureRequests)
      .where(eq(featureRequests.projectId, input.projectId))
      .orderBy(desc(featureRequests.createdAt));
  }),

  get: orgProcedure.input(z.object({id: z.string()})).query(async ({ctx, input}) => {
    const [row] = await db
      .select({request: featureRequests, project: projects})
      .from(featureRequests)
      .innerJoin(projects, eq(projects.id, featureRequests.projectId))
      .where(and(eq(featureRequests.id, input.id), eq(projects.organizationId, ctx.organizationId)));
    if (!row) throw new TRPCError({code: 'NOT_FOUND'});
    return row.request;
  }),

  updateStatus: orgProcedure
    .input(z.object({id: z.string(), status: z.enum(featureRequestStatusEnum.enumValues)}))
    .mutation(async ({input}) => {
      await db
        .update(featureRequests)
        .set({status: input.status, updatedAt: new Date()})
        .where(eq(featureRequests.id, input.id));
      return {ok: true};
    }),
});
