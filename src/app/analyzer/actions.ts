
'use server';

import { analyzeText as analyzeTextFlow } from '@/ai/flows/analyze-text-file';

export async function analyzeText(textContent: string) {
  if (!textContent || textContent.trim().length === 0) {
    throw new Error("File content cannot be empty.");
  }
  try {
    const result = await analyzeTextFlow({ textContent });
    return result;
  } catch (e) {
    console.error(e);
    throw new Error('Failed to analyze text. The AI model might be unavailable or the input is invalid.');
  }
}
