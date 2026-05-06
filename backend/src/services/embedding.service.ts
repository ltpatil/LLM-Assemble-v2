import { pipeline, env, type FeatureExtractionPipeline } from '@xenova/transformers';
import { embeddingConfig } from '../config/models.config';
import logger from '../config/logger.config';

env.cacheDir = './.cache/models';

let extractor: FeatureExtractionPipeline | null = null;

export async function loadEmbeddingModel(): Promise<void> {
    if (extractor) return;
    logger.info(`Loading embedding model: ${embeddingConfig.MODEL_NAME}`);
    extractor = await pipeline('feature-extraction', embeddingConfig.MODEL_NAME, {
        quantized: true,
    }) as FeatureExtractionPipeline;
    logger.info('Embedding model loaded');
}

export async function getEmbedding(text: string): Promise<number[]> {
    if (!extractor) await loadEmbeddingModel();

    if (!text || !text.trim()) return [];

    const output = await extractor!(text, { pooling: 'mean', normalize: true });
    return Array.from(output.data as Float32Array);
}

export async function getSentenceEmbeddings(texts: string[]): Promise<number[][]> {
    if (!texts.length) return [];

    return Promise.all(texts.map(text => getEmbedding(text)));
}
