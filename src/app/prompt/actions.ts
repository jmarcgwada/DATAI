'use server';

import { generateMasterPrompt as generateMasterPromptFlow } from '@/ai/flows/generate-master-prompt';

export async function generateMasterPrompt() {
  try {
    const result = await generateMasterPromptFlow();
    return result;
  } catch (e: any) {
    console.error(e);
    throw new Error('Failed to generate prompt. The AI model might be unavailable or the input is invalid.');
  }
}
