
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
    .describe('The text content from a file, representing one side of a conversation.'),
});
export type AnalyzeTextInput = z.infer<typeof AnalyzeTextInputSchema>;

const AnalyzeTextOutputSchema = z.object({
  analysis: z
    .string()
    .describe('A comprehensive analysis of the text content, in French.'),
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
The following text contains a series of messages from a single interlocutor (either a User or an AI) in a conversation about a Firebase project.
Your task is to analyze these messages and provide a detailed breakdown.
Your entire analysis and all output text MUST be in French.

Analyze the following aspects:
1.  **Project Goal & Functionality:** Based on the messages, what was the intended purpose of the project? Summarize the key features and how it was supposed to work. (In French)
2.  **Interlocutor's Primary Goal:** What was this person or AI specifically trying to achieve or convey during this conversation? (In French)
3.  **Message Summary:** Summarize the key points, questions, or responses contained in the provided text. (In French)
4.  **Errors and Misunderstandings:** If analyzing user prompts, were there any potential misunderstandings or unclear requests? If analyzing AI responses, were there any potential errors in the code or logic? (In French)
5.  **Prompt Improvement Suggestions:** If analyzing user prompts, how could the user have phrased their prompts better to get a more accurate or faster response? Provide specific examples of improved prompts. (In French)
6.  **Final Outcome:** Based on these messages, what was the likely outcome or final state of the task being discussed? (In French)

Provide the analysis in a clear, structured format using Markdown. The entire response must be in French.

Conversation Text from one Interlocutor:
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
