'use server';
/**
 * @fileOverview Analyzes a note's content to generate a title, summary, action items, and corrected text.
 *
 * - analyzeNote - A function that handles the note analysis process.
 * - AnalyzeNoteInput - The input type for the analyzeNote function.
 * - AnalyzeNoteOutput - The return type for the analyzeNote function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AnalyzeNoteInputSchema = z.object({
  noteContent: z.string().describe('The text content of the note to analyze.'),
});
export type AnalyzeNoteInput = z.infer<typeof AnalyzeNoteInputSchema>;

const AnalyzeNoteOutputSchema = z.object({
  title: z.string().describe('A relevant and concise title for the note.'),
  summary: z.string().describe('A brief summary of the note content.'),
  actionItems: z.array(z.string()).describe('A list of action items or tasks extracted from the note.'),
  correctedText: z.string().describe('The original note content with grammar and spelling mistakes corrected.'),
});
export type AnalyzeNoteOutput = z.infer<typeof AnalyzeNoteOutputSchema>;


export async function analyzeNote(input: AnalyzeNoteInput): Promise<AnalyzeNoteOutput> {
    return analyzeNoteFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeNotePrompt',
  input: { schema: AnalyzeNoteInputSchema },
  output: { schema: AnalyzeNoteOutputSchema },
  prompt: `You are an expert assistant. Your task is to analyze the following note content.

Based on the text provided, you must:
1.  Generate a relevant and concise title for the note.
2.  Provide a brief summary of the key points.
3.  Extract any potential action items, tasks, or follow-ups. If there are no action items, return an empty array.
4.  Correct any spelling or grammar mistakes in the original text and provide the fully corrected version.

Analyze the following note:
---
{{{noteContent}}}
---
`,
});

const analyzeNoteFlow = ai.defineFlow(
  {
    name: 'analyzeNoteFlow',
    inputSchema: AnalyzeNoteInputSchema,
    outputSchema: AnalyzeNoteOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
