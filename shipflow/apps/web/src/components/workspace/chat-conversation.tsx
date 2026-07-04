'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {ChatLayout} from '@astryxdesign/core/Chat';
import {ChatMessageList} from '@astryxdesign/core/Chat';
import {ChatMessage} from '@astryxdesign/core/Chat';
import {ChatMessageBubble} from '@astryxdesign/core/Chat';
import {ChatComposer} from '@astryxdesign/core/Chat';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {trpc} from '@/lib/trpc-client';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  createdAt: string | Date;
}

interface ChatConversationProps {
  orgId: string;
  requestId: string;
  initialMessages: Message[];
  initialStatus: string;
}

/**
 * The feature-intake conversation (PRD §5.4 Phase 1 / §8 `chat` router).
 * Every user turn round-trips through `chat.sendMessage`, which decides
 * whether to ask another clarifying question, educate the user that the
 * capability already exists, or hand off to `generatePrdFromRequest`.
 */
export function ChatConversation({orgId, requestId, initialMessages, initialStatus}: ChatConversationProps) {
  const router = useRouter();
  const [messages, setMessages] = useState(initialMessages);
  const [status, setStatus] = useState(initialStatus);
  const [draft, setDraft] = useState('');

  const sendMessage = trpc.chat.sendMessage.useMutation({
    onMutate: async input => {
      setMessages(prev => [
        ...prev,
        {id: `optimistic-${Date.now()}`, role: 'user', content: input.content, createdAt: new Date()},
      ]);
    },
    onSuccess: result => {
      if (result.status === 'clarifying' && 'questions' in result) {
        setMessages(prev => [
          ...prev,
          {id: `assistant-${Date.now()}`, role: 'assistant', content: result.questions.join('\n'), createdAt: new Date()},
        ]);
      } else if (result.status === 'educated' && 'note' in result) {
        setMessages(prev => [
          ...prev,
          {id: `assistant-${Date.now()}`, role: 'assistant', content: result.note, createdAt: new Date()},
        ]);
      } else if (result.status === 'generating_prd') {
        setStatus('prd_ready');
        setMessages(prev => [
          ...prev,
          {id: `assistant-${Date.now()}`, role: 'assistant', content: 'Got it — generating your PRD now…', createdAt: new Date()},
        ]);
      }
    },
  });

  return (
    <ChatLayout
      density="balanced"
      composer={
        <ChatComposer
          value={draft}
          onChange={setDraft}
          isDisabled={sendMessage.isPending}
          onSubmit={text => {
            if (!text.trim()) return;
            sendMessage.mutate({featureRequestId: requestId, content: text.trim()});
            setDraft('');
          }}
          placeholder="Reply to the agent…"
        />
      }
    >
      {status === 'prd_ready' && (
        <Banner
          status="success"
          title="The PRD is ready"
          description={
            <Button label="View PRD" variant="ghost" size="sm" onClick={() => router.push(`/workspace/${orgId}/prd/${requestId}`)} />
          }
        />
      )}
      <ChatMessageList>
        {messages.map(message => {
          if (message.role === 'system' || message.role === 'tool') return null;
          return (
            <ChatMessage key={message.id} sender={message.role === 'user' ? 'user' : 'assistant'}>
              <ChatMessageBubble name={message.role === 'user' ? 'You' : 'ShipFlow Agent'}>
                {message.content}
              </ChatMessageBubble>
            </ChatMessage>
          );
        })}
      </ChatMessageList>
    </ChatLayout>
  );
}
