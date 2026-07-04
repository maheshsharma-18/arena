import {notFound} from 'next/navigation';
import {VStack} from '@astryxdesign/core/VStack';
import {HStack} from '@astryxdesign/core/HStack';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Card} from '@astryxdesign/core/Card';
import {Link as AstryxLink} from '@astryxdesign/core/Link';
import {db, repositories, pullRequests} from '@shipflow/db';
import {eq, and} from 'drizzle-orm';
import {getServerTrpc} from '@/lib/trpc-server';
import {ReReviewButton} from '@/components/workspace/re-review-button';

const SEVERITY_VARIANT = {blocking: 'error', non_blocking: 'warning'} as const;

export default async function PullRequestReviewPage({
  params,
}: {
  params: Promise<{org: string; repo: string; n: string}>;
}) {
  const {repo: repoParam, n} = await params;
  const [owner, name] = repoParam.split('~');
  const number = Number(n);

  const [repo] = await db.select().from(repositories).where(and(eq(repositories.owner, owner ?? ''), eq(repositories.name, name ?? '')));
  if (!repo) notFound();

  const [pr] = await db.select().from(pullRequests).where(and(eq(pullRequests.repositoryId, repo.id), eq(pullRequests.number, number)));
  if (!pr) notFound();

  const trpc = await getServerTrpc();
  const reviews = await trpc.review.listByPullRequest({pullRequestId: pr.id});

  return (
    <VStack gap={6}>
      <HStack justify="between" align="center">
        <VStack gap={1}>
          <Heading level={1}>
            {pr.title} <Text type="supporting" color="secondary">#{pr.number}</Text>
          </Heading>
          <AstryxLink href={pr.htmlUrl} target="_blank" rel="noopener noreferrer">
            View on GitHub
          </AstryxLink>
        </VStack>
        <ReReviewButton pullRequestId={pr.id} />
      </HStack>

      {reviews.length === 0 ? (
        <Text type="body" color="secondary">No reviews yet — one will run automatically when the PR is opened.</Text>
      ) : (
        <VStack gap={4}>
          {reviews.map(review => (
            <Card key={review.id} variant="default" style={{padding: 20}}>
              <VStack gap={3}>
                <HStack justify="between" align="center">
                  <Text type="label" weight="bold">
                    {review.trigger === 'initial' ? 'Initial review' : 'Re-review'}
                  </Text>
                  <Badge
                    label={review.verdict === 'ready' ? 'Ready' : review.verdict === 'changes_requested' ? 'Changes requested' : review.status}
                    variant={review.verdict === 'ready' ? 'success' : review.verdict === 'changes_requested' ? 'error' : 'neutral'}
                  />
                </HStack>
                {review.summary && <Text type="body" color="secondary">{review.summary}</Text>}
                {review.issues.length > 0 && (
                  <VStack gap={2}>
                    {review.issues.map(issue => (
                      <Card key={issue.id} variant="muted" style={{padding: 12}}>
                        <VStack gap={1}>
                          <HStack justify="between" align="center">
                            <Text type="label" weight="bold">{issue.title}</Text>
                            <Badge label={issue.severity.replace('_', '-')} variant={SEVERITY_VARIANT[issue.severity]} />
                          </HStack>
                          <Text type="supporting" color="secondary">{issue.explanation}</Text>
                          {issue.suggestedFix && (
                            <Text type="supporting">Suggested fix: {issue.suggestedFix}</Text>
                          )}
                        </VStack>
                      </Card>
                    ))}
                  </VStack>
                )}
              </VStack>
            </Card>
          ))}
        </VStack>
      )}
    </VStack>
  );
}
