import {inngest} from '../client';
import {db, repositories} from '@shipflow/db';
import {eq} from 'drizzle-orm';
import {getRepoTree} from '@shipflow/github';
import {summarizeRepository} from '@shipflow/ai';

/** Runs once a repository is connected: pulls the file tree + README live via Octokit and caches an AI summary. */
export const analyzeRepository = inngest.createFunction(
  {id: 'analyze-repository', retries: 2},
  {event: 'repository/connected'},
  async ({event, step}) => {
    const {repositoryId, installationId, owner, name} = event.data;

    const {paths, readme, defaultBranch} = await step.run('fetch-repo-tree', async () =>
      getRepoTree(installationId, owner, name),
    );

    const summary = await step.run('summarize', async () =>
      summarizeRepository(`Repository: ${owner}/${name}\nDefault branch: ${defaultBranch}\n\nFile tree (truncated):\n${paths.slice(0, 500).join('\n')}\n\nREADME:\n${readme}`),
    );

    await step.run('persist-summary', async () => {
      await db
        .update(repositories)
        .set({metadata: {summary, fileCount: paths.length, analyzedAt: new Date().toISOString()}})
        .where(eq(repositories.id, repositoryId));
    });

    return {summary};
  },
);
