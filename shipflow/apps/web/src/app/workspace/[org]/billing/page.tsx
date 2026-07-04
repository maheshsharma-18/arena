import {VStack} from '@astryxdesign/core/VStack';
import {HStack} from '@astryxdesign/core/HStack';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Card} from '@astryxdesign/core/Card';
import {Badge} from '@astryxdesign/core/Badge';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {getServerTrpc} from '@/lib/trpc-server';
import {UpgradeButton} from '@/components/workspace/upgrade-button';

export default async function BillingPage() {
  const trpc = await getServerTrpc();
  const [plans, usage] = await Promise.all([trpc.billing.getPlans(), trpc.billing.getUsage()]);

  return (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={1}>Billing</Heading>
        <Text type="body" color="secondary">Plans, usage, and AI review credits (PRD §10).</Text>
      </VStack>

      {usage && (
        <Card variant="default" style={{padding: 20}}>
          <VStack gap={3}>
            <HStack justify="between" align="center">
              <Text type="label" weight="bold">Current plan: {usage.planDefinition.name}</Text>
              <Badge label={usage.plan} variant="info" />
            </HStack>
            {usage.aiReviewCreditsRemaining !== null && (
              <VStack gap={1}>
                <Text type="supporting" color="secondary">
                  AI review credits remaining: {usage.aiReviewCreditsRemaining} / {usage.planDefinition.aiReviewCreditsPerMonth}
                </Text>
                <ProgressBar
                  label="AI review credits used"
                  isLabelHidden
                  value={(usage.planDefinition.aiReviewCreditsPerMonth ?? 1) - usage.aiReviewCreditsRemaining}
                  max={usage.planDefinition.aiReviewCreditsPerMonth ?? 1}
                />
              </VStack>
            )}
          </VStack>
        </Card>
      )}

      <Grid columns={{minWidth: 260, max: 3}} gap={4}>
        {plans.map(plan => (
          <Card key={plan.id} variant="default" style={{padding: 20}}>
            <VStack gap={3}>
              <VStack gap={1}>
                <Text type="label" weight="bold">{plan.name}</Text>
                <Heading level={2}>
                  {plan.priceInPaiseMonthly === 0 ? 'Free' : `₹${(plan.priceInPaiseMonthly / 100).toLocaleString('en-IN')}/mo`}
                </Heading>
              </VStack>
              <VStack gap={1}>
                {plan.features.map(feature => (
                  <Text key={feature} type="supporting" color="secondary">• {feature}</Text>
                ))}
              </VStack>
              {plan.id !== 'free' && usage?.plan !== plan.id && <UpgradeButton planId={plan.id as 'pro' | 'scale'} />}
              {usage?.plan === plan.id && <Badge label="Current plan" variant="success" />}
            </VStack>
          </Card>
        ))}
      </Grid>
    </VStack>
  );
}
