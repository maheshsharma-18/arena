import {generateObject, generateText, streamText, type CoreMessage} from 'ai';
import {getModel} from './provider';
import {
  clarifyingQuestionSchema,
  prdSchema,
  taskBreakdownSchema,
  codeReviewSchema,
  type ClarifyingQuestionResult,
  type PrdResult,
  type TaskBreakdownResult,
  type CodeReviewResult,
} from './schemas';
import {
  CLARIFY_SYSTEM_PROMPT,
  PRD_SYSTEM_PROMPT,
  TASK_BREAKDOWN_SYSTEM_PROMPT,
  CODE_REVIEW_SYSTEM_PROMPT,
} from './prompts';

/** Streams the intake chat conversation — used by the chat tRPC/route handler. */
export function streamChatResponse(messages: CoreMessage[]) {
  return streamText({
    model: getModel('chat'),
    system:
      'You are the ShipFlow intake agent talking directly with a product owner about a feature request. Be concise, ask one focused question at a time, and once you have enough context tell the user you are ready to generate a PRD.',
    messages,
  });
}

export async function analyzeClarity(transcript: string): Promise<ClarifyingQuestionResult> {
  const {object} = await generateObject({
    model: getModel('structured'),
    schema: clarifyingQuestionSchema,
    system: CLARIFY_SYSTEM_PROMPT,
    prompt: `Feature request conversation so far:\n\n${transcript}`,
  });
  return object;
}

export async function generatePrd(transcript: string): Promise<PrdResult> {
  const {object} = await generateObject({
    model: getModel('structured'),
    schema: prdSchema,
    system: PRD_SYSTEM_PROMPT,
    prompt: `Full feature request conversation:\n\n${transcript}\n\nWrite the PRD now.`,
  });
  return object;
}

export async function generateTasks(prd: PrdResult): Promise<TaskBreakdownResult> {
  const {object} = await generateObject({
    model: getModel('structured'),
    schema: taskBreakdownSchema,
    system: TASK_BREAKDOWN_SYSTEM_PROMPT,
    prompt: `PRD:\n\n${JSON.stringify(prd, null, 2)}\n\nBreak this into engineering tasks.`,
  });
  return object;
}

export interface ReviewInput {
  prd: PrdResult;
  prTitle: string;
  diff: string;
  changedFiles: string[];
}

export async function reviewPullRequest(input: ReviewInput): Promise<CodeReviewResult> {
  const {object} = await generateObject({
    model: getModel('review'),
    schema: codeReviewSchema,
    system: CODE_REVIEW_SYSTEM_PROMPT,
    prompt: `PRD this PR should satisfy:\n${JSON.stringify(input.prd, null, 2)}\n\nPull request title: ${input.prTitle}\nChanged files: ${input.changedFiles.join(', ')}\n\nDiff:\n${input.diff}`,
  });
  return object;
}

/** Non-streaming helper, used by the repository analysis workflow. */
export async function summarizeRepository(fileTreeAndReadme: string): Promise<string> {
  const {text} = await generateText({
    model: getModel('structured'),
    system: 'Summarize this repository in 4-6 sentences: primary language/framework, architecture pattern, and anything a reviewer should know before reviewing PRs against it.',
    prompt: fileTreeAndReadme,
  });
  return text;
}
