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
  title: z.string().optional().describe('A relevant and concise title for the note, in French.'),
  conciseSummary: z.string().optional().describe('A brief and concise summary of the note content (1-2 sentences), in French.'),
  detailedDescription: z.string().optional().describe('A detailed, structured description of the note content, using Markdown for formatting (like bullet points or bold text), in French. This should elaborate on the key points.'),
  correctedText: z.string().optional().describe('The original note content with grammar and spelling mistakes corrected. The language of the correction should match the source language.'),
});
export type AnalyzeNoteOutput = z.infer<typeof AnalyzeNoteOutputSchema>;


export async function analyzeNote(input: AnalyzeNoteInput): Promise<Partial<AnalyzeNoteOutput>> {
    return analyzeNoteFlow(input);
}


// Prompts spécialisés pour chaque tâche
const correctTextPrompt = ai.definePrompt({
  name: 'correctTextPrompt',
  input: { schema: z.object({ noteContent: z.string() }) },
  output: { schema: z.object({ correctedText: z.string() }) },
  prompt: `You are an expert assistant. Correct any spelling or grammar mistakes in the original text. The corrected text should be in the same language as the original text.
The text to correct is:
---
{{{noteContent}}}
---
`,
});

const generateTitlePrompt = ai.definePrompt({
  name: 'generateTitlePrompt',
  input: { schema: z.object({ baseText: z.string() }) },
  output: { schema: z.object({ title: z.string() }) },
  prompt: `You are an expert assistant. Generate a relevant and concise title in French for the following text.
Base text for analysis:
---
{{{baseText}}}
---
`,
});

const summarizeTextPrompt = ai.definePrompt({
  name: 'summarizeTextPrompt',
  input: { schema: z.object({ baseText: z.string() }) },
  output: { schema: z.object({ conciseSummary: z.string() }) },
  prompt: `You are an expert assistant. Generate a brief summary (1-2 sentences) in French for the following text.
Base text for analysis:
---
{{{baseText}}}
---
`,
});

const describeTextPrompt = ai.definePrompt({
  name: 'describeTextPrompt',
  input: { schema: z.object({ baseText: z.string() }) },
  output: { schema: z.object({ detailedDescription: z.string() }) },
  prompt: `You are an expert assistant. Generate a detailed, structured description in French for the following text. Use Markdown for clarity (e.g., bullet points, bold text) to elaborate on the key points.
Base text for analysis:
---
{{{baseText}}}
---
`,
});


const analyzeNoteFlow = ai.defineFlow(
  {
    name: 'analyzeNoteFlow',
    inputSchema: AnalyzeNoteInputSchema,
    outputSchema: z.record(z.any()),
  },
  async (input) => {
    const output: Partial<AnalyzeNoteOutput> = {};

    if (input.tasks.includes('correct')) {
      const { output: correctOutput } = await correctTextPrompt({ noteContent: input.noteContent });
      if (correctOutput) output.correctedText = correctOutput.correctedText;
    }

    // Use corrected text if available, otherwise use original content
    const baseText = input.baseText || input.noteContent;

    if (input.tasks.includes('title')) {
      const { output: titleOutput } = await generateTitlePrompt({ baseText });
      if (titleOutput) output.title = titleOutput.title;
    }

    if (input.tasks.includes('summarize')) {
      const { output: summaryOutput } = await summarizeTextPrompt({ baseText });
      if (summaryOutput) output.conciseSummary = summaryOutput.conciseSummary;
    }

    if (input.tasks.includes('describe')) {
      const { output: describeOutput } = await describeTextPrompt({ baseText });
      if (describeOutput) output.detailedDescription = describeOutput.detailedDescription;
    }
    
    return output;
  }
);
