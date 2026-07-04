import {Webhooks} from '@octokit/webhooks';
import {getEnv} from '@shipflow/config';

/**
 * Verifies and parses an incoming GitHub webhook. Used by
 * `apps/web/src/app/api/webhooks/github/route.ts` — the route handler stays
 * thin: verify signature, persist to `webhook_events`, emit an Inngest event.
 * No business logic lives in the HTTP handler itself.
 */
export function createGithubWebhooks() {
  const env = getEnv();
  if (!env.GITHUB_APP_WEBHOOK_SECRET) {
    throw new Error('GITHUB_APP_WEBHOOK_SECRET is not configured.');
  }
  return new Webhooks({secret: env.GITHUB_APP_WEBHOOK_SECRET});
}

export async function verifyGithubSignature(payload: string, signature: string | null): Promise<boolean> {
  if (!signature) return false;
  const webhooks = createGithubWebhooks();
  return webhooks.verify(payload, signature);
}
