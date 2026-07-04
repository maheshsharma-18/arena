import Link from 'next/link';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Divider} from '@astryxdesign/core/Divider';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Section} from '@astryxdesign/core/Section';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {HeroPromptBox} from '@/components/marketing/hero-prompt-box';

const PHASES = [
  {title: 'Product Discovery', description: 'Describe a feature. The AI agent asks the right follow-up questions, or tells you it already exists.'},
  {title: 'Planning', description: 'A structured PRD becomes a reviewable, ordered set of engineering tasks on a Kanban board.'},
  {title: 'Development', description: 'Connect a GitHub repository. Your team or coding agents open a pull request against the PRD.'},
  {title: 'AI Review Loop', description: 'A QA agent reviews the diff against acceptance criteria, security, and performance — not just syntax.'},
  {title: 'Human Approval', description: 'A human reviewer sees the full history — PRD, tasks, PR, every review — before approving a release.'},
];

export default function LandingPage() {
  return (
    <VStack gap={0}>
      <HStack
        as="header"
        justify="between"
        align="center"
        style={{padding: '20px 32px', borderBottom: '1px solid var(--color-border)'}}
      >
        <Text type="label" weight="bold">
          ShipFlow AI
        </Text>
        <HStack gap={3} align="center">
          <Link href="/sign-in">
            <Button label="Sign in" variant="ghost" />
          </Link>
          <Link href="/sign-up">
            <Button label="Sign up" variant="primary" />
          </Link>
        </HStack>
      </HStack>

      {/* Hero — the prompt box is the product, per PRD §5.1 */}
      <Section variant="muted" style={{paddingBlock: 96}}>
        <VStack gap={6} align="center" style={{maxWidth: 720, marginInline: 'auto', textAlign: 'center'}}>
          <Badge label="From idea to shipped feature" variant="neutral" />
          <Heading level={1} type="display-1">
            Describe a feature. Ship it, reviewed and approved.
          </Heading>
          <Text type="body" color="secondary" style={{fontSize: 18}}>
            ShipFlow AI turns a plain-English request into a PRD, engineering tasks, a
            reviewed pull request, and a human-approved release — one connected workflow.
          </Text>
          <HeroPromptBox />
        </VStack>
      </Section>

      <Divider />

      {/* The core loop */}
      <Section style={{paddingBlock: 80}}>
        <VStack gap={10} style={{maxWidth: 1080, marginInline: 'auto'}}>
          <VStack gap={2} align="center" style={{textAlign: 'center'}}>
            <Heading level={2}>Request → PRD → Tasks → Code → AI Review → Ship</Heading>
            <Text type="body" color="secondary">
              One connected loop instead of five disconnected tools.
            </Text>
          </VStack>

          <Grid columns={{minWidth: 200, max: 5}} gap={4}>
            {PHASES.map((phase, i) => (
              <Card key={phase.title} variant="default" style={{padding: 20}}>
                <VStack gap={2}>
                  <Text type="supporting" color="secondary" weight="bold">
                    {String(i + 1).padStart(2, '0')}
                  </Text>
                  <Text type="label" weight="bold">
                    {phase.title}
                  </Text>
                  <Text type="supporting" color="secondary">
                    {phase.description}
                  </Text>
                </VStack>
              </Card>
            ))}
          </Grid>
        </VStack>
      </Section>

      <Divider />

      {/* Why ShipFlow */}
      <Section variant="muted" style={{paddingBlock: 80}}>
        <Grid columns={{minWidth: 260, max: 3}} gap={6} style={{maxWidth: 1080, marginInline: 'auto'}}>
          <VStack gap={2}>
            <Heading level={3}>Not just a linter</Heading>
            <Text type="body" color="secondary">
              The AI reviewer checks your pull request against the PRD's acceptance
              criteria and edge cases — the same way a senior engineer would.
            </Text>
          </VStack>
          <VStack gap={2}>
            <Heading level={3}>Real GitHub integration</Heading>
            <Text type="body" color="secondary">
              Connect a repository once. Every pull request, diff, and review is fetched
              live — nothing is ever hardcoded or faked.
            </Text>
          </VStack>
          <VStack gap={2}>
            <Heading level={3}>Humans ship, always</Heading>
            <Text type="body" color="secondary">
              AI accelerates every phase, but only a human reviewer can approve the
              final release. You stay in control.
            </Text>
          </VStack>
        </Grid>
      </Section>

      <Section style={{paddingBlock: 64}}>
        <VStack gap={4} align="center" style={{textAlign: 'center'}}>
          <Heading level={2}>Try it — type your first feature request above.</Heading>
          <Link href="/sign-up">
            <Button label="Get started for free" variant="primary" size="lg" />
          </Link>
        </VStack>
      </Section>

      <Divider />
      <HStack as="footer" justify="between" style={{padding: '24px 32px'}}>
        <Text type="supporting" color="secondary">
          © {new Date().getFullYear()} ShipFlow AI
        </Text>
        <HStack gap={4}>
          <Link href="/sign-in">
            <Text type="supporting" color="secondary">Sign in</Text>
          </Link>
        </HStack>
      </HStack>
    </VStack>
  );
}
