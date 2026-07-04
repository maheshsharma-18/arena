'use client';

import {useState} from 'react';
import {VStack} from '@astryxdesign/core/VStack';
import {HStack} from '@astryxdesign/core/HStack';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Card} from '@astryxdesign/core/Card';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {TextArea} from '@astryxdesign/core/TextArea';
import {useToast} from '@astryxdesign/core/Toast';
import {trpc} from '@/lib/trpc-client';

type PrdData = {
  id: string;
  problemStatement: string;
  goals: string[];
  nonGoals: string[];
  userStories: string[];
  acceptanceCriteria: string[];
  edgeCases: string[];
  successMetrics: string[];
  status: 'draft' | 'approved';
  featureRequestId: string;
};

const SECTIONS: {key: keyof PrdData; label: string; isList: boolean}[] = [
  {key: 'problemStatement', label: 'Problem statement', isList: false},
  {key: 'goals', label: 'Goals', isList: true},
  {key: 'nonGoals', label: 'Non-goals', isList: true},
  {key: 'userStories', label: 'User stories', isList: true},
  {key: 'acceptanceCriteria', label: 'Acceptance criteria', isList: true},
  {key: 'edgeCases', label: 'Edge cases', isList: true},
  {key: 'successMetrics', label: 'Success metrics', isList: true},
];

/** PRD editor/viewer (PRD §4, §8 `prd` router). Approving triggers task generation (Inngest `generateTasksFromPrd`). */
export function PrdEditor({orgId, prd}: {orgId: string; prd: PrdData}) {
  const [local, setLocal] = useState(prd);
  const toast = useToast();

  const update = trpc.prd.update.useMutation({onSuccess: () => toast({body: 'PRD saved', type: 'info'})});
  const approve = trpc.prd.approve.useMutation();

  function setField(key: keyof PrdData, value: string) {
    if (key === 'problemStatement') {
      setLocal(prev => ({...prev, problemStatement: value}));
    } else {
      setLocal(prev => ({...prev, [key]: value.split('\n').filter(Boolean)}));
    }
  }

  function saveAll() {
    update.mutate({
      id: local.id,
      problemStatement: local.problemStatement,
      goals: local.goals,
      nonGoals: local.nonGoals,
      userStories: local.userStories,
      acceptanceCriteria: local.acceptanceCriteria,
      edgeCases: local.edgeCases,
      successMetrics: local.successMetrics,
    });
  }

  return (
    <VStack gap={6}>
      <HStack justify="between" align="center">
        <VStack gap={1}>
          <Heading level={1}>Product Requirements Document</Heading>
          <Badge label={local.status} variant={local.status === 'approved' ? 'success' : 'neutral'} />
        </VStack>
        <HStack gap={2}>
          <Button label="Save" variant="secondary" isLoading={update.isPending} onClick={saveAll} />
          <Button
            label={local.status === 'approved' ? 'Approved' : 'Approve PRD'}
            variant="primary"
            isDisabled={local.status === 'approved'}
            isLoading={approve.isPending}
            onClick={() => {
              approve.mutate({id: local.id});
              setLocal(prev => ({...prev, status: 'approved'}));
            }}
          />
        </HStack>
      </HStack>

      {SECTIONS.map(section => (
        <Card key={String(section.key)} variant="default" style={{padding: 20}}>
          <VStack gap={2}>
            <Text type="label" weight="bold">{section.label}</Text>
            <TextArea
              label={section.label}
              isLabelHidden
              value={section.isList ? (local[section.key] as string[]).join('\n') : (local[section.key] as string)}
              onChange={value => setField(section.key, value)}
              rows={section.isList ? 4 : 3}
              description={section.isList ? 'One item per line.' : undefined}
            />
          </VStack>
        </Card>
      ))}
    </VStack>
  );
}
