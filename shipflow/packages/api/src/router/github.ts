import {z} from 'zod';
import {router, orgProcedure} from '../trpc';
import {db, repositories, organizations, pullRequests} from '@shipflow/db';
import {eq, and} from 'drizzle-orm';
import {TRPCError} from '@trpc/server';
import {getGithubAppInstallUrl, listInstallationRepos, listPullRequests} from '@shipflow/github';
import {inngest} from '@shipflow/inngest';

export const githubRouter = router({
  getInstallUrl: orgProcedure.query(() => ({url: getGithubAppInstallUrl()})),

  listConnectedRepos: orgProcedure.query(async ({ctx}) => {
    return db.select().from(repositories).where(eq(repositories.organizationId, ctx.organizationId));
  }),

  /** Lists repos available to a given installation (called after the GitHub App install redirect returns an installation_id). */
  listInstallableRepos: orgProcedure.input(z.object({installationId: z.string()})).query(async ({input}) => {
    return listInstallationRepos(input.installationId);
  }),

  connectRepo: orgProcedure
    .input(
      z.object({
        installationId: z.string(),
        owner: z.string(),
        name: z.string(),
        defaultBranch: z.string(),
        projectId: z.string().optional(),
      }),
    )
    .mutation(async ({ctx, input}) => {
      const [org] = await db.select().from(organizations).where(eq(organizations.id, ctx.organizationId));
      const currentCount = (await db.select().from(repositories).where(eq(repositories.organizationId, ctx.organizationId))).length;
      if (org && org.repoLimit && currentCount >= org.repoLimit) {
        throw new TRPCError({code: 'FORBIDDEN', message: `Your ${org.plan} plan allows up to ${org.repoLimit} connected repositories. Upgrade to connect more.`});
      }

      const [repo] = await db
        .insert(repositories)
        .values({
          organizationId: ctx.organizationId,
          projectId: input.projectId,
          githubInstallationId: input.installationId,
          owner: input.owner,
          name: input.name,
          defaultBranch: input.defaultBranch,
        })
        .returning();

      await inngest.send({
        name: 'repository/connected',
        data: {repositoryId: repo!.id, installationId: input.installationId, owner: input.owner, name: input.name},
      });

      return repo;
    }),

  listPullRequests: orgProcedure.input(z.object({repositoryId: z.string()})).query(async ({ctx, input}) => {
    const [repo] = await db
      .select()
      .from(repositories)
      .where(and(eq(repositories.id, input.repositoryId), eq(repositories.organizationId, ctx.organizationId)));
    if (!repo) throw new TRPCError({code: 'NOT_FOUND'});
    return listPullRequests(repo.githubInstallationId, repo.owner, repo.name);
  }),

  getStoredPullRequests: orgProcedure.input(z.object({repositoryId: z.string()})).query(async ({input}) => {
    return db.select().from(pullRequests).where(eq(pullRequests.repositoryId, input.repositoryId));
  }),
});
