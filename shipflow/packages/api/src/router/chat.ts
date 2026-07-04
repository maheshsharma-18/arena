import {z} from 'zod';
import {router, orgProcedure} from '../trpc';
import {db, chatMessages, featureRequests, projects} from '@shipflow/db';
import {eq, asc, and} from 'drizzle-orm';
import {TRPCError} from '@trpc/server';
import {analyzeClarity} from '@shipflow/ai';
import {inngest} from '@shipflow/inngest';

/**
 * Feature-request intake chat. Streaming token-by-token generation happens
 * over a plain Next.js route (`/api/chat`, using `ai`'s `streamText().toDataStreamResponse()`)
 * for latency reasons; this router handles the structured, non-streaming
 * parts: persistence, listing, and deciding when to hand off to the
 * `generatePrdFromRequest` Inngest workflow.
 */
export const chatRouter = router({
  getMessages: orgProcedure.input(z.object({featureRequestId: z.string()})).query(async ({ctx, input}) => {
    const [request] = await db
      .select()
      .from(featureRequests)
      .innerJoin(projects, eq(projects.id, featureRequests.projectId))
      .where(and(eq(featureRequests.id, input.featureRequestId), eq(projects.organizationId, ctx.organizationId)));
    if (!request) throw new TRPCError({code: 'NOT_FOUND'});

    return db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.featureRequestId, input.featureRequestId))
      .orderBy(asc(chatMessages.createdAt));
  }),

  createFeatureRequest: orgProcedure
    .input(z.object({projectId: z.string(), message: z.string().min(1)}))
    .mutation(async ({ctx, input}) => {
      const [project] = await db
        .select()
        .from(projects)
        .where(and(eq(projects.id, input.projectId), eq(projects.organizationId, ctx.organizationId)));
      if (!project) throw new TRPCError({code: 'NOT_FOUND'});

      const [request] = await db
        .insert(featureRequests)
        .values({
          projectId: input.projectId,
          source: 'chat',
          title: input.message.slice(0, 80),
          rawInput: input.message,
          status: 'clarifying',
          createdBy: ctx.session.user.id,
        })
        .returning();

      await db.insert(chatMessages).values({featureRequestId: request!.id, role: 'user', content: input.message});

      return request;
    }),

  /** Appends a message, checks whether the AI now has enough context, and either asks again or triggers PRD generation. */
  sendMessage: orgProcedure
    .input(z.object({featureRequestId: z.string(), content: z.string().min(1)}))
    .mutation(async ({input}) => {
      await db.insert(chatMessages).values({featureRequestId: input.featureRequestId, role: 'user', content: input.content});

      const history = await db
        .select()
        .from(chatMessages)
        .where(eq(chatMessages.featureRequestId, input.featureRequestId))
        .orderBy(asc(chatMessages.createdAt));

      const transcript = history.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n');
      const clarity = await analyzeClarity(transcript);

      if (clarity.alreadyExists) {
        const note = clarity.educationalNote ?? 'This capability likely already exists in most modern SaaS products.';
        await db.insert(chatMessages).values({featureRequestId: input.featureRequestId, role: 'assistant', content: note});
        return {status: 'educated' as const, note};
      }

      if (clarity.needsClarification && clarity.questions.length > 0) {
        const question = clarity.questions.join('\n');
        await db.insert(chatMessages).values({featureRequestId: input.featureRequestId, role: 'assistant', content: question});
        return {status: 'clarifying' as const, questions: clarity.questions};
      }

      await db
        .update(featureRequests)
        .set({status: 'prd_ready', updatedAt: new Date()})
        .where(eq(featureRequests.id, input.featureRequestId));

      await db.insert(chatMessages).values({
        featureRequestId: input.featureRequestId,
        role: 'assistant',
        content: "Got it — I have enough context. Generating your PRD now...",
      });

      await inngest.send({name: 'feature-request/clarified', data: {featureRequestId: input.featureRequestId}});

      return {status: 'generating_prd' as const};
    }),
});
