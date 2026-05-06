import wikipedia from 'wikipedia';
import { extractClaims } from './claim.service';
import { verifyClaimAgainstEvidence } from './nli.service';
import { getEmbedding, getSentenceEmbeddings } from './embedding.service';
import { searchWeb, isWebSearchEnabled } from './webSearch.service';
import { cosineSimilarity, mean } from '../utils/math.util';
import { nliConfig, embeddingConfig, evidenceConfig } from '../config/models.config';
import logger from '../config/logger.config';

let useNli = nliConfig.USE_NLI;
let webSearchFallback = evidenceConfig.WEB_SEARCH_FALLBACK;

export function setUseNli(value: boolean): void { useNli = value; }
export function setWebSearchFallback(value: boolean): void { webSearchFallback = value; }
export function getUseNli(): boolean { return useNli; }
export function getWebSearchFallback(): boolean { return webSearchFallback; }

async function searchWikipedia(query: string): Promise<string[]> {
    try {
        wikipedia.setUserAgent('LLMASSEMBLE/2.0 (https://github.com/ltpatil/LLM-Assemble)');

        const searchResults = await wikipedia.search(query, {
            limit: evidenceConfig.WIKIPEDIA_SUGGESTIONS,
        });

        const snippets: string[] = [];

        for (const result of searchResults.results) {
            try {
                const page = await wikipedia.page(result.title);
                const summaryObj = await page.summary();
                const extractText = summaryObj.extract || '';
                const sentences = extractText.split('.');
                const content = sentences.slice(0, evidenceConfig.WIKIPEDIA_SENTENCES).join('.') + '.';

                if (content.trim().length > 1) {
                    snippets.push(content);
                    logger.debug(`Fetched Wikipedia page '${result.title}'`);
                }
            } catch {
                continue;
            }
        }

        logger.debug(`Wikipedia search for '${query.slice(0, 50)}': ${snippets.length} results`);
        return snippets;
    } catch (err) {
        logger.warn(`Wikipedia search error: ${err}`);
        return [];
    }
}

async function scoreClaimWithNli(
    claim: string,
    evidenceSnippets: string[]
): Promise<{ supported: string[]; scores: number[] }> {
    const { supportingSnippets, evidenceScore, verdictCounts } =
        await verifyClaimAgainstEvidence(claim, evidenceSnippets);

    logger.debug(`NLI verdicts for '${claim.slice(0, 40)}...': ${JSON.stringify(verdictCounts)}`);
    return {
        supported: supportingSnippets,
        scores: evidenceScore > 0 ? [evidenceScore] : [],
    };
}

async function scoreClaimWithCosine(
    claim: string,
    evidenceSnippets: string[]
): Promise<{ supported: string[]; scores: number[] }> {
    const claimEmbedding = await getEmbedding(claim);
    if (!claimEmbedding.length) return { supported: [], scores: [] };

    const evidenceEmbeddings = await getSentenceEmbeddings(evidenceSnippets);
    const supported: string[] = [];
    const scores: number[] = [];

    for (let i = 0; i < evidenceEmbeddings.length; i++) {
        const emb = evidenceEmbeddings[i]!;
        if (emb.length > 0) {
            const similarity = cosineSimilarity(claimEmbedding, emb);
            if (similarity >= embeddingConfig.SIMILARITY_THRESHOLD) {
                supported.push(evidenceSnippets[i]!);
                scores.push(similarity);
            }
        }
    }

    return { supported, scores };
}

async function processSingleClaim(claim: string): Promise<{ supported: string[]; scores: number[] }> {
    let evidenceSnippets = await searchWikipedia(claim);

    if (evidenceSnippets.length === 0 && webSearchFallback && isWebSearchEnabled()) {
        evidenceSnippets = await searchWeb(claim, evidenceConfig.WEB_SEARCH_RESULTS);
        if (evidenceSnippets.length > 0) {
            logger.info(`Web search provided ${evidenceSnippets.length} snippets for: '${claim.slice(0, 50)}...'`);
        }
    }

    if (evidenceSnippets.length === 0) {
        return { supported: [], scores: [] };
    }

    if (useNli) {
        return scoreClaimWithNli(claim, evidenceSnippets);
    } else {
        return scoreClaimWithCosine(claim, evidenceSnippets);
    }
}

export async function getEvidenceAndScore(responseText: string): Promise<[string[], number]> {
    if (!responseText) return [[], 0.0];

    let claims = extractClaims(responseText);
    if (claims.length === 0) {
        claims = [responseText.slice(0, 200)];
    }

    const results = await Promise.allSettled(
        claims.map(claim => processSingleClaim(claim))
    );

    const allSupportedSnippets: string[] = [];
    const allScores: number[] = [];

    for (const result of results) {
        if (result.status === 'rejected') {
            logger.warn(`Claim processing error: ${result.reason}`);
            continue;
        }
        allSupportedSnippets.push(...result.value.supported);
        allScores.push(...result.value.scores);
    }

    if (allScores.length === 0) return [[], 0.0];

    const seen = new Set<string>();
    const uniqueSnippets = allSupportedSnippets.filter(s => {
        if (seen.has(s)) return false;
        seen.add(s);
        return true;
    });

    return [uniqueSnippets, mean(allScores)];
}
