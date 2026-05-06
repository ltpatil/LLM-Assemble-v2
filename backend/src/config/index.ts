import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
    PORT: z.coerce.number().default(8000),
    AGGREGATOR_TOKEN: z.string().min(1, 'AGGREGATOR_TOKEN is required'),
    DATABASE_URL: z.string().default('file:./history.db'),
    GOOGLE_API_KEY: z.string().optional().default(''),
    GROQ_API_KEY: z.string().optional().default(''),
    OPENAI_API_KEY: z.string().optional().default(''),
    ANTHROPIC_API_KEY: z.string().optional().default(''),
    SERPER_API_KEY: z.string().optional().default(''),
    ALLOWED_ORIGINS: z.string().default('http://localhost:5173'),
    DEBUG_MODE: z.string().default('false'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
    process.exit(1);
}

const env = parsed.data;

export const serverConfig = {
    PORT: env.PORT,
    DEBUG_MODE: env.DEBUG_MODE.toLowerCase() === 'true',
    ALLOWED_ORIGINS: env.ALLOWED_ORIGINS.split(',').map(o => o.trim()),
};

export const authConfig = {
    AGGREGATOR_TOKEN: env.AGGREGATOR_TOKEN,
};

export const dbConfig = {
    DATABASE_URL: env.DATABASE_URL,
};

export const providerConfig = {
    GOOGLE_API_KEY: env.GOOGLE_API_KEY,
    GROQ_API_KEY: env.GROQ_API_KEY,
    OPENAI_API_KEY: env.OPENAI_API_KEY,
    ANTHROPIC_API_KEY: env.ANTHROPIC_API_KEY,
    SERPER_API_KEY: env.SERPER_API_KEY,
};
