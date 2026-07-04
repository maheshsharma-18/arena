import {z} from 'zod';
import {router, protectedProcedure} from '../trpc';
import {db, users, organizations, organizationMembers, projects, featureRequests, chatMessages, createId} from '@shipflow/db';
import {eq} from 'drizzle-orm';

export const userRouter = router({
  getProfile: protectedProcedure.query(async ({ctx}) => {
    const [user] = await db.select().from(users).where(eq(users.id, ctx.session.user.id));
    return user;
  }),

  /**
   * Called once, at the end of the onboarding wizard (PRD §5.3). Persists the
   * answers, marks onboarding complete, and seeds the user's first project +
   * feature request from their free-text answer (or the landing-page draft
   * prompt carried over via the client).
   */
  completeOnboarding: protectedProcedure
    .input(
      z.object({
        rolePref: z.enum(['founder', 'eng_lead', 'developer', 'other']),
        teamSizePref: z.enum(['solo', '2-10', '11-50', '50+']),
        firstProjectDescription: z.string().min(3),
      }),
    )
    .mutation(async ({ctx, input}) => {
      const userId = ctx.session.user.id;

      const orgId = createId();
      const orgSlugBase = (ctx.session.user.name || 'workspace').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await db.insert(organizations).values({
        id: orgId,
        name: `${ctx.session.user.name}'s workspace`,
        slug: `${orgSlugBase}-${orgId.slice(-6)}`,
        plan: 'free',
      });
      await db.insert(organizationMembers).values({organizationId: orgId, userId, role: 'owner'});

      const projectId = createId();
      await db.insert(projects).values({
        id: projectId,
        organizationId: orgId,
        name: 'My first project',
      });

      const requestId = createId();
      await db.insert(featureRequests).values({
        id: requestId,
        projectId,
        source: 'chat',
        title: input.firstProjectDescription.slice(0, 80),
        rawInput: input.firstProjectDescription,
        status: 'clarifying',
        createdBy: userId,
      });

      // Seed the conversation with the user's own onboarding answer so the
      // chat thread the user lands on (PRD §5.3) isn't empty — it starts
      // exactly where they left off.
      await db.insert(chatMessages).values({
        featureRequestId: requestId,
        role: 'user',
        content: input.firstProjectDescription,
      });

      await db
        .update(users)
        .set({
          onboardingCompletedAt: new Date(),
          rolePref: input.rolePref,
          teamSizePref: input.teamSizePref,
          activeOrganizationId: orgId,
        })
        .where(eq(users.id, userId));

      return {organizationId: orgId, projectId, featureRequestId: requestId};
    }),

  setActiveOrganization: protectedProcedure
    .input(z.object({organizationId: z.string()}))
    .mutation(async ({ctx, input}) => {
      await db
        .update(users)
        .set({activeOrganizationId: input.organizationId})
        .where(eq(users.id, ctx.session.user.id));
      return {ok: true};
    }),
});
