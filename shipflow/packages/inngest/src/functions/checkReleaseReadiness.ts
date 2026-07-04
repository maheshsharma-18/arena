import {inngest} from '../client';
import {db, pullRequests, releases} from '@shipflow/db';
import {eq} from 'drizzle-orm';

/** Phase 5 pre-step: once a review comes back "ready", open a pending release for human approval. */
export const checkReleaseReadiness = inngest.createFunction(
  {id: 'check-release-readiness', retries: 2},
  {event: 'review/completed'},
  async ({event, step}) => {
    const {pullRequestId, verdict} = event.data;
    if (verdict !== 'ready') {
      return {skipped: true, reason: 'verdict was changes_requested'};
    }

    const pr = await step.run('load-pull-request', async () => {
      const [row] = await db.select().from(pullRequests).where(eq(pullRequests.id, pullRequestId));
      return row;
    });

    if (!pr?.featureRequestId) {
      return {skipped: true, reason: 'no linked feature request'};
    }

    await step.run('create-pending-release', async () => {
      const existing = await db.select().from(releases).where(eq(releases.featureRequestId, pr.featureRequestId!));
      if (existing.length > 0) return existing[0];
      const [row] = await db
        .insert(releases)
        .values({featureRequestId: pr.featureRequestId!, status: 'pending'})
        .returning();
      return row;
    });

    return {featureRequestId: pr.featureRequestId};
  },
);
