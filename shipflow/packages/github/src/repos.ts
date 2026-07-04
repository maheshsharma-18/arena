import {getInstallationOctokit} from './client';

/** Lists every repository the given GitHub App installation can see. Live call — never cached beyond request scope. */
export async function listInstallationRepos(installationId: string | number) {
  const octokit = getInstallationOctokit(installationId);
  const {data} = await octokit.rest.apps.listReposAccessibleToInstallation();
  return data.repositories.map(repo => ({
    id: repo.id,
    owner: repo.owner.login,
    name: repo.name,
    fullName: repo.full_name,
    defaultBranch: repo.default_branch,
    private: repo.private,
    htmlUrl: repo.html_url,
  }));
}

export async function getRepoTree(installationId: string | number, owner: string, repo: string) {
  const octokit = getInstallationOctokit(installationId);
  const {data: repoData} = await octokit.rest.repos.get({owner, repo});
  const {data: tree} = await octokit.rest.git.getTree({
    owner,
    repo,
    tree_sha: repoData.default_branch,
    recursive: '1',
  });
  let readme = '';
  try {
    const {data: readmeData} = await octokit.rest.repos.getReadme({owner, repo});
    readme = Buffer.from(readmeData.content, 'base64').toString('utf-8').slice(0, 4000);
  } catch {
    // no README — fine, analysis proceeds without it
  }
  const paths = tree.tree.map(t => t.path).filter(Boolean) as string[];
  return {paths, readme, defaultBranch: repoData.default_branch};
}

export async function listPullRequests(installationId: string | number, owner: string, repo: string) {
  const octokit = getInstallationOctokit(installationId);
  const {data} = await octokit.rest.pulls.list({owner, repo, state: 'all', per_page: 50});
  return data.map(pr => ({
    number: pr.number,
    title: pr.title,
    htmlUrl: pr.html_url,
    state: pr.merged_at ? 'merged' : pr.state,
    headSha: pr.head.sha,
    baseSha: pr.base.sha,
    updatedAt: pr.updated_at,
  }));
}

export async function getPullRequestDiff(
  installationId: string | number,
  owner: string,
  repo: string,
  pullNumber: number,
) {
  const octokit = getInstallationOctokit(installationId);
  const {data: pr} = await octokit.rest.pulls.get({owner, repo, pull_number: pullNumber});
  const {data: files} = await octokit.rest.pulls.listFiles({owner, repo, pull_number: pullNumber, per_page: 100});

  const diff = files
    .map(f => `--- ${f.filename} (+${f.additions}/-${f.deletions})\n${f.patch ?? '(binary or too large to diff)'}`)
    .join('\n\n');

  return {
    title: pr.title,
    body: pr.body ?? '',
    headSha: pr.head.sha,
    baseSha: pr.base.sha,
    changedFiles: files.map(f => f.filename),
    diff,
  };
}

export async function postReviewComment(
  installationId: string | number,
  owner: string,
  repo: string,
  pullNumber: number,
  body: string,
) {
  const octokit = getInstallationOctokit(installationId);
  await octokit.rest.issues.createComment({owner, repo, issue_number: pullNumber, body});
}
