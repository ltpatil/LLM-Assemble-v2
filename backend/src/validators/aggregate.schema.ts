import { z } from 'zod';

export const askSchema = z.object({
    prompt: z.string().min(1, 'Prompt cannot be empty').trim(),
});

export const configOverrideSchema = z.object({
    use_nli: z.boolean().optional(),
    web_search: z.boolean().optional(),
    skip_gemini: z.boolean().optional(),
});
