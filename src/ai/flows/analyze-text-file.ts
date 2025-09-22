
'use server';

/**
 * @fileOverview Analyzes the content of a text file.
 *
 * - analyzeText - A function that analyzes text content.
 * - AnalyzeTextInput - The input type for the analyzeText function.
 * - AnalyzeTextOutput - The return type for the analyzeText function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeTextInputSchema = z.object({
  textContent: z
    .string()
    .describe('The text content from a file.'),
});
export type AnalyzeTextInput = z.infer<typeof AnalyzeTextInputSchema>;

const AnalyzeTextOutputSchema = z.object({
  analysis: z
    .string()
    .describe('A comprehensive analysis of the text content.'),
});
export type AnalyzeTextOutput = z.infer<typeof AnalyzeTextOutputSchema>;

export async function analyzeText(
  input: AnalyzeTextInput
): Promise<AnalyzeTextOutput> {
  return analyzeTextFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeTextPrompt',
  input: {schema: AnalyzeTextInputSchema},
  output: {schema: AnalyzeTextOutputSchema},
  prompt: `You are an expert in prompt engineering and Firebase development.
The following text contains a conversation between a user and a Firebase AI assistant.
Your task is to analyze this conversation and provide a detailed breakdown.

Analyze the following aspects:
1.  **Project Goal & Functionality:** Based on the conversation, what was the intended purpose of the project? Summarize the key features and how it was supposed to work.
2.  **User's Primary Goal in Session:** What was the user specifically trying to achieve during this conversation?
3.  **Conversation Summary:** First, isolate and clearly distinguish the messages from the 'User' and the 'AI'. Then, summarize the key steps and actions taken in the conversation.
4.  **Errors and Misunderstandings:** Were there any errors in the code, or misunderstandings between the user and the AI? Point them out.
5.  **Prompt Improvement Suggestions:** How could the user have phrased their prompts better to get a more accurate or faster response? Provide specific examples of improved prompts.
6.  **Final Outcome:** What was the final state of the project or task? Was the user's goal accomplished?

Provide the analysis in a clear, structured format using Markdown.

Conversation Text:
{{{textContent}}}
`,
});

const analyzeTextFlow = ai.defineFlow(
  {
    name: 'analyzeTextFlow',
    inputSchema: AnalyzeTextInputSchema,
    outputSchema: AnalyzeTextOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
