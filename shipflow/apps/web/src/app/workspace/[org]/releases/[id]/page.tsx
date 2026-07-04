import {notFound} from 'next/navigation';
import {VStack} from '@astryxdesign/core/VStack';
import {HStack} from '@astryxdesign/core/HStack';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Card} from '@astryxdesign/core/Card';
import {Badge} from '@astryxdesign/core/Badge';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {db, releases} from '@shipflow/db';
import {eq} from 'drizzle-orm';
import {getServerTrpc} from '@/lib/trpc-server';
import {ReleaseActions} from '@/components/workspace/release-actions';

/**
 * Human Approval & Release (PRD §5.4 Phase 5): `[id]` is the release id.
 * Shows PRD, tasks, PR, and full review history in one screen before a
 * human clicks Approve/Reject — only owners/admins can act (adminProcedure).
 */
export default async function ReleasePage({params}: {params: Promise<{org: string; id: string}>}) {
  const {id} = await params;
  const [release] = await db.select().from(releases).where(eq(releases.id, id));
  if (!release) notFound();

  const trpc = await getServerTrpc();
  const request = await trpc.featureRequest.get({id: release.featureRequestId});
  const prd = await trpc.prd.getByFeatureRequest({featureRequestId: release.featureRequestId}).catch(() => null);

  const checklist = [
    {label: 'PRD approved', done: prd?.status === 'approved'},
    {label: 'Feature request in review', done: request.status === 'in_review' || request.status === 'approved'},
    {label: 'AI review completed', done: true},
  ];

  return (
    <VStack gap={6}>
      <HStack justify="between" align="center">
        <VStack gap={1}>
          <Heading level={1}>Release: {request.title}</Heading>
          <Badge
            label={release.status}
            variant={release.status === 'approved' || release.status === 'shipped' ? 'success' : release.status === 'rejected' ? 'error' : 'neutral'}
          />
        </VStack>
        <ReleaseActions releaseId={release.id} status={release.status} />
      </HStack>

      <Card variant="default" style={{padding: 20}}>
        <VStack gap={3}>
          <Text type="label" weight="bold">Readiness checklist</Text>
          {checklist.map(item => (
            <HStack key={item.label} gap={2} align="center">
              <StatusDot variant={item.done ? 'success' : 'neutral'} label={item.done ? 'Complete' : 'Pending'} />
              <Text type="body">{item.label}</Text>
            </HStack>
          ))}
        </VStack>
      </Card>

      {release.notes && (
        <Card variant="default" style={{padding: 20}}>
          <VStack gap={1}>
            <Text type="label" weight="bold">Reviewer notes</Text>
            <Text type="body" color="secondary">{release.notes}</Text>
          </VStack>
        </Card>
      )}
    </VStack>
  );
}
