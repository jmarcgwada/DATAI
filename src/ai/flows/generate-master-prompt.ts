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

// Define a list of files/directories to ignore during analysis
const IGNORE_LIST = [
  'node_modules',
  '.next',
  'next-env.d.ts',
  '.DS_Store',
  'package-lock.json',
  'apphosting.yaml',
  'README.md',
  '.env',
  'components.json',
  'tsconfig.json',
  'tailwind.config.ts',
  'next.config.ts',
  'postcss.config.js',
  'src/app/prompt',
  'src/ai/flows/generate-master-prompt.ts',
  'src/lib/placeholder-images.json',
  'src/components/ui', // Ignore all shadcn components
  'src/hooks'
];


const GenerateMasterPromptOutputSchema = z.object({
  prompt: z
    .string()
    .describe('A detailed and structured prompt for project implementation in Firebase Studio, based on the entire codebase.'),
});
export type GenerateMasterPromptOutput = z.infer<typeof GenerateMasterPromptOutputSchema>;

// Recursive function to get all file paths
async function getProjectFiles(dir: string, basePath = ''): Promise<{ path: string; content: string }[]> {
  const dirents = await fs.readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    dirents.map(async (dirent) => {
      const res = path.resolve(dir, dirent.name);
      const relativePath = path.join(basePath, dirent.name);
      
      if (IGNORE_LIST.some(ignored => relativePath.startsWith(ignored))) {
          return [];
      }
      
      if (dirent.isDirectory()) {
        return getProjectFiles(res, relativePath);
      } else {
        try {
            const content = await fs.readFile(res, 'utf-8');
            return [{ path: relativePath, content }];
        } catch (error) {
            console.warn(`Could not read file ${res}, skipping.`)
            return [];
        }
      }
    })
  );
  return Array.prototype.concat(...files);
}


export async function generateMasterPrompt(): Promise<GenerateMasterPromptOutput> {
  // We assume the process is running from the root of the project.
  const projectRoot = process.cwd();
  const projectFiles = await getProjectFiles(projectRoot);
  
  const fileContents = projectFiles.map(file => `
// File: ${file.path}
// ---
${file.content}
// ---
`).join('\n');

  return generateMasterPromptFlow({ allFilesContent: fileContents });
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
