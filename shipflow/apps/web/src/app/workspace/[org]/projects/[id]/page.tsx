import Link from 'next/link';
import {notFound} from 'next/navigation';
import {VStack} from '@astryxdesign/core/VStack';
import {HStack} from '@astryxdesign/core/HStack';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Card} from '@astryxdesign/core/Card';
import {Button} from '@astryxdesign/core/Button';
import {getServerTrpc} from '@/lib/trpc-server';

export default async function ProjectDetailPage({params}: {params: Promise<{org: string; id: string}>}) {
  const {org, id} = await params;
  const trpc = await getServerTrpc();
  const project = await trpc.project.get({id}).catch(() => null);
  if (!project) notFound();

  const requests = await trpc.featureRequest.listByProject({projectId: id});

  return (
    <VStack gap={6}>
      <HStack justify="between" align="center">
        <VStack gap={1}>
          <Heading level={1}>{project.name}</Heading>
          <Text type="body" color="secondary">{project.description ?? 'No description yet.'}</Text>
        </VStack>
        <Link href={`/workspace/${org}/projects/${id}/tasks`}>
          <Button label="Open task board" variant="primary" />
        </Link>
      </HStack>

      <VStack gap={3}>
        <Heading level={3}>Feature requests in this project</Heading>
        {requests.length === 0 ? (
          <Text type="body" color="secondary">No feature requests yet.</Text>
        ) : (
          requests.map(request => (
            <Link key={request.id} href={`/workspace/${org}/requests/${request.id}`}>
              <Card variant="default" style={{padding: 16}}>
                <Text type="label" weight="bold">{request.title}</Text>
              </Card>
            </Link>
          ))
        )}
      </VStack>
    </VStack>
  );
}
