'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {ChatComposer} from '@astryxdesign/core/Chat';
import {Card} from '@astryxdesign/core/Card';
import {VStack} from '@astryxdesign/core/VStack';
import {Text} from '@astryxdesign/core/Text';
import {trpc} from '@/lib/trpc-client';

export function NewChatComposer({orgId, projectId}: {orgId: string; projectId: string}) {
  const router = useRouter();
  const [value, setValue] = useState('');
  const createRequest = trpc.chat.createFeatureRequest.useMutation({
    onSuccess: request => router.push(`/workspace/${orgId}/chat/${request!.id}`),
  });

  return (
    <Card variant="default" style={{padding: 16}}>
      <VStack gap={2}>
        <Text type="label" weight="bold">Start a new feature request</Text>
        <ChatComposer
          value={value}
          onChange={setValue}
          onSubmit={text => {
            if (!text.trim()) return;
            createRequest.mutate({projectId, message: text.trim()});
            setValue('');
          }}
          placeholder="Describe a feature you want to ship…"
          isDisabled={createRequest.isPending}
        />
      </VStack>
    </Card>
  );
}
