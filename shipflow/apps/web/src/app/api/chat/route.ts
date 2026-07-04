import {streamChatResponse} from '@shipflow/ai';
import type {CoreMessage} from 'ai';

export const runtime = 'nodejs';

/**
 * Plain streaming endpoint for the feature-intake chat UI (`useChat` from
 * `@ai-sdk/react`). Kept separate from the tRPC `chat` router because
 * token-by-token streaming over tRPC adds unnecessary complexity — this is
 * the standard AI SDK pattern. Persistence of the final message happens via
 * `chat.sendMessage` once the client has the full response.
 */
export async function POST(req: Request) {
  const {messages}: {messages: CoreMessage[]} = await req.json();
  const result = streamChatResponse(messages);
  return result.toTextStreamResponse();
}
