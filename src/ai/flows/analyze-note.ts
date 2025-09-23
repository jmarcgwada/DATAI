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
  // Add boolean flags for Handlebars
  doCorrect: z.boolean().optional(),
  doTitle: z.boolean().optional(),
  doSummarize: z.boolean().optional(),
  doDescribe: z.boolean().optional(),
});
export type AnalyzeNoteInput = z.infer<typeof AnalyzeNoteInputSchema>;

const AnalyzeNoteOutputSchema = z.object({
  title: z.string().optional().describe('A relevant and concise title for the note, in French.'),
  conciseSummary: z.string().optional().describe('A brief and concise summary of the note content (1-2 sentences), in French.'),
  detailedDescription: z.string().optional().describe('A detailed, structured description of the note content, using Markdown for formatting (like bullet points or bold text), in French. This should elaborate on the key points.'),
  correctedText: z.string().optional().describe('The original note content with grammar and spelling mistakes corrected. The language of the correction should match the source language.'),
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
All of your generated text output (title, summary, description) MUST be in French.

{{#if doCorrect}}
You must correct any spelling or grammar mistakes in the original text and provide the fully corrected version in the 'correctedText' field. The corrected text should be in the same language as the original text.
The text to correct is:
---
{{{noteContent}}}
---
{{/if}}

{{#if doTitle}}
You must generate a relevant and concise title for the note in French.
Base text for analysis:
---
{{{baseText}}}
---
Fill the 'title' field.
{{/if}}


{{#if doSummarize}}
You must generate a brief summary (1-2 sentences) in French.
Base text for analysis:
---
{{{baseText}}}
---
Fill the 'conciseSummary' field.
{{/if}}

{{#if doDescribe}}
You must generate a detailed, structured description of the note in French. Use Markdown for clarity (e.g., bullet points, bold text) to elaborate on the key points.
Use the corrected text if provided as a base for better accuracy.
Base text for analysis:
---
{{{baseText}}}
---
Fill the 'detailedDescription' field.
{{/if}}
`,
});

const analyzeNoteFlow = ai.defineFlow(
  {
    name: 'analyzeNoteFlow',
    inputSchema: AnalyzeNoteInputSchema,
    outputSchema: z.record(z.any()),
  },
  async (input) => {
    
    const flowInput = {
      ...input,
      doCorrect: input.tasks.includes('correct'),
      doTitle: input.tasks.includes('title'),
      doSummarize: input.tasks.includes('summarize'),
      doDescribe: input.tasks.includes('describe'),
    };

    const { output } = await prompt(flowInput);
    return output || {};
  }
);
