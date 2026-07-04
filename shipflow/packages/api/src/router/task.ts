import {z} from 'zod';
import {router, orgProcedure} from '../trpc';
import {db, tasks, projects, taskStatusEnum} from '@shipflow/db';
import {eq, and, asc} from 'drizzle-orm';
import {TRPCError} from '@trpc/server';

export const taskRouter = router({
  listByProject: orgProcedure.input(z.object({projectId: z.string()})).query(async ({ctx, input}) => {
    const [project] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, input.projectId), eq(projects.organizationId, ctx.organizationId)));
    if (!project) throw new TRPCError({code: 'NOT_FOUND'});

    return db.select().from(tasks).where(eq(tasks.projectId, input.projectId)).orderBy(asc(tasks.order));
  }),

  move: orgProcedure
    .input(z.object({id: z.string(), status: z.enum(taskStatusEnum.enumValues), order: z.number()}))
    .mutation(async ({input}) => {
      const [row] = await db
        .update(tasks)
        .set({status: input.status, order: input.order, updatedAt: new Date()})
        .where(eq(tasks.id, input.id))
        .returning();
      return row;
    }),

  update: orgProcedure
    .input(z.object({id: z.string(), title: z.string().optional(), description: z.string().optional()}))
    .mutation(async ({input}) => {
      const {id, ...rest} = input;
      const [row] = await db
        .update(tasks)
        .set({...rest, updatedAt: new Date()})
        .where(eq(tasks.id, id))
        .returning();
      return row;
    }),

  create: orgProcedure
    .input(z.object({prdId: z.string(), projectId: z.string(), title: z.string().min(1), description: z.string().optional()}))
    .mutation(async ({input}) => {
      const [row] = await db.insert(tasks).values(input).returning();
      return row;
    }),
});
