import {VStack} from '@astryxdesign/core/VStack';
import {HStack} from '@astryxdesign/core/HStack';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Card} from '@astryxdesign/core/Card';
import {Badge} from '@astryxdesign/core/Badge';
import {Avatar} from '@astryxdesign/core/Avatar';
import {getServerTrpc} from '@/lib/trpc-server';

export default async function OrgSettingsPage({params}: {params: Promise<{org: string}>}) {
  const {org} = await params;
  const trpc = await getServerTrpc();
  const [orgData, members] = await Promise.all([
    trpc.organization.get(),
    trpc.organization.listMembers(),
  ]);

  return (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={1}>Organization settings</Heading>
        <Text type="body" color="secondary">{orgData.name}</Text>
      </VStack>

      <Card variant="default" style={{padding: 20}}>
        <VStack gap={3}>
          <Text type="label" weight="bold">Members</Text>
          {members.map(member => (
            <HStack key={member.id} justify="between" align="center">
              <HStack gap={2} align="center">
                <Avatar name={member.user.name} size="small" />
                <VStack gap={0}>
                  <Text type="body">{member.user.name}</Text>
                  <Text type="supporting" color="secondary">{member.user.email}</Text>
                </VStack>
              </HStack>
              <Badge label={member.role} variant={member.role === 'owner' ? 'info' : 'neutral'} />
            </HStack>
          ))}
        </VStack>
      </Card>
    </VStack>
  );
}
