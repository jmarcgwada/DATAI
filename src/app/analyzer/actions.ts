
'use server';

import { analyzeText as analyzeTextFlow } from '@/ai/flows/analyze-text-file';
import { generateProjectPrompt as generateProjectPromptFlow } from '@/ai/flows/generate-project-prompt';

export async function analyzeText(textContent: string) {
  if (!textContent || textContent.trim().length === 0) {
    throw new Error("File content cannot be empty.");
  }
  try {
    const result = await analyzeTextFlow({ textContent });
    return result;
  } catch (e: any) {
    console.error(e);
    throw new Error(e.message || 'Failed to analyze text. The AI model might be unavailable or the input is invalid.');
  }
}


export async function generateProjectPrompt(analysisText: string) {
  if (!analysisText || analysisText.trim().length === 0) {
    throw new Error("Analysis text cannot be empty.");
  }
  try {
    const result = await generateProjectPromptFlow({ analysisText });
    return result;
  } catch (e: any) {
    console.error(e);
    throw new Error(e.message || 'Failed to generate prompt. The AI model might be unavailable or the input is invalid.');
  }
}
