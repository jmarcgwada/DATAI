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

export type AnalyzeNoteTask = 'title' | 'correct' | 'summarize' | 'describe' | 'save';

const AnalyzeNoteInputSchema = z.object({
  noteContent: z.string().describe('The text content of the note to analyze.'),
  tasks: z.array(z.string()).describe("A list of tasks to perform: 'title', 'correct', 'summarize', 'describe'"),
  baseText: z.string().optional().describe('The base text to use for summarization/description, usually the corrected text.'),
});
export type AnalyzeNoteInput = z.infer<typeof AnalyzeNoteInputSchema>;

const AnalyzeNoteOutputSchema = z.object({
  title: z.string().optional().describe('A relevant and concise title for the note.'),
  conciseSummary: z.string().optional().describe('A brief and concise summary of the note content (1-2 sentences).'),
  detailedDescription: z.string().optional().describe('A detailed, structured description of the note content, using Markdown for formatting (like bullet points or bold text). This should elaborate on the key points.'),
  correctedText: z.string().optional().describe('The original note content with grammar and spelling mistakes corrected.'),
});
export type AnalyzeNoteOutput = z.infer<typeof AnalyzeNoteOutputSchema>;


export async function analyzeNote(input: AnalyzeNoteInput): Promise<Partial<AnalyzeNoteOutput>> {
    return analyzeNoteFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeNotePrompt',
  input: { schema: AnalyzeNoteInputSchema },
  output: { schema: AnalyzeNoteOutputSchema },
  prompt: `You are an expert assistant. Your task is to analyze the following note content based on the requested tasks.
The text to analyze is:
---
{{{noteContent}}}
---

{{#if (contains tasks "correct")}}
You must correct any spelling or grammar mistakes in the original text and provide the fully corrected version in the 'correctedText' field.
{{/if}}

{{#if (contains tasks "title")}}
You must generate a relevant and concise title for the note.
Base text for analysis:
---
{{{baseText}}}
---
Fill the 'title' field.
{{/if}}


{{#if (contains tasks "summarize")}}
You must generate a brief summary (1-2 sentences).
Base text for analysis:
---
{{{baseText}}}
---
Fill the 'conciseSummary' field.
{{/if}}

{{#if (contains tasks "describe")}}
You must generate a detailed, structured description of the note. Use Markdown for clarity (e.g., bullet points, bold text) to elaborate on the key points.
Use the corrected text if provided as a base for better accuracy.
Base text for analysis:
---
{{{baseText}}}
---
Fill the 'detailedDescription' field.
{{/if}}
`,
});

// Helper function for handlebars must be registered inside the flow
const contains = function (array: any[] | undefined, value: any, options: any) {
  if (array && array.includes(value)) {
    return options.fn(this);
  }
};


const analyzeNoteFlow = ai.defineFlow(
  {
    name: 'analyzeNoteFlow',
    inputSchema: AnalyzeNoteInputSchema,
    outputSchema: z.record(z.any()),
  },
  async (input) => {
    // Register the helper function for handlebars before calling the prompt
    ai.handlebars.registerHelper('contains', contains);

    const { output } = await prompt(input);
    return output || {};
  }
);
