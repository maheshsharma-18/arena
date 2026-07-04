import {VStack} from '@astryxdesign/core/VStack';
import {HStack} from '@astryxdesign/core/HStack';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Card} from '@astryxdesign/core/Card';
import {Badge} from '@astryxdesign/core/Badge';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {getServerTrpc} from '@/lib/trpc-server';

/** Cross-project review history (PRD §4): every AI review run across the org, most recent first. */
export default async function ReviewHistoryPage() {
  const trpc = await getServerTrpc();
  const reviews = await trpc.review.listRecentForOrg();

  return (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={1}>Review History</Heading>
        <Text type="body" color="secondary">Every AI review run across all your connected repositories.</Text>
      </VStack>

      {reviews.length === 0 ? (
        <EmptyState title="No reviews yet" description="Connect a repository and open a pull request to see AI reviews here." />
      ) : (
        <VStack gap={2}>
          {reviews.map(({run, pr, repo}) => (
            <Card key={run.id} variant="default" style={{padding: 16}}>
              <HStack justify="between" align="center">
                <VStack gap={0}>
                  <Text type="label" weight="bold">{repo.owner}/{repo.name} · #{pr.number}</Text>
                  <Text type="supporting" color="secondary">{new Date(run.createdAt).toLocaleString()}</Text>
                </VStack>
                <Badge
                  label={run.verdict === 'ready' ? 'Ready' : run.verdict === 'changes_requested' ? 'Changes requested' : run.status}
                  variant={run.verdict === 'ready' ? 'success' : run.verdict === 'changes_requested' ? 'error' : 'neutral'}
                />
              </HStack>
            </Card>
          ))}
        </VStack>
      )}
    </VStack>
  );
}
