import Link from 'next/link';
import {VStack} from '@astryxdesign/core/VStack';
import {HStack} from '@astryxdesign/core/HStack';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {EmptyState} from '@astryxdesign/core/EmptyState';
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

export default async function FeatureRequestsPage({params}: {params: Promise<{org: string}>}) {
  const {org} = await params;
  const trpc = await getServerTrpc();
  const projects = await trpc.project.list();
  const requestsByProject = await Promise.all(projects.map(p => trpc.featureRequest.listByProject({projectId: p.id})));
  const requests = requestsByProject.flat();

  return (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={1}>Feature Requests</Heading>
        <Text type="body" color="secondary">Every request, wherever it came from, tracked through the full delivery loop.</Text>
      </VStack>

      {requests.length === 0 ? (
        <EmptyState title="No feature requests yet" description="Start a conversation in Chat to create your first one." />
      ) : (
        <VStack gap={2}>
          {requests.map(request => (
            <Link key={request.id} href={`/workspace/${org}/requests/${request.id}`}>
              <Card variant="default" style={{padding: 16}}>
                <HStack justify="between" align="center">
                  <VStack gap={0}>
                    <Text type="label" weight="bold">{request.title}</Text>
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
  );
}
