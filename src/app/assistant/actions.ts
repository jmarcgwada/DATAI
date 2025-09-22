'use server';

import { analyzeNote as analyzeNoteFlow } from '@/ai/flows/analyze-note';
import type { AnalyzeNoteInput, AnalyzeNoteOutput } from '@/ai/flows/analyze-note';

export async function analyzeNote(noteContent: string): Promise<AnalyzeNoteOutput> {
  if (!noteContent || noteContent.trim().length === 0) {
    throw new Error("Note content cannot be empty.");
  }
  try {
    const result = await analyzeNoteFlow({ noteContent });
    return result;
  } catch (e) {
    console.error(e);
    throw new Error('Failed to analyze the note. The AI model might be unavailable or the input is invalid.');
  }
}
