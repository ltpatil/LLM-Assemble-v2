import { Request, Response, NextFunction } from 'express';
import { getAllLlmResponses } from '../services/llm.service';
import { evaluateResponses } from '../services/evaluator.service';
import { lookupCacheAsync, storeInCache } from '../services/cache.service';
import { createHistoryRecord } from '../repositories/history.repository';
import logger from '../config/logger.config';
import { ServiceUnavailableError } from '../errors/app.error';
import type { EvaluationResult, ProgressEvent, ScoredCandidate, LLMResponse } from '../types';

function serializeResponse(response: LLMResponse) {
    return {
        provider_name: response.providerName,
        text: response.text,
        model_name: response.modelName,
    };
}

function serializeCandidate(candidate: ScoredCandidate) {
    return {
        candidate_id: candidate.candidateId,
        final_score: candidate.finalScore,
        evidence_score: candidate.evidenceScore,
        consensus_score: candidate.consensusScore,
        sentiment_score: candidate.sentimentScore,
        response: serializeResponse(candidate.response),
        evidence_snippets: candidate.evidenceSnippets,
    };
}

function serializeResult(result: EvaluationResult) {
    return {
        winner: result.winner ? serializeCandidate(result.winner) : null,
        explainability: result.explainability,
        all_candidates: result.allCandidates.map(serializeCandidate),
    };
}

export async function aggregateHandler(req: Request, res: Response, next: NextFunction) {
    try {
        const { prompt } = req.body as { prompt: string };
        logger.info(`New request: ${prompt.slice(0, 50)}...`);

        const cached = await lookupCacheAsync(prompt);
        if (cached) {
            logger.info('Returning cached result');
            const serialized = serializeResult(cached);
            serialized.explainability = (serialized.explainability || '') + ' [CACHED]';
            res.status(200).json({ ...serialized, prompt });
            return;
        }

        const llmResponses = await getAllLlmResponses(prompt);

        if (llmResponses.length === 0) {
            throw new ServiceUnavailableError('No valid responses from LLM providers');
        }

        const evaluationResults = await evaluateResponses(prompt, llmResponses);
        await storeInCache(prompt, evaluationResults);

        if (evaluationResults.winner) {
            try {
                await createHistoryRecord({
                    prompt,
                    winningProvider: evaluationResults.winner.response.providerName,
                    winningText: evaluationResults.winner.response.text,
                    finalScore: evaluationResults.winner.finalScore,
                    evidenceScore: evaluationResults.winner.evidenceScore,
                    consensusScore: evaluationResults.winner.consensusScore,
                    sentimentScore: evaluationResults.winner.sentimentScore,
                    evidenceSnippetsJson: JSON.stringify(evaluationResults.winner.evidenceSnippets),
                    allCandidatesJson: JSON.stringify(evaluationResults.allCandidates.map(serializeCandidate)),
                });
            } catch (err) {
                logger.error(`Error saving to database: ${err}`);
            }
        }

        res.status(200).json({ ...serializeResult(evaluationResults), prompt });
    } catch (err) {
        next(err);
    }
}

export async function aggregateStreamHandler(req: Request, res: Response, next: NextFunction) {
    try {
        const { prompt } = req.body as { prompt: string };
        logger.info(`New streaming request: ${prompt.slice(0, 50)}...`);

        res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
        });

        const sendEvent = (data: Record<string, any>) => {
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        };

        const progressCallback = async (event: ProgressEvent) => {
            sendEvent(event);
        };

        sendEvent({ step: 'cache', detail: 'Checking semantic cache...' });
        const cached = await lookupCacheAsync(prompt);

        if (cached) {
            sendEvent({ step: 'cache_hit', detail: 'Cache hit! Returning saved result' });
            const serialized = serializeResult(cached);
            serialized.explainability = (serialized.explainability || '') + ' [CACHED]';
            sendEvent({ step: 'done', result: { ...serialized, prompt } });
            res.end();
            return;
        }

        sendEvent({ step: 'models', detail: 'Querying AI models in parallel...' });
        const llmResponses = await getAllLlmResponses(prompt, progressCallback);

        if (llmResponses.length === 0) {
            sendEvent({ step: 'error', detail: 'No valid responses from LLM providers' });
            res.end();
            return;
        }

        sendEvent({ step: 'models_done', detail: `${llmResponses.length} models responded` });

        sendEvent({ step: 'evaluate', detail: 'Extracting claims & checking evidence...' });
        const evaluationResults = await evaluateResponses(prompt, llmResponses, progressCallback);

        await storeInCache(prompt, evaluationResults);

        if (evaluationResults.winner) {
            try {
                await createHistoryRecord({
                    prompt,
                    winningProvider: evaluationResults.winner.response.providerName,
                    winningText: evaluationResults.winner.response.text,
                    finalScore: evaluationResults.winner.finalScore,
                    evidenceScore: evaluationResults.winner.evidenceScore,
                    consensusScore: evaluationResults.winner.consensusScore,
                    sentimentScore: evaluationResults.winner.sentimentScore,
                    evidenceSnippetsJson: JSON.stringify(evaluationResults.winner.evidenceSnippets),
                    allCandidatesJson: JSON.stringify(evaluationResults.allCandidates.map(serializeCandidate)),
                });
            } catch (err) {
                logger.error(`Error saving to database: ${err}`);
            }
        }

        sendEvent({ step: 'done', result: { ...serializeResult(evaluationResults), prompt } });
        res.end();
    } catch (err) {
        try {
            res.write(`data: ${JSON.stringify({ step: 'error', detail: String(err) })}\n\n`);
            res.end();
        } catch {
            next(err);
        }
    }
}
