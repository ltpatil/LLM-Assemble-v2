import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Groq from 'groq-sdk';
import { providerConfig } from '../config';
import { modelConfig, llmConfig } from '../config/models.config';
import logger from '../config/logger.config';
import type { LLMResponse, ProgressCallback } from '../types';

const SYSTEM_PROMPT =
    'Answer concisely in plain text without markdown. ' +
    'If the user asks about your identity or name, say which model you are and who trained you, ' +
    'then mention that you are currently working as part of LLM Assemble — a multi-model ' +
    'aggregation system that queries multiple AI models in parallel, cross-verifies their answers, ' +
    'and picks the best one so users can save tokens and know how much to trust the response.';

let skipGemini = llmConfig.SKIP_GEMINI;
export function setSkipGemini(value: boolean): void { skipGemini = value; }
export function getSkipGemini(): boolean { return skipGemini; }

function stripThinkTags(text: string): string {
    return text.replace(/<think>[\s\S]*?<\/think>\s*/g, '').trim();
}

function formatPrompt(userPrompt: string): string {
    return `${SYSTEM_PROMPT}\n\nQuestion: ${userPrompt}`;
}

const openaiClient = providerConfig.OPENAI_API_KEY
    ? new OpenAI({ apiKey: providerConfig.OPENAI_API_KEY })
    : null;

const anthropicClient = providerConfig.ANTHROPIC_API_KEY
    ? new Anthropic({ apiKey: providerConfig.ANTHROPIC_API_KEY })
    : null;

const googleGenAI = providerConfig.GOOGLE_API_KEY
    ? new GoogleGenerativeAI(providerConfig.GOOGLE_API_KEY)
    : null;

const groqClient = providerConfig.GROQ_API_KEY
    ? new Groq({ apiKey: providerConfig.GROQ_API_KEY })
    : null;

async function withTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
    return Promise.race([
        promise,
        new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error(`${label} timed out after ${llmConfig.TIMEOUT_MS}ms`)), llmConfig.TIMEOUT_MS)
        ),
    ]);
}

async function queryOpenAI(prompt: string): Promise<LLMResponse | null> {
    if (!openaiClient) return null;
    try {
        const completion = await withTimeout(
            openaiClient.chat.completions.create({
                model: modelConfig.OPENAI_MODEL,
                messages: [
                    { role: 'system', content: SYSTEM_PROMPT },
                    { role: 'user', content: prompt },
                ],
                temperature: 0.3,
            }),
            'OpenAI'
        );
        const text = completion.choices[0]?.message?.content || '';
        return { providerName: 'OpenAI', text: stripThinkTags(text), modelName: modelConfig.OPENAI_MODEL };
    } catch (err) {
        logger.error(`OpenAI request failed: ${err}`);
        return null;
    }
}

async function queryAnthropic(prompt: string): Promise<LLMResponse | null> {
    if (!anthropicClient) return null;
    try {
        const response = await withTimeout(
            anthropicClient.messages.create({
                model: modelConfig.ANTHROPIC_MODEL,
                max_tokens: 300,
                messages: [{ role: 'user', content: formatPrompt(prompt) }],
            }),
            'Anthropic'
        );
        const block = response.content[0];
        const text = block && 'text' in block ? block.text : '';
        return { providerName: 'Anthropic', text: stripThinkTags(text), modelName: modelConfig.ANTHROPIC_MODEL };
    } catch (err) {
        logger.error(`Anthropic request failed: ${err}`);
        return null;
    }
}

