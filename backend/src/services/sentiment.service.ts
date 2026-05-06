import { pipeline, env, type TextClassificationPipeline } from '@xenova/transformers';
import logger from '../config/logger.config';
import { serverConfig } from '../config';

env.cacheDir = './.cache/models';

let classifier: TextClassificationPipeline | null = null;

export async function loadSentimentModel(): Promise<void> {
    if (classifier) return;
    logger.info('Loading sentiment analysis model');
    classifier = await pipeline(
        'sentiment-analysis',
        'Xenova/distilbert-base-uncased-finetuned-sst-2-english',
        { quantized: true }
    ) as TextClassificationPipeline;
    logger.info('Sentiment model loaded');
}

type SentimentResult = {
    label: string;
    score: number;
};

export async function analyzeSentiment(text: string): Promise<SentimentResult> {
    if (!classifier) await loadSentimentModel();

    if (!text || !text.trim()) {
        return { label: 'NEUTRAL', score: 0.5 };
    }

    try {
        const truncated = text.slice(0, 512);
        const results = await classifier!(truncated);
        const raw = Array.isArray(results) ? results[0] : results;
        const result = raw as { label: string; score: number };

        if (serverConfig.DEBUG_MODE) {
            logger.debug(`Sentiment: '${text.slice(0, 50)}...': ${result.label} (${result.score.toFixed(3)})`);
        }

        return { label: result.label, score: result.score };
    } catch (err) {
        logger.error('Sentiment analysis failed', { error: err });
        return { label: 'ERROR', score: 0.0 };
    }
}
