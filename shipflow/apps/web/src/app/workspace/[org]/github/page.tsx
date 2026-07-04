import {VStack} from '@astryxdesign/core/VStack';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Card} from '@astryxdesign/core/Card';
import {HStack} from '@astryxdesign/core/HStack';
import {Badge} from '@astryxdesign/core/Badge';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {getServerTrpc} from '@/lib/trpc-server';
import {ConnectGithubButton} from '@/components/workspace/connect-github-button';

/**
 * GitHub Integration (PRD §11): connects via a GitHub App install, never
 * a personal OAuth token, so access is installation-scoped and revocable.
 */
export default async function GithubPage() {
  const trpc = await getServerTrpc();
  const repos = await trpc.github.listConnectedRepos();

  return (
    <VStack gap={6}>
      <HStack justify="between" align="center">
        <VStack gap={1}>
          <Heading level={1}>GitHub Integration</Heading>
          <Text type="body" color="secondary">
            Connect a repository to track pull requests and enable AI code review.
          </Text>
        </VStack>
        <ConnectGithubButton />
      </HStack>

      {repos.length === 0 ? (
        <EmptyState
          title="No repositories connected"
          description="Install the ShipFlow GitHub App and pick a repository to connect."
        />
      ) : (
        <VStack gap={2}>
          {repos.map(repo => (
            <Card key={repo.id} variant="default" style={{padding: 16}}>
              <HStack justify="between" align="center">
                <VStack gap={0}>
                  <Text type="label" weight="bold">{repo.owner}/{repo.name}</Text>
                  <Text type="supporting" color="secondary">Default branch: {repo.defaultBranch}</Text>
                </VStack>
                <Badge label="Connected" variant="success" />
              </HStack>
            </Card>
          ))}
        </VStack>
      )}
    </VStack>
  );
}
