import {Octokit} from 'octokit';
import {createAppAuth} from '@octokit/auth-app';
import {getEnv} from '@shipflow/config';

/**
 * Returns an Octokit instance authenticated as a specific GitHub App
 * installation (i.e. scoped to the repos an org connected). All repo
 * reads/writes in ShipFlow go through this — never a personal access token —
 * so access is always installation-scoped and revocable per-org.
 */
export function getInstallationOctokit(installationId: string | number): Octokit {
  const env = getEnv();
  if (!env.GITHUB_APP_ID || !env.GITHUB_APP_PRIVATE_KEY) {
    throw new Error(
      'GITHUB_APP_ID / GITHUB_APP_PRIVATE_KEY are not configured. Create a GitHub App (see README) and set these env vars before connecting a repository.',
    );
  }

  return new Octokit({
    authStrategy: createAppAuth,
    auth: {
      appId: env.GITHUB_APP_ID,
      privateKey: env.GITHUB_APP_PRIVATE_KEY,
      installationId,
    },
  });
}

/** Unauthenticated-app-level Octokit, used only for the install/callback URLs. */
export function getAppOctokit(): Octokit {
  const env = getEnv();
  if (!env.GITHUB_APP_ID || !env.GITHUB_APP_PRIVATE_KEY) {
    throw new Error('GitHub App is not configured.');
  }
  return new Octokit({
    authStrategy: createAppAuth,
    auth: {
      appId: env.GITHUB_APP_ID,
      privateKey: env.GITHUB_APP_PRIVATE_KEY,
    },
  });
}

export function getGithubAppInstallUrl(): string {
  const env = getEnv();
  const slug = env.GITHUB_APP_SLUG ?? 'shipflow-ai';
  return `https://github.com/apps/${slug}/installations/new`;
}
