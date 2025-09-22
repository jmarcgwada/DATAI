'use server';

import { analyzeNote as analyzeNoteFlow } from '@/ai/flows/analyze-note';
import type { AnalyzeNoteInput, AnalyzeNoteOutput } from '@/ai/flows/analyze-note';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';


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

export async function saveNote(noteContent: string): Promise<string> {
  if (!noteContent || noteContent.trim().length === 0) {
    throw new Error("Note content cannot be empty.");
  }
  try {
    // For now, we save the raw content as a new 'conversation'
    const docRef = await addDoc(collection(db, 'conversations'), {
        name: `Note du ${new Date().toLocaleDateString('fr-FR')}`,
        createdAt: serverTimestamp(),
        rawContent: noteContent, // We can store the raw text, or individual messages if we parse it
    });
    return docRef.id;
  } catch (e) {
    console.error("Error adding document: ", e);
    throw new Error('Failed to save the note to the database.');
  }
}
