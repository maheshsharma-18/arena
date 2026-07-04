import {z} from 'zod';
import {router, protectedProcedure, orgProcedure} from '../trpc';
import {db, organizations, organizationMembers, users, createId} from '@shipflow/db';
import {eq} from 'drizzle-orm';
import {TRPCError} from '@trpc/server';

export const organizationRouter = router({
  list: protectedProcedure.query(async ({ctx}) => {
    const rows = await db
      .select({org: organizations, role: organizationMembers.role})
      .from(organizationMembers)
      .innerJoin(organizations, eq(organizations.id, organizationMembers.organizationId))
      .where(eq(organizationMembers.userId, ctx.session.user.id));
    return rows.map(r => ({...r.org, role: r.role}));
  }),

  create: protectedProcedure
    .input(z.object({name: z.string().min(2)}))
    .mutation(async ({ctx, input}) => {
      const id = createId();
      const slug = `${input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${id.slice(-6)}`;
      await db.insert(organizations).values({id, name: input.name, slug});
      await db.insert(organizationMembers).values({organizationId: id, userId: ctx.session.user.id, role: 'owner'});
      return {organizationId: id};
    }),

  get: orgProcedure.query(async ({ctx}) => {
    const [org] = await db.select().from(organizations).where(eq(organizations.id, ctx.organizationId));
    if (!org) throw new TRPCError({code: 'NOT_FOUND'});
    return org;
  }),

  listMembers: orgProcedure.query(async ({ctx}) => {
    const rows = await db
      .select({member: organizationMembers, user: users})
      .from(organizationMembers)
      .innerJoin(users, eq(users.id, organizationMembers.userId))
      .where(eq(organizationMembers.organizationId, ctx.organizationId));
    return rows.map(r => ({...r.member, user: r.user}));
  }),
});
