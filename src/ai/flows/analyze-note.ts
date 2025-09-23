'use server';
/**
 * @fileOverview Analyzes a note's content to generate a title, summary, corrected text, and a detailed description.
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
  conciseSummary: z.string().describe('A brief and concise summary of the note content (1-2 sentences).'),
  detailedDescription: z.string().describe('A detailed, structured description of the note content, using Markdown for formatting (like bullet points or bold text). This should elaborate on the key points.'),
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
2.  Provide a brief and concise summary (1-2 sentences).
3.  Generate a detailed, structured description of the note. Use Markdown for clarity (e.g., bullet points, bold text) to elaborate on the key points.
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
