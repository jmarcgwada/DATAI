'use server';

/**
 * @fileOverview Generates the base code for a project based on the data schema.
 *
 * - generateBaseProjectCode - A function that generates the base code for the project.
 * - GenerateBaseProjectCodeInput - The input type for the generateBaseProjectCode function.
 * - GenerateBaseProjectCodeOutput - The return type for the generateBaseProjectCode function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateBaseProjectCodeInputSchema = z.object({
  databaseSchema: z
    .string()
    .describe('The schema of the Firebase project database.'),
});
export type GenerateBaseProjectCodeInput = z.infer<
  typeof GenerateBaseProjectCodeInputSchema
>;

const GenerateBaseProjectCodeOutputSchema = z.object({
  baseProjectCode: z
    .string()
    .describe('The generated base code for the project.'),
});
export type GenerateBaseProjectCodeOutput = z.infer<
  typeof GenerateBaseProjectCodeOutputSchema
>;

export async function generateBaseProjectCode(
  input: GenerateBaseProjectCodeInput
): Promise<GenerateBaseProjectCodeOutput> {
  return generateBaseProjectCodeFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateBaseProjectCodePrompt',
  input: {schema: GenerateBaseProjectCodeInputSchema},
  output: {schema: GenerateBaseProjectCodeOutputSchema},
  prompt: `You are an expert software architect, skilled in generating
modern web application code using NextJS, Firebase and Typescript.

Based on the following Firebase database schema, generate the base
code for a NextJS project, including data models, API routes, and
UI components.

Database Schema:
{{{databaseSchema}}}

Ensure the generated code is well-structured, efficient, and follows
best practices.

Output the complete code, ready to be used as a starting point for
the project. Do not include comments, only code.
`,
});

const generateBaseProjectCodeFlow = ai.defineFlow(
  {
    name: 'generateBaseProjectCodeFlow',
    inputSchema: GenerateBaseProjectCodeInputSchema,
    outputSchema: GenerateBaseProjectCodeOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
