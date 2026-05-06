import { getEmbedding } from './embedding.service';
import { cosineSimilarity, normalize } from '../utils/math.util';
import { cacheConfig, embeddingConfig } from '../config/models.config';
import logger from '../config/logger.config';
import type { EvaluationResult } from '../types';

type CacheEntry = {
    embedding: number[];
    result: EvaluationResult;
    timestamp: number;
    prompt: string;
};

const entries: CacheEntry[] = [];

export async function lookupCacheAsync(prompt: string): Promise<EvaluationResult | null> {
    if (entries.length === 0) return null;

    const embedding = await getEmbedding(prompt);
    if (embedding.length === 0) return null;

    const queryVec = normalize(embedding);
    let bestScore = -1;
    let bestIdx = -1;

    for (let i = 0; i < entries.length; i++) {
        const similarity = cosineSimilarity(queryVec, entries[i]!.embedding);
        if (similarity > bestScore) {
            bestScore = similarity;
            bestIdx = i;
        }
    }

    if (bestIdx === -1 || bestScore < cacheConfig.SIMILARITY_THRESHOLD) {
        logger.debug(`Cache miss: best score ${bestScore.toFixed(3)} < threshold ${cacheConfig.SIMILARITY_THRESHOLD}`);
        return null;
    }

    const entry = entries[bestIdx]!;
    const age = (Date.now() - entry.timestamp) / 1000;

    if (age > cacheConfig.TTL_SECONDS) {
        logger.debug(`Cache expired: entry is ${age.toFixed(0)}s old (ttl=${cacheConfig.TTL_SECONDS}s)`);
        return null;
    }

    logger.info(`Cache HIT: score=${bestScore.toFixed(3)}, prompt='${entry.prompt.slice(0, 50)}...'`);
    return entry.result;
}

export async function storeInCache(prompt: string, result: EvaluationResult): Promise<void> {
    const embedding = await getEmbedding(prompt);
    if (embedding.length === 0) return;

    const normalized = normalize(embedding);

    entries.push({
        embedding: normalized,
        result,
        timestamp: Date.now(),
        prompt,
    });

    logger.debug(`Cached result for: '${prompt.slice(0, 50)}...' (total entries: ${entries.length})`);
}

export function clearCache(): void {
    entries.length = 0;
    logger.info('Semantic cache cleared');
}
