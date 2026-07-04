import {z} from 'zod';
import {router, orgProcedure} from '../trpc';
import {db, reviewRuns, reviewIssues, pullRequests, repositories} from '@shipflow/db';
import {eq, and, desc} from 'drizzle-orm';
import {TRPCError} from '@trpc/server';
import {inngest} from '@shipflow/inngest';

export const reviewRouter = router({
  listByPullRequest: orgProcedure.input(z.object({pullRequestId: z.string()})).query(async ({input}) => {
    const runs = await db
      .select()
      .from(reviewRuns)
      .where(eq(reviewRuns.pullRequestId, input.pullRequestId))
      .orderBy(desc(reviewRuns.createdAt));

    const withIssues = await Promise.all(
      runs.map(async run => ({
        ...run,
        issues: await db.select().from(reviewIssues).where(eq(reviewIssues.reviewRunId, run.id)),
      })),
    );
    return withIssues;
  }),

  /** Cross-project review history feed for the org (PRD §4 /reviews page). */
  listRecentForOrg: orgProcedure.query(async ({ctx}) => {
    const rows = await db
      .select({run: reviewRuns, pr: pullRequests, repo: repositories})
      .from(reviewRuns)
      .innerJoin(pullRequests, eq(pullRequests.id, reviewRuns.pullRequestId))
      .innerJoin(repositories, eq(repositories.id, pullRequests.repositoryId))
      .where(eq(repositories.organizationId, ctx.organizationId))
      .orderBy(desc(reviewRuns.createdAt))
      .limit(50);
    return rows;
  }),

  triggerReReview: orgProcedure.input(z.object({pullRequestId: z.string()})).mutation(async ({input}) => {
    await inngest.send({name: 'review/requested', data: {pullRequestId: input.pullRequestId, trigger: 're_review'}});
    return {ok: true};
  }),

  resolveIssue: orgProcedure.input(z.object({id: z.string()})).mutation(async ({input}) => {
    const [row] = await db
      .update(reviewIssues)
      .set({resolvedAt: new Date()})
      .where(eq(reviewIssues.id, input.id))
      .returning();
    if (!row) throw new TRPCError({code: 'NOT_FOUND'});
    return row;
  }),
});
