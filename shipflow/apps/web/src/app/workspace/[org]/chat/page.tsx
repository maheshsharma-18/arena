import Link from 'next/link';
import {VStack} from '@astryxdesign/core/VStack';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Button} from '@astryxdesign/core/Button';
import {NewChatComposer} from '@/components/workspace/new-chat-composer';
import {getServerTrpc} from '@/lib/trpc-server';

/** Chat index: lists in-progress conversations, or starts a brand new feature request. */
export default async function ChatIndexPage({params}: {params: Promise<{org: string}>}) {
  const {org} = await params;
  const trpc = await getServerTrpc();
  const projects = await trpc.project.list();
  const requestsByProject = await Promise.all(projects.map(p => trpc.featureRequest.listByProject({projectId: p.id})));
  const requests = requestsByProject.flat().filter(r => r.status === 'clarifying' || r.status === 'prd_ready');

  return (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={1}>Chat</Heading>
        <Text type="body" color="secondary">
          Describe a feature request in plain English — the AI agent will ask what's missing.
        </Text>
      </VStack>

      {projects[0] && <NewChatComposer orgId={org} projectId={projects[0].id} />}

      {requests.length > 0 && (
        <VStack gap={2}>
          <Text type="label" weight="bold">Continue a conversation</Text>
          {requests.map(r => (
            <Link key={r.id} href={`/workspace/${org}/chat/${r.id}`}>
              <Text type="body">{r.title}</Text>
            </Link>
          ))}
        </VStack>
      )}

      {projects.length === 0 && (
        <EmptyState
          title="No project yet"
          description="Create a project first, then start a conversation."
          actions={
            <Link href={`/workspace/${org}/projects`}>
              <Button label="Go to projects" variant="primary" />
            </Link>
          }
        />
      )}
    </VStack>
  );
}
