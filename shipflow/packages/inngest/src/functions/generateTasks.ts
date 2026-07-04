import {inngest} from '../client';
import {db, prds, tasks, featureRequests} from '@shipflow/db';
import {eq} from 'drizzle-orm';
import {generateTasks} from '@shipflow/ai';

/** Phase 2 (Planning) → converts an approved PRD into Kanban tasks. */
export const generateTasksFromPrd = inngest.createFunction(
  {id: 'generate-tasks-from-prd', retries: 2},
  {event: 'prd/approved'},
  async ({event, step}) => {
    const {prdId, featureRequestId} = event.data;

    const prdRow = await step.run('load-prd', async () => {
      const [row] = await db.select().from(prds).where(eq(prds.id, prdId));
      if (!row) throw new Error(`PRD ${prdId} not found`);
      return row;
    });

    const request = await step.run('load-request', async () => {
      const [row] = await db.select().from(featureRequests).where(eq(featureRequests.id, featureRequestId));
      if (!row) throw new Error(`Feature request ${featureRequestId} not found`);
      return row;
    });

    const breakdown = await step.run('generate-tasks', async () =>
      generateTasks({
        title: request.title,
        problemStatement: prdRow.problemStatement,
        goals: prdRow.goals as string[],
        nonGoals: prdRow.nonGoals as string[],
        userStories: prdRow.userStories as string[],
        acceptanceCriteria: prdRow.acceptanceCriteria as string[],
        edgeCases: prdRow.edgeCases as string[],
        successMetrics: prdRow.successMetrics as string[],
      }),
    );

    await step.run('persist-tasks', async () => {
      await db.insert(tasks).values(
        breakdown.tasks.map((t, i) => ({
          prdId,
          projectId: request.projectId,
          title: t.title,
          description: t.description,
          status: 'todo' as const,
          order: i,
        })),
      );
      await db
        .update(featureRequests)
        .set({status: 'planning', updatedAt: new Date()})
        .where(eq(featureRequests.id, featureRequestId));
    });

    return {taskCount: breakdown.tasks.length};
  },
);
