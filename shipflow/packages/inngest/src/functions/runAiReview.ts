import {inngest} from '../client';
import {
  db,
  pullRequests,
  repositories,
  reviewRuns,
  reviewIssues,
  prds,
  featureRequests,
  organizations,
} from '@shipflow/db';
import {eq} from 'drizzle-orm';
import {getPullRequestDiff, postReviewComment} from '@shipflow/github';
import {reviewPullRequest, type PrdResult} from '@shipflow/ai';

/**
 * Phase 4 (AI Review Loop). Fetches the live diff via Octokit (never
 * hardcoded), reviews it against the linked PRD, persists structured issues,
 * posts a summary comment back on the PR, and emits `review/completed` so
 * `checkReleaseReadiness` (and the UI) can react.
 */
export const runAiReview = inngest.createFunction(
  {id: 'run-ai-review', retries: 2, concurrency: {limit: 5}},
  {event: 'review/requested'},
  async ({event, step}) => {
    const {pullRequestId, trigger} = event.data;

    const pr = await step.run('load-pull-request', async () => {
      const [row] = await db.select().from(pullRequests).where(eq(pullRequests.id, pullRequestId));
      if (!row) throw new Error(`Pull request ${pullRequestId} not found`);
      return row;
    });

    const repo = await step.run('load-repository', async () => {
      const [row] = await db.select().from(repositories).where(eq(repositories.id, pr.repositoryId));
      if (!row) throw new Error(`Repository ${pr.repositoryId} not found`);
      return row;
    });

    const org = await step.run('load-org-credits', async () => {
      const [row] = await db.select().from(organizations).where(eq(organizations.id, repo.organizationId));
      if (!row) throw new Error('Organization not found');
      if (row.aiReviewCreditsRemaining !== null && row.aiReviewCreditsRemaining <= 0) {
        throw new Error('Organization has no AI review credits remaining. Upgrade plan to continue.');
      }
      return row;
    });

    const prd = await step.run('load-prd', async () => {
      if (!pr.featureRequestId) return null;
      const [request] = await db.select().from(featureRequests).where(eq(featureRequests.id, pr.featureRequestId));
      if (!request) return null;
      const [prdRow] = await db.select().from(prds).where(eq(prds.featureRequestId, request.id));
      return prdRow ?? null;
    });

    const reviewRun = await step.run('create-review-run', async () => {
      const [row] = await db
        .insert(reviewRuns)
        .values({pullRequestId, trigger, status: 'running'})
        .returning();
      return row!;
    });

    const diffData = await step.run('fetch-diff', async () =>
      getPullRequestDiff(repo.githubInstallationId, repo.owner, repo.name, pr.number),
    );

    const prdForPrompt: PrdResult = prd
      ? {
          title: diffData.title,
          problemStatement: prd.problemStatement,
          goals: prd.goals as string[],
          nonGoals: prd.nonGoals as string[],
          userStories: prd.userStories as string[],
          acceptanceCriteria: prd.acceptanceCriteria as string[],
          edgeCases: prd.edgeCases as string[],
          successMetrics: prd.successMetrics as string[],
        }
      : {
          title: diffData.title,
          problemStatement: 'No linked PRD — reviewing against general engineering quality/security/performance standards only.',
          goals: [],
          nonGoals: [],
          userStories: [],
          acceptanceCriteria: [],
          edgeCases: [],
          successMetrics: [],
        };

    const result = await step.run('run-ai-review', async () =>
      reviewPullRequest({
        prd: prdForPrompt,
        prTitle: diffData.title,
        diff: diffData.diff,
        changedFiles: diffData.changedFiles,
      }),
    );

    await step.run('persist-results', async () => {
      await db
        .update(reviewRuns)
        .set({
          status: 'completed',
          summary: result.summary,
          verdict: result.verdict,
          completedAt: new Date(),
        })
        .where(eq(reviewRuns.id, reviewRun.id));

      if (result.issues.length > 0) {
        await db.insert(reviewIssues).values(
          result.issues.map(issue => ({
            reviewRunId: reviewRun.id,
            severity: issue.severity,
            category: issue.category,
            filePath: issue.filePath,
            line: issue.line,
            title: issue.title,
            explanation: issue.explanation,
            suggestedFix: issue.suggestedFix,
          })),
        );
      }

      await db
        .update(pullRequests)
        .set({headSha: diffData.headSha, baseSha: diffData.baseSha, updatedAt: new Date()})
        .where(eq(pullRequests.id, pullRequestId));

      await db
        .update(organizations)
        .set({aiReviewCreditsRemaining: Math.max(0, (org.aiReviewCreditsRemaining ?? 1) - 1)})
        .where(eq(organizations.id, org.id));

      if (pr.featureRequestId) {
        await db
          .update(featureRequests)
          .set({status: result.verdict === 'ready' ? 'approved' : 'fix_needed', updatedAt: new Date()})
          .where(eq(featureRequests.id, pr.featureRequestId));
      }
    });

    await step.run('post-github-comment', async () => {
      const blocking = result.issues.filter(i => i.severity === 'blocking');
      const nonBlocking = result.issues.filter(i => i.severity === 'non_blocking');
      const body = [
        `### 🤖 ShipFlow AI Review — ${result.verdict === 'ready' ? '✅ Ready' : '🔴 Changes requested'}`,
        '',
        result.summary,
        '',
        blocking.length > 0 ? `**Blocking (${blocking.length})**\n${blocking.map(i => `- **${i.title}** (${i.filePath ?? 'general'}${i.line ? `:${i.line}` : ''}): ${i.explanation}`).join('\n')}` : '',
        nonBlocking.length > 0 ? `**Non-blocking (${nonBlocking.length})**\n${nonBlocking.map(i => `- **${i.title}**: ${i.explanation}`).join('\n')}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      try {
        await postReviewComment(repo.githubInstallationId, repo.owner, repo.name, pr.number, body);
      } catch (err) {
        // Non-fatal: GitHub App may not be fully configured yet in this env.
        console.warn('Could not post GitHub review comment (is the GitHub App configured?):', err);
      }
    });

    await step.sendEvent('review-completed', {
      name: 'review/completed',
      data: {reviewRunId: reviewRun.id, pullRequestId, verdict: result.verdict},
    });

    return {reviewRunId: reviewRun.id, verdict: result.verdict};
  },
);
