import {inngest} from '../client';
import {db, chatMessages, prds, featureRequests} from '@shipflow/db';
import {eq, asc} from 'drizzle-orm';
import {generatePrd} from '@shipflow/ai';

/**
 * Phase 1 (Product Discovery) → generates a structured PRD once the intake
 * conversation is marked "clarified" (either the AI determined it has enough
 * context, or a human manually advanced the feature request).
 */
export const generatePrdFromRequest = inngest.createFunction(
  {id: 'generate-prd-from-request', retries: 2},
  {event: 'feature-request/clarified'},
  async ({event, step}) => {
    const {featureRequestId} = event.data;

    const transcript = await step.run('load-transcript', async () => {
      const messages = await db
        .select()
        .from(chatMessages)
        .where(eq(chatMessages.featureRequestId, featureRequestId))
        .orderBy(asc(chatMessages.createdAt));
      return messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n');
    });

    const prd = await step.run('generate-prd', async () => generatePrd(transcript));

    const prdRow = await step.run('persist-prd', async () => {
      const [row] = await db
        .insert(prds)
        .values({
          featureRequestId,
          problemStatement: prd.problemStatement,
          goals: prd.goals,
          nonGoals: prd.nonGoals,
          userStories: prd.userStories,
          acceptanceCriteria: prd.acceptanceCriteria,
          edgeCases: prd.edgeCases,
          successMetrics: prd.successMetrics,
          status: 'draft',
        })
        .returning();

      await db
        .update(featureRequests)
        .set({title: prd.title, status: 'prd_ready', updatedAt: new Date()})
        .where(eq(featureRequests.id, featureRequestId));

      return row;
    });

    return {prdId: prdRow!.id};
  },
);
