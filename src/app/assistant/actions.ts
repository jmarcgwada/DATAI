'use server';

import { analyzeNote as analyzeNoteFlow } from '@/ai/flows/analyze-note';
import type { AnalyzeNoteInput, AnalyzeNoteOutput } from '@/ai/flows/analyze-note';


export async function analyzeNote(input: AnalyzeNoteInput): Promise<Partial<AnalyzeNoteOutput>> {
  if (!input.noteContent || input.noteContent.trim().length === 0) {
    throw new Error("Note content cannot be empty.");
  }
  if (!input.tasks || input.tasks.length === 0) {
    throw new Error("At least one task must be specified.");
  }
  
  try {
    const result = await analyzeNoteFlow(input);
    return result;
  } catch (e: any) {
    console.error(e);
    const errorMessage = e.message || 'Failed to analyze the note. The AI model might be unavailable or the input is invalid.';
    throw new Error(errorMessage);
  }
}
