'use server';

import {
  continueChat as continueChatFlow,
} from '@/ai/flows/chat';
import type {ChatInput, ChatOutput} from './chat-types';


export async function continueChat(input: ChatInput): Promise<ChatOutput> {
  if (!input.prompt) {
    throw new Error('Prompt cannot be empty.');
  }
  try {
    const result = await continueChatFlow(input);
    return result;
  } catch (e: any) {
    console.error(e);
    throw new Error(
      'Failed to get a response from the AI. The model might be unavailable or the input is invalid.'
    );
  }
}
