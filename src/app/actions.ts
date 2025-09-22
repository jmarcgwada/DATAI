'use server';

import { generateProjectSummary } from '@/ai/flows/generate-project-summary';

export async function getProjectAnalysis(databaseSchema: string) {
  if (!databaseSchema || databaseSchema.length < 50) {
    throw new Error("Schema must be at least 50 characters to provide a meaningful analysis.");
  }
  try {
    const result = await generateProjectSummary({ databaseSchema });
    return result;
  } catch (e) {
    console.error(e);
    throw new Error('Failed to generate project analysis. The AI model might be unavailable or the input is invalid.');
  }
}
