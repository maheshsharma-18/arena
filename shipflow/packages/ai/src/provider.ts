import {createOpenAI} from '@ai-sdk/openai';
import {createAnthropic} from '@ai-sdk/anthropic';
import {getEnv} from '@shipflow/config';

/**
 * Provider-agnostic model factory. Every AI SDK call in ShipFlow goes through
 * `getModel()` instead of importing a specific provider directly, so
 * switching AI_PROVIDER in .env is the only change needed to move between
 * OpenAI and Anthropic.
 */
export function getModel(purpose: 'chat' | 'structured' | 'review' = 'chat') {
  const env = getEnv();

  if (env.AI_PROVIDER === 'anthropic') {
    const anthropic = createAnthropic({apiKey: env.ANTHROPIC_API_KEY});
    const modelId = purpose === 'review' ? 'claude-sonnet-4-5' : 'claude-sonnet-4-5';
    return anthropic(modelId);
  }

  const openai = createOpenAI({apiKey: env.OPENAI_API_KEY});
  const modelId = purpose === 'review' ? 'gpt-4.1' : 'gpt-4.1-mini';
  return openai(modelId);
}
