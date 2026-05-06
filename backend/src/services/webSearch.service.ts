import { providerConfig } from '../config';
import { evidenceConfig } from '../config/models.config';
import logger from '../config/logger.config';

const enabled = Boolean(providerConfig.SERPER_API_KEY);

if (enabled) {
    logger.info('Web Search (Serper.dev) enabled');
} else {
    logger.info('Web Search disabled (no SERPER_API_KEY)');
}

export function isWebSearchEnabled(): boolean {
    return enabled;
}

export async function searchWeb(query: string, numResults: number = evidenceConfig.WEB_SEARCH_RESULTS): Promise<string[]> {
    if (!enabled) return [];

    try {
        const response = await fetch('https://google.serper.dev/search', {
            method: 'POST',
            headers: {
                'X-API-KEY': providerConfig.SERPER_API_KEY,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                q: query.slice(0, 200),
                num: numResults,
            }),
            signal: AbortSignal.timeout(10000),
        });

        if (!response.ok) {
            logger.warn(`Serper API returned ${response.status}`);
            return [];
        }

        const data = await response.json() as any;
        const snippets: string[] = [];

        if (data.knowledgeGraph?.description) {
            snippets.push(data.knowledgeGraph.description);
        }

        if (data.answerBox) {
            if (data.answerBox.answer) {
                snippets.push(data.answerBox.answer);
            } else if (data.answerBox.snippet) {
                snippets.push(data.answerBox.snippet);
            }
        }

        const organic = data.organic || [];
        for (const result of organic.slice(0, numResults)) {
            if (result.snippet) {
                snippets.push(result.snippet);
            }
        }

        logger.debug(`Web search for '${query.slice(0, 50)}': ${snippets.length} snippets`);
        return snippets;
    } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
            logger.warn(`Web search timed out for: '${query.slice(0, 50)}'`);
        } else {
            logger.warn(`Web search error: ${err}`);
        }
        return [];
    }
}
