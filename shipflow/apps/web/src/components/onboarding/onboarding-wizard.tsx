'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Card} from '@astryxdesign/core/Card';
import {VStack} from '@astryxdesign/core/VStack';
import {HStack} from '@astryxdesign/core/HStack';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {SelectableCard} from '@astryxdesign/core/SelectableCard';
import {TextArea} from '@astryxdesign/core/TextArea';
import {trpc} from '@/lib/trpc-client';
import {readDraftPrompt, clearDraftPrompt} from '@/lib/draft-prompt';

type Role = 'founder' | 'eng_lead' | 'developer' | 'other';
type TeamSize = 'solo' | '2-10' | '11-50' | '50+';

const ROLE_OPTIONS: {value: Role; label: string; description: string}[] = [
  {value: 'founder', label: 'Founder / Product', description: 'I own what we build next.'},
  {value: 'eng_lead', label: 'Engineering lead', description: 'I plan and review the team\u2019s work.'},
  {value: 'developer', label: 'Developer', description: 'I write and ship the code.'},
  {value: 'other', label: 'Other', description: 'Something else entirely.'},
];

const TEAM_OPTIONS: {value: TeamSize; label: string}[] = [
  {value: 'solo', label: 'Just me'},
  {value: '2-10', label: '2–10 people'},
  {value: '11-50', label: '11–50 people'},
  {value: '50+', label: '50+ people'},
];

const TOTAL_STEPS = 3;

/**
 * PRD §5.3: four short questions (role, team size, description, GitHub —
 * GitHub connect lives in the workspace's github settings page instead of
 * blocking onboarding, since it's genuinely optional). Completing this
 * creates the user's first org/project/feature-request and routes them
 * straight into the chat where the AI agent starts the clarification loop.
 */
export function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<Role | null>(null);
  const [teamSize, setTeamSize] = useState<TeamSize | null>(null);
  const [description, setDescription] = useState(() => readDraftPrompt() ?? '');

  const completeOnboarding = trpc.user.completeOnboarding.useMutation({
    onSuccess: result => {
      clearDraftPrompt();
      router.push(`/workspace/${result.organizationId}/chat/${result.featureRequestId}`);
    },
  });

  function next() {
    setStep(s => Math.min(TOTAL_STEPS, s + 1));
  }

  function submit() {
    if (!role || !teamSize || description.trim().length < 3) return;
    completeOnboarding.mutate({rolePref: role, teamSizePref: teamSize, firstProjectDescription: description.trim()});
  }

  return (
    <Card variant="default" style={{padding: 32, width: 560}}>
      <VStack gap={6}>
        <ProgressBar label="Onboarding progress" value={step} max={TOTAL_STEPS} isLabelHidden />

        {step === 1 && (
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={2}>What best describes you?</Heading>
              <Text type="body" color="secondary">
                Helps us tailor the workspace to how you work.
              </Text>
            </VStack>
            <Grid columns={{minWidth: 220, max: 2}} gap={3}>
              {ROLE_OPTIONS.map(option => (
                <SelectableCard
                  key={option.value}
                  label={option.label}
                  isSelected={role === option.value}
                  onChange={() => setRole(option.value)}
                >
                  <VStack gap={1}>
                    <Text type="label" weight="bold">
                      {option.label}
                    </Text>
                    <Text type="supporting" color="secondary">
                      {option.description}
                    </Text>
                  </VStack>
                </SelectableCard>
              ))}
            </Grid>
            <HStack justify="end">
              <Button label="Continue" variant="primary" isDisabled={!role} onClick={next} />
            </HStack>
          </VStack>
        )}

        {step === 2 && (
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={2}>How big is your team?</Heading>
              <Text type="body" color="secondary">
                We'll set sensible defaults for seats and review credits.
              </Text>
            </VStack>
            <Grid columns={{minWidth: 220, max: 2}} gap={3}>
              {TEAM_OPTIONS.map(option => (
                <SelectableCard
                  key={option.value}
                  label={option.label}
                  isSelected={teamSize === option.value}
                  onChange={() => setTeamSize(option.value)}
                >
                  <Text type="label" weight="bold">
                    {option.label}
                  </Text>
                </SelectableCard>
              ))}
            </Grid>
            <HStack justify="between">
              <Button label="Back" variant="ghost" onClick={() => setStep(1)} />
              <Button label="Continue" variant="primary" isDisabled={!teamSize} onClick={next} />
            </HStack>
          </VStack>
        )}

        {step === 3 && (
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={2}>What are you building?</Heading>
              <Text type="body" color="secondary">
                One sentence is enough — this becomes your first feature request.
              </Text>
            </VStack>
            <TextArea
              label="What are you building?"
              isLabelHidden
              value={description}
              onChange={setDescription}
              placeholder="e.g. Add CSV export to the reports dashboard"
              rows={3}
              hasAutoFocus
            />
            <HStack justify="between">
              <Button label="Back" variant="ghost" onClick={() => setStep(2)} />
              <Button
                label="Enter your workspace"
                variant="primary"
                isLoading={completeOnboarding.isPending}
                isDisabled={description.trim().length < 3}
                onClick={submit}
              />
            </HStack>
          </VStack>
        )}
      </VStack>
    </Card>
  );
}
