import {ChatConversation} from '@/components/workspace/chat-conversation';
import {getServerTrpc} from '@/lib/trpc-server';
import {notFound} from 'next/navigation';

export default async function ChatConversationPage({
  params,
}: {
  params: Promise<{org: string; requestId: string}>;
}) {
  const {org, requestId} = await params;
  const trpc = await getServerTrpc();
  const [request, messages] = await Promise.all([
    trpc.featureRequest.get({id: requestId}).catch(() => null),
    trpc.chat.getMessages({featureRequestId: requestId}).catch(() => []),
  ]);

  if (!request) {
    notFound();
  }

  return <ChatConversation orgId={org} requestId={requestId} initialMessages={messages} initialStatus={request.status} />;
}
