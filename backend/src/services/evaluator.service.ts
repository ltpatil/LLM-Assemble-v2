import { getSentenceEmbeddings } from './embedding.service';
import { getEvidenceAndScore } from './evidence.service';
import { analyzeSentiment } from './sentiment.service';
import { cosineSimilarity } from '../utils/math.util';
import { scoringConfig } from '../config/models.config';
import { embeddingConfig } from '../config/models.config';
import logger from '../config/logger.config';
import type { LLMResponse, ScoredCandidate, EvaluationResult, ProgressCallback } from '../types';

function calculateConsensusScore(targetEmbedding: number[], allEmbeddings: number[][]): number {
    if (allEmbeddings.length < 2) return 0.0;

    const similarities: number[] = [];

    for (const emb of allEmbeddings) {
        if (emb.length > 0 && targetEmbedding.length > 0 && emb !== targetEmbedding) {
            const similarity = cosineSimilarity(targetEmbedding, emb);
            similarities.push(similarity);
        }
    }

    if (similarities.length === 0) return 0.0;

    return similarities.reduce((a, b) => a + b, 0) / similarities.length;
}

export async function evaluateResponses(
    prompt: string,
    llmResponses: LLMResponse[],
    progressCallback?: ProgressCallback
): Promise<EvaluationResult> {
    if (llmResponses.length === 0) {
        return { winner: null, explainability: 'No responses to evaluate', allCandidates: [] };
    }

    const responseTexts = llmResponses.map(r => r.text);

    if (progressCallback) {
        await progressCallback({ step: 'consensus', detail: 'Computing consensus embeddings...' });
    }

    const rawEmbeddings = await getSentenceEmbeddings(responseTexts);
    const allEmbeddings = rawEmbeddings.map(emb =>
        emb.length > 0 ? emb : new Array(embeddingConfig.DIMENSION).fill(0) as number[]
    );

    if (progressCallback) {
        await progressCallback({ step: 'evaluate', detail: `Verifying evidence for ${llmResponses.length} responses...` });
    }

    const evidenceResults = await Promise.all(
        llmResponses.map(resp => getEvidenceAndScore(resp.text))
    );

    const scoredCandidates: ScoredCandidate[] = [];

    for (let i = 0; i < llmResponses.length; i++) {
        const response = llmResponses[i]!;
        const [evidenceSnippets, evidenceScore] = evidenceResults[i]!;

        if (progressCallback) {
            await progressCallback({
                step: 'scoring',
                detail: `Scoring ${response.providerName} (${i + 1}/${llmResponses.length})...`,
            });
        }

        const sentimentResult = await analyzeSentiment(response.text);
        let clarityScore: number;
        if (sentimentResult.label === 'POSITIVE') {
            clarityScore = sentimentResult.score;
        } else if (sentimentResult.label === 'NEGATIVE') {
            clarityScore = 1.0 - sentimentResult.score;
        } else {
            clarityScore = 0.5;
        }

        const targetEmbedding = allEmbeddings[i]!;
        const consensusScore = calculateConsensusScore(targetEmbedding, allEmbeddings);

        const finalScore =
            evidenceScore * scoringConfig.WEIGHT_EVIDENCE +
            consensusScore * scoringConfig.WEIGHT_CONSENSUS +
            clarityScore * scoringConfig.WEIGHT_CLARITY;

        logger.debug(
            `Scores - Evidence: ${evidenceScore.toFixed(2)}, ` +
            `Consensus: ${consensusScore.toFixed(2)}, ` +
            `Clarity: ${clarityScore.toFixed(2)}, ` +
            `Final: ${finalScore.toFixed(2)}`
        );

        scoredCandidates.push({
            candidateId: i,
            finalScore,
            evidenceScore,
            consensusScore,
            sentimentScore: clarityScore,
            response,
            evidenceSnippets,
        });
    }

    if (scoredCandidates.length === 0) {
        return { winner: null, explainability: 'No candidates could be scored', allCandidates: [] };
    }

    if (progressCallback) {
        await progressCallback({ step: 'selecting', detail: 'Selecting best answer...' });
    }

    const sorted = [...scoredCandidates].sort((a, b) => b.finalScore - a.finalScore);
    const winner = sorted[0]!;

    const explanation =
        `Selected ${winner.response.providerName} ` +
        `(score: ${winner.finalScore.toFixed(2)}). ` +
        `Evidence: ${winner.evidenceScore.toFixed(2)}, ` +
        `Consensus: ${winner.consensusScore.toFixed(2)}, ` +
        `Clarity: ${winner.sentimentScore.toFixed(2)}`;

    return {
        winner,
        explainability: explanation,
        allCandidates: scoredCandidates,
    };
}
