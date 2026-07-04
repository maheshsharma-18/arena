import Link from 'next/link';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {HStack} from '@astryxdesign/core/HStack';
import {Badge} from '@astryxdesign/core/Badge';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Button} from '@astryxdesign/core/Button';
import {getServerTrpc} from '@/lib/trpc-server';

const STATUS_VARIANT: Record<string, 'neutral' | 'info' | 'success' | 'warning' | 'error'> = {
  clarifying: 'neutral',
  prd_ready: 'info',
  planning: 'info',
  in_dev: 'info',
  in_review: 'warning',
  fix_needed: 'error',
  approved: 'success',
  shipped: 'success',
  rejected: 'error',
};

export default async function DashboardPage({params}: {params: Promise<{org: string}>}) {
  const {org} = await params;
  const trpc = await getServerTrpc();
  const projects = await trpc.project.list();

  const requestsByProject = await Promise.all(
    projects.map(p => trpc.featureRequest.listByProject({projectId: p.id})),
  );
  const allRequests = requestsByProject.flat();

  return (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={1}>Dashboard</Heading>
        <Text type="body" color="secondary">
          An overview of everything moving through the delivery loop.
        </Text>
      </VStack>

      <Grid columns={{minWidth: 200, max: 4}} gap={4}>
        <Card variant="default" style={{padding: 20}}>
          <VStack gap={1}>
            <Text type="supporting" color="secondary">Projects</Text>
            <Heading level={2}>{projects.length}</Heading>
          </VStack>
        </Card>
        <Card variant="default" style={{padding: 20}}>
          <VStack gap={1}>
            <Text type="supporting" color="secondary">Feature requests</Text>
            <Heading level={2}>{allRequests.length}</Heading>
          </VStack>
        </Card>
        <Card variant="default" style={{padding: 20}}>
          <VStack gap={1}>
            <Text type="supporting" color="secondary">In review</Text>
            <Heading level={2}>{allRequests.filter(r => r.status === 'in_review').length}</Heading>
          </VStack>
        </Card>
        <Card variant="default" style={{padding: 20}}>
          <VStack gap={1}>
            <Text type="supporting" color="secondary">Shipped</Text>
            <Heading level={2}>{allRequests.filter(r => r.status === 'shipped').length}</Heading>
          </VStack>
        </Card>
      </Grid>

      <VStack gap={3}>
        <HStack justify="between" align="center">
          <Heading level={3}>Recent feature requests</Heading>
          <Link href={`/workspace/${org}/requests`}>
            <Button label="View all" variant="ghost" />
          </Link>
        </HStack>

        {allRequests.length === 0 ? (
          <EmptyState
            title="No feature requests yet"
            description="Start a conversation in Chat to create your first feature request."
            actions={
              <Link href={`/workspace/${org}/chat`}>
                <Button label="Start a conversation" variant="primary" />
              </Link>
            }
          />
        ) : (
          <VStack gap={2}>
            {allRequests.slice(0, 8).map(request => (
              <Link key={request.id} href={`/workspace/${org}/requests/${request.id}`}>
                <Card variant="default" style={{padding: 16}}>
                  <HStack justify="between" align="center">
                    <VStack gap={0}>
                      <Text type="label" weight="bold">
                        {request.title}
                      </Text>
                      <Text type="supporting" color="secondary">
                        {request.source} · {new Date(request.createdAt).toLocaleDateString()}
                      </Text>
                    </VStack>
                    <Badge label={request.status.replace('_', ' ')} variant={STATUS_VARIANT[request.status] ?? 'neutral'} />
                  </HStack>
                </Card>
              </Link>
            ))}
          </VStack>
        )}
      </VStack>
    </VStack>
  );
}
