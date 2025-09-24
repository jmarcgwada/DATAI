'use server';

/**
 * @fileOverview Generates a detailed project implementation prompt for Firebase Studio.
 *
 * - generateProjectPrompt - A function that generates a structured prompt.
 * - GenerateProjectPromptInput - The input type for the function.
 * - GenerateProjectPromptOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateProjectPromptInputSchema = z.object({
  analysisText: z
    .string()
    .describe('The analysis of the conversation to be used as a basis for the project prompt.'),
});
export type GenerateProjectPromptInput = z.infer<typeof GenerateProjectPromptInputSchema>;

const GenerateProjectPromptOutputSchema = z.object({
  prompt: z
    .string()
    .describe('A detailed and structured prompt for project implementation in Firebase Studio.'),
});
export type GenerateProjectPromptOutput = z.infer<typeof GenerateProjectPromptOutputSchema>;

export async function generateProjectPrompt(
  input: GenerateProjectPromptInput
): Promise<GenerateProjectPromptOutput> {
  return generateProjectPromptFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateProjectPrompt',
  input: { schema: GenerateProjectPromptInputSchema },
  output: { schema: GenerateProjectPromptOutputSchema },
  prompt: `You are an expert in Firebase Studio project creation.
Based on the following analysis of a conversation, generate a detailed and structured prompt to give to an AI to implement the project.

The prompt must be in French and include the following sections:
1.  **Project Title:** A concise and descriptive title.
2.  **Project Summary:** A brief overview of the project's purpose and main functionality.
3.  **Key Features:** A bulleted list of the essential features to be implemented.
4.  **Target Audience:** A description of the intended users.
5.  **Technical Stack:** Specify Next.js, React, ShadCN, Tailwind CSS, and Firebase.
6.  **Implementation Steps:** A clear, step-by-step guide for the AI to follow. Be specific about pages, components, and logic.

Make the prompt clear, actionable, and ready to be used in Firebase Studio.

Analysis Text:
---
{{{analysisText}}}
---
`,
});

const generateProjectPromptFlow = ai.defineFlow(
  {
    name: 'generateProjectPromptFlow',
    inputSchema: GenerateProjectPromptInputSchema,
    outputSchema: GenerateProjectPromptOutputSchema,
  },
  async input => {
    const { output } = await prompt(input);
    return output!;
  }
);
