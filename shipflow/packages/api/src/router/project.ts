import {z} from 'zod';
import {router, orgProcedure} from '../trpc';
import {db, projects} from '@shipflow/db';
import {eq, and} from 'drizzle-orm';
import {TRPCError} from '@trpc/server';

export const projectRouter = router({
  list: orgProcedure.query(async ({ctx}) => {
    return db.select().from(projects).where(eq(projects.organizationId, ctx.organizationId));
  }),

  get: orgProcedure.input(z.object({id: z.string()})).query(async ({ctx, input}) => {
    const [row] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, input.id), eq(projects.organizationId, ctx.organizationId)));
    if (!row) throw new TRPCError({code: 'NOT_FOUND'});
    return row;
  }),

  create: orgProcedure
    .input(z.object({name: z.string().min(2), description: z.string().optional()}))
    .mutation(async ({ctx, input}) => {
      const [row] = await db
        .insert(projects)
        .values({organizationId: ctx.organizationId, name: input.name, description: input.description})
        .returning();
      return row;
    }),
});
