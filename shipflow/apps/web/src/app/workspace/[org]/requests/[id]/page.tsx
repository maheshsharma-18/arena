import Link from 'next/link';
import {notFound} from 'next/navigation';
import {VStack} from '@astryxdesign/core/VStack';
import {HStack} from '@astryxdesign/core/HStack';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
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

export default async function FeatureRequestDetailPage({params}: {params: Promise<{org: string; id: string}>}) {
  const {org, id} = await params;
  const trpc = await getServerTrpc();
  const request = await trpc.featureRequest.get({id}).catch(() => null);
  if (!request) notFound();

  const prd = await trpc.prd.getByFeatureRequest({featureRequestId: id}).catch(() => null);

  return (
    <VStack gap={6}>
      <HStack justify="between" align="center">
        <VStack gap={1}>
          <Heading level={1}>{request.title}</Heading>
          <HStack gap={2} align="center">
            <Badge label={request.status.replace('_', ' ')} variant={STATUS_VARIANT[request.status] ?? 'neutral'} />
            <Text type="supporting" color="secondary">via {request.source}</Text>
          </HStack>
        </VStack>
        <Link href={`/workspace/${org}/chat/${id}`}>
          <Button label="Open conversation" variant="secondary" />
        </Link>
      </HStack>

      <Card variant="default" style={{padding: 20}}>
        <VStack gap={2}>
          <Text type="label" weight="bold">Original request</Text>
          <Text type="body" color="secondary">{request.rawInput}</Text>
        </VStack>
      </Card>

      {prd && (
        <Link href={`/workspace/${org}/prd/${id}`}>
          <Card variant="default" style={{padding: 20}}>
            <HStack justify="between" align="center">
              <VStack gap={1}>
                <Text type="label" weight="bold">Product Requirements Document</Text>
                <Text type="supporting" color="secondary">{prd.problemStatement}</Text>
              </VStack>
              <Badge label={prd.status} variant={prd.status === 'approved' ? 'success' : 'neutral'} />
            </HStack>
          </Card>
        </Link>
      )}
    </VStack>
  );
}
