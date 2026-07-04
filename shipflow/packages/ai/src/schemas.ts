import {z} from 'zod';

/**
 * Zod schemas used as the `schema` argument to `generateObject()` calls
 * throughout the AI package. Keeping them here (rather than inline) means
 * the Inngest functions, tRPC routers, and any future evals all share one
 * source of truth for the shape of AI output.
 */

export const clarifyingQuestionSchema = z.object({
  needsClarification: z
    .boolean()
    .describe('Whether the request is missing information needed to write a real PRD.'),
  alreadyExists: z
    .boolean()
    .describe('Whether this capability plausibly already exists in a typical SaaS product and the user should be educated instead of a new feature built.'),
  educationalNote: z
    .string()
    .optional()
    .describe('If alreadyExists is true, a short explanation of the likely existing solution.'),
  questions: z
    .array(z.string())
    .describe('Up to 3 concise follow-up questions to ask the requester. Empty if no clarification is needed.'),
});
export type ClarifyingQuestionResult = z.infer<typeof clarifyingQuestionSchema>;

export const prdSchema = z.object({
  title: z.string().describe('Short, specific feature title.'),
  problemStatement: z.string(),
  goals: z.array(z.string()).min(1),
  nonGoals: z.array(z.string()).min(1),
  userStories: z.array(z.string()).min(1),
  acceptanceCriteria: z.array(z.string()).min(1),
  edgeCases: z.array(z.string()).min(1),
  successMetrics: z.array(z.string()).min(1),
});
export type PrdResult = z.infer<typeof prdSchema>;

export const taskBreakdownSchema = z.object({
  tasks: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
      }),
    )
    .min(1)
    .describe('Ordered, actionable engineering tasks that fully implement the PRD.'),
});
export type TaskBreakdownResult = z.infer<typeof taskBreakdownSchema>;

export const reviewIssueSchema = z.object({
  severity: z.enum(['blocking', 'non_blocking']),
  category: z.enum(['prd_gap', 'security', 'performance', 'quality', 'edge_case']),
  filePath: z.string().nullable(),
  line: z.number().nullable(),
  title: z.string(),
  explanation: z.string().describe('Why this is an issue, referencing the specific PRD requirement or engineering concern it violates.'),
  suggestedFix: z.string().nullable(),
});

export const codeReviewSchema = z.object({
  summary: z.string().describe('A short overall assessment of whether this PR satisfies the PRD.'),
  verdict: z.enum(['ready', 'changes_requested']),
  issues: z.array(reviewIssueSchema),
});
export type CodeReviewResult = z.infer<typeof codeReviewSchema>;