async function queryGoogleGemini(prompt: string): Promise<LLMResponse | null> {
    if (!googleGenAI) return null;
    try {
        const model = googleGenAI.getGenerativeModel({
            model: modelConfig.GOOGLE_MODEL,
            generationConfig: { temperature: 0.3, maxOutputTokens: 300 },
            safetySettings: [
                { category: 'HARM_CATEGORY_HARASSMENT' as any, threshold: 'BLOCK_NONE' as any },
                { category: 'HARM_CATEGORY_HATE_SPEECH' as any, threshold: 'BLOCK_NONE' as any },
                { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT' as any, threshold: 'BLOCK_NONE' as any },
                { category: 'HARM_CATEGORY_DANGEROUS_CONTENT' as any, threshold: 'BLOCK_NONE' as any },
            ],
        });

        const result = await withTimeout(
            model.generateContent(formatPrompt(prompt)),
            'Google Gemini'
        );

        const response = result.response;
        if (!response.candidates?.length) {
            logger.warn(`Google Gemini blocked response. Feedback: ${JSON.stringify(response.promptFeedback)}`);
            return null;
        }

        const text = response.text().trim();
        return { providerName: 'Google Gemini', text: stripThinkTags(text), modelName: modelConfig.GOOGLE_MODEL };
    } catch (err) {
        logger.error(`Google Gemini request failed: ${err}`);
        return null;
    }
}

async function queryGroq(prompt: string, model: string, providerLabel: string): Promise<LLMResponse | null> {
    if (!groqClient) return null;
    try {
        const completion = await withTimeout(
            groqClient.chat.completions.create({
                messages: [
                    { role: 'system', content: SYSTEM_PROMPT },
                    { role: 'user', content: prompt },
                ],
                model,
                temperature: 0.3,
            }),
            `Groq (${model})`
        );
        const text = completion.choices[0]?.message?.content || '';
        return { providerName: providerLabel, text: stripThinkTags(text), modelName: model };
    } catch (err) {
        logger.error(`Groq (${model}) request failed: ${err}`);
        return null;
    }
}

async function queryWithProgress(
    queryFn: () => Promise<LLMResponse | null>,
    label: string,
    progressCallback?: ProgressCallback
): Promise<LLMResponse | null> {
    if (progressCallback) {
        await progressCallback({ step: 'model_query', detail: `Querying ${label}...` });
    }

    const result = await queryFn();

    if (progressCallback) {
        if (result) {
            await progressCallback({ step: 'model_done', detail: `${label} responded` });
        } else {
            await progressCallback({ step: 'model_fail', detail: `${label} failed or timed out` });
        }
    }

    return result;
}

export async function getAllLlmResponses(prompt: string, progressCallback?: ProgressCallback): Promise<LLMResponse[]> {
    const tasks: Promise<LLMResponse | null>[] = [];

    if (googleGenAI && !skipGemini) {
        tasks.push(queryWithProgress(() => queryGoogleGemini(prompt), 'Google Gemini', progressCallback));
    }

    if (groqClient) {
        tasks.push(queryWithProgress(() => queryGroq(prompt, modelConfig.GROQ_MODEL_LLAMA, 'Groq (Llama 3)'), 'Groq Llama 3.3', progressCallback));
        tasks.push(queryWithProgress(() => queryGroq(prompt, modelConfig.GROQ_MODEL_OPENAI, 'Groq (GPT-OSS)'), 'Groq GPT-OSS', progressCallback));
        tasks.push(queryWithProgress(() => queryGroq(prompt, modelConfig.GROQ_MODEL_LLAMA4, 'Groq (Llama 4 Scout)'), 'Groq Llama 4 Scout', progressCallback));
        tasks.push(queryWithProgress(() => queryGroq(prompt, modelConfig.GROQ_MODEL_QWEN, 'Groq (Qwen3)'), 'Groq Qwen3', progressCallback));
    }

    if (openaiClient) {
        tasks.push(queryWithProgress(() => queryOpenAI(prompt), 'OpenAI', progressCallback));
    }

    if (anthropicClient) {
        tasks.push(queryWithProgress(() => queryAnthropic(prompt), 'Anthropic', progressCallback));
    }

    logger.info(`Dispatching ${tasks.length} LLM queries...`);
    const responses = await Promise.allSettled(tasks);

    const validResponses = responses
        .filter((r): r is PromiseFulfilledResult<LLMResponse | null> => r.status === 'fulfilled')
        .map(r => r.value)
        .filter((r): r is LLMResponse => r !== null);

    logger.info(`Successfully received ${validResponses.length} valid responses`);
    return validResponses;
}
