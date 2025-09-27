'use server';

/**
 * @fileOverview Generates a master project prompt by analyzing the entire codebase.
 *
 * - generateMasterPrompt - A function that generates a structured prompt for the whole project.
 * - GenerateMasterPromptOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import * as fs from 'fs/promises';
import * as path from 'path';

// Define a list of files/directories to explicitly include in the analysis
const INCLUDE_LIST = [
  'src/app/globals.css',
  'src/app/layout.tsx',
  'src/app/page.tsx',
  'src/app/analyzer/page.tsx',
  'src/app/analyzer/actions.ts',
  'src/app/assistant/page.tsx',
  'src/app/assistant/actions.ts',
  'src/app/assistant/notes-manager.tsx',
  'src/app/notes/page.tsx',
  'src/ai/genkit.ts',
  'src/ai/flows/analyze-text-file.ts',
  'src/ai/flows/analyze-note.ts',
  'src/ai/flows/generate-project-prompt.ts',
  'package.json'
];


const GenerateMasterPromptOutputSchema = z.object({
  prompt: z
    .string()
    .describe('A detailed and structured prompt for project implementation in Firebase Studio, based on the entire codebase.'),
});
export type GenerateMasterPromptOutput = z.infer<typeof GenerateMasterPromptOutputSchema>;


export async function generateMasterPrompt(): Promise<GenerateMasterPromptOutput> {
  const projectRoot = process.cwd();
  
  const fileContentsPromises = INCLUDE_LIST.map(async (filePath) => {
    try {
      const fullPath = path.join(projectRoot, filePath);
      const content = await fs.readFile(fullPath, 'utf-8');
      return `
// File: ${filePath}
// ---
${content}
// ---
`;
    } catch (error) {
      console.warn(`Could not read file ${filePath}, skipping.`);
      return ''; // Return empty string for files that can't be read
    }
  });

  const fileContentsArray = await Promise.all(fileContentsPromises);
  const allFilesContent = fileContentsArray.join('\n');

  return generateMasterPromptFlow({ allFilesContent });
}

const GenerateMasterPromptInputSchema = z.object({
    allFilesContent: z.string().describe("A string containing the full path and content of all relevant project files.")
});

const prompt = ai.definePrompt({
  name: 'generateMasterPrompt',
  input: { schema: GenerateMasterPromptInputSchema },
  output: { schema: GenerateMasterPromptOutputSchema },
  prompt: `You are an expert in analyzing codebases and creating comprehensive project implementation prompts for Firebase Studio.
Based on the following concatenated source code files, generate a single, exhaustive, and structured prompt that an AI could use to recreate this project from scratch.

The prompt must be in French and include the following sections, derived from the provided code:
1.  **Spécifications Générales**: Describe the core principles of the app. Mention the tech stack (Next.js, React, ShadCN, Genkit), the data persistence strategy (localStorage), and any global rules like error handling or notification behavior (e.g., notifications are globally disabled).
2.  **Structure de l'Application**: Give a high-level overview of the main pages (routes) of the application.
3.  **Fichiers d'IA (Genkit Flows)**: For each Genkit flow file, describe its purpose, its main exported function, its input schema, and its output schema. Detail the logic inside the prompt if relevant.
4.  **Pages Détaillées**: For each page component (e.g., /analyzer, /assistant, /notes), provide a very detailed breakdown of its functionality:
    -   **Rôle**: What is the purpose of the page?
    -   **État (State)**: List the key state variables (useState) and references (useRef) and explain their purpose.
    -   **Fonctionnalités Clés**: Describe every feature, user interaction (button clicks, file imports, filtering), and side effect (useEffect hooks). Be very specific about the logic (e.g., how messages are parsed, how filters are applied, how text is inserted at the cursor, how notes are saved).
    -   **Composants UI**: Mention the main ShadCN components used on the page.

Your final output must be a single string in the 'prompt' field. Be as detailed and precise as possible to ensure a faithful reproduction of the project. The language of the entire output must be French.

Project files content:
---
{{{allFilesContent}}}
---
`,
});

const generateMasterPromptFlow = ai.defineFlow(
  {
    name: 'generateMasterPromptFlow',
    inputSchema: GenerateMasterPromptInputSchema,
    outputSchema: GenerateMasterPromptOutputSchema,
  },
  async input => {
    const { output } = await prompt(input);
    return output!;
  }
);
