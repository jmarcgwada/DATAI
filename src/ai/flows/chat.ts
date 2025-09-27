'use server';
/**
 * @fileOverview A conversational chat flow that maintains history.
 *
 * - continueChat - A function that continues a conversation.
 */

import {ai} from '@/ai/genkit';
import {
  ChatMessageSchema,
  type ChatInput,
  ChatInputSchema,
  type ChatOutput,
  ChatOutputSchema,
} from '@/app/assistant/chat-types';

export async function continueChat(input: ChatInput): Promise<ChatOutput> {
  return chatFlow(input);
}

const chatFlow = ai.defineFlow(
  {
    name: 'chatFlow',
    inputSchema: ChatInputSchema,
    outputSchema: ChatOutputSchema,
  },
  async ({history, prompt}) => {
    const llmHistory = history.map(({role, content}) => ({
      role,
      content: [{text: content}],
    }));

    const {output} = await ai.generate({
      history: llmHistory,
      prompt: prompt,
    });

    return {
      content: output?.text ?? '',
    };
  }
);
