import {inngest} from '../client';
import {db, pullRequests, repositories, featureRequests} from '@shipflow/db';
import {eq, and} from 'drizzle-orm';

/**
 * Normalizes a raw GitHub webhook event (already signature-verified and
 * logged to `webhook_events` by the route handler) into an upserted
 * `pull_requests` row, then kicks off (re-)review.
 */
export const processPullRequestEvent = inngest.createFunction(
  {id: 'process-pull-request-event', retries: 3},
  {event: 'pull-request/webhook-received'},
  async ({event, step}) => {
    const {repositoryId, pullNumber, action} = event.data;

    const repo = await step.run('load-repository', async () => {
      const [row] = await db.select().from(repositories).where(eq(repositories.id, repositoryId));
      if (!row) throw new Error(`Repository ${repositoryId} not found`);
      return row;
    });

    // Best-effort link back to the feature request this PR is implementing,
    // by matching an in_dev/in_review request in the same project. In
    // production this would instead read a `Fixes SF-<id>` token from the PR
    // body/branch name — left as a documented follow-up.
    const linkedRequest = await step.run('find-linked-request', async () => {
      if (!repo.projectId) return null;
      const [row] = await db
        .select()
        .from(featureRequests)
        .where(and(eq(featureRequests.projectId, repo.projectId), eq(featureRequests.status, 'in_dev')));
      return row ?? null;
    });

    const pr = await step.run('upsert-pull-request', async () => {
      const existing = await db
        .select()
        .from(pullRequests)
        .where(and(eq(pullRequests.repositoryId, repositoryId), eq(pullRequests.number, pullNumber)));

      if (existing[0]) {
        const [updated] = await db
          .update(pullRequests)
          .set({status: 'open', updatedAt: new Date()})
          .where(eq(pullRequests.id, existing[0].id))
          .returning();
        return updated!;
      }

      const [created] = await db
        .insert(pullRequests)
        .values({
          repositoryId,
          featureRequestId: linkedRequest?.id,
          number: pullNumber,
          title: `PR #${pullNumber}`,
          htmlUrl: `https://github.com/${repo.owner}/${repo.name}/pull/${pullNumber}`,
          headSha: 'pending',
          baseSha: 'pending',
          status: 'open',
        })
        .returning();
      return created!;
    });

    if (linkedRequest) {
      await step.run('mark-in-review', async () => {
        await db
          .update(featureRequests)
          .set({status: 'in_review', updatedAt: new Date()})
          .where(eq(featureRequests.id, linkedRequest.id));
      });
    }

    await step.sendEvent('trigger-review', {
      name: 'review/requested',
      data: {
        pullRequestId: pr.id,
        trigger: action === 'synchronize' ? 're_review' : 'initial',
      },
    });

    return {pullRequestId: pr.id};
  },
);
