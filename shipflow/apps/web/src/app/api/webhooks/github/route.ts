import {verifyGithubSignature} from '@shipflow/github';
import {db, webhookEvents, repositories} from '@shipflow/db';
import {eq, and} from 'drizzle-orm';
import {inngest} from '@shipflow/inngest';

/**
 * GitHub webhook receiver (PRD §11). Stays deliberately thin:
 * 1. Verify the HMAC signature.
 * 2. Persist the raw payload to `webhook_events` (idempotency/audit ledger).
 * 3. Translate into a typed Inngest event — all business logic lives in the
 *    `processPullRequestEvent` workflow, not here.
 */
export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-hub-signature-256');
  const eventType = req.headers.get('x-github-event') ?? 'unknown';

  const verified = await verifyGithubSignature(rawBody, signature).catch(() => false);
  if (!verified) {
    return new Response('Invalid signature', {status: 401});
  }

  const payload = JSON.parse(rawBody);

  await db.insert(webhookEvents).values({source: 'github', eventType, payload});

  if (eventType === 'pull_request' && ['opened', 'synchronize', 'reopened'].includes(payload.action)) {
    const [repo] = await db
      .select()
      .from(repositories)
      .where(
        and(
          eq(repositories.owner, payload.repository.owner.login),
          eq(repositories.name, payload.repository.name),
        ),
      );

    if (repo) {
      await inngest.send({
        name: 'pull-request/webhook-received',
        data: {
          repositoryId: repo.id,
          installationId: repo.githubInstallationId,
          owner: repo.owner,
          repo: repo.name,
          pullNumber: payload.pull_request.number,
          action: payload.action,
        },
      });
    }
  }

  return Response.json({received: true});
}
