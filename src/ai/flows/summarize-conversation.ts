'use server';

/**
 * @fileOverview Summarizes a long conversation text into a concise summary.
 *
 * - summarizeConversation - A function that handles the conversation summarization.
 * - SummarizeConversationInput - The input type for the function.
 * - SummarizeConversationOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SummarizeConversationInputSchema = z.object({
  conversationText: z
    .string()
    .describe('The full text of the conversation to be summarized.'),
});
export type SummarizeConversationInput = z.infer<typeof SummarizeConversationInputSchema>;

const SummarizeConversationOutputSchema = z.object({
  summary: z
    .string()
    .describe('A concise summary of the key points of the conversation, in French.'),
});
export type SummarizeConversationOutput = z.infer<typeof SummarizeConversationOutputSchema>;

export async function summarizeConversation(
  input: SummarizeConversationInput
): Promise<SummarizeConversationOutput> {
  return summarizeConversationFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeConversationPrompt',
  input: { schema: SummarizeConversationInputSchema },
  output: { schema: SummarizeConversationOutputSchema },
  prompt: `You are an expert in synthesizing information.
The following text is a conversation between several speakers.
Your task is to create a concise summary of the key information, decisions, and action items discussed.
The summary must be in French.

Conversation Text:
---
{{{conversationText}}}
---
`,
});

const summarizeConversationFlow = ai.defineFlow(
  {
    name: 'summarizeConversationFlow',
    inputSchema: SummarizeConversationInputSchema,
    outputSchema: SummarizeConversationOutputSchema,
  },
  async input => {
    const { output } = await prompt(input);
    return output!;
  }
);
