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

// This is now a placeholder as saving is handled client-side with localStorage.
// The function is kept to avoid breaking imports, but it does nothing.
export async function saveNote(noteContent: string): Promise<string> {
  if (!noteContent || noteContent.trim().length === 0) {
    throw new Error("Note content cannot be empty.");
  }
  // In a real app, you might want to log this or handle it differently.
  // For now, we'll just return a success-like message.
  console.log("saveNote was called, but persistence is handled by localStorage on the client.");
  return `local-save-${Date.now()}`;
}
