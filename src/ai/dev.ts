import { config } from 'dotenv';
config();

import '@/ai/flows/generate-project-summary.ts';
import '@/ai/flows/generate-base-project-code.ts';
import '@/ai/flows/analyze-text-file.ts';
import '@/ai/flows/analyze-note.ts';
import '@/ai/flows/generate-project-prompt.ts';
