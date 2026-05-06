import { AutoTokenizer, AutoModelForSequenceClassification, env } from '@xenova/transformers';
import { nliConfig } from '../config/models.config';
import { serverConfig } from '../config';
import logger from '../config/logger.config';
import type { NLIResult, NLIVerdict } from '../types';

env.cacheDir = './.cache/models';

let tokenizer: any = null;
let model: any = null;

export async function loadNLIModel(): Promise<void> {
    if (model && tokenizer) return;
    logger.info(`Loading NLI cross-encoder: ${nliConfig.MODEL_NAME}`);
    tokenizer = await AutoTokenizer.from_pretrained(nliConfig.MODEL_NAME);
    model = await AutoModelForSequenceClassification.from_pretrained(nliConfig.MODEL_NAME);
    logger.info('NLI cross-encoder loaded');
}

function softmax(logits: number[]): number[] {
    const maxLogit = Math.max(...logits);
    const exps = logits.map(l => Math.exp(l - maxLogit));
    const sumExps = exps.reduce((a, b) => a + b, 0);
    return exps.map(e => e / sumExps);
}

async function classifyPair(premise: string, hypothesis: string): Promise<NLIResult> {
    if (!model || !tokenizer) await loadNLIModel();

    const inputs = await tokenizer!(premise, hypothesis, {
        padding: true,
        truncation: true,
        return_tensors: 'ort',
    });

    const output = await model!(inputs);
    const logits: number[] = Array.from(output.logits.data as Float32Array);
    const scores = softmax(logits);

    // DeBERTa NLI output order: [contradiction, entailment, neutral]
    return {
        contradiction: scores[0] ?? 0,
        entailment: scores[1] ?? 0,
        neutral: scores[2] ?? 0,
    };
}

function getDominantLabel(result: NLIResult): NLIVerdict {
    if (result.entailment >= result.contradiction && result.entailment >= result.neutral) return 'entailment';
    if (result.contradiction >= result.entailment && result.contradiction >= result.neutral) return 'contradiction';
    return 'neutral';
}

type VerificationResult = {
    supportingSnippets: string[];
    evidenceScore: number;
    verdictCounts: Record<NLIVerdict, number>;
};

export async function verifyClaimAgainstEvidence(
    claim: string,
    evidenceSnippets: string[]
): Promise<VerificationResult> {
    if (!model || !tokenizer) await loadNLIModel();

    if (!evidenceSnippets.length) {
        return {
            supportingSnippets: [],
            evidenceScore: 0.0,
            verdictCounts: { entailment: 0, contradiction: 0, neutral: 0 },
        };
    }

    const supportingSnippets: string[] = [];
    const entailmentScores: number[] = [];
    let contradictionCount = 0;
    const verdictCounts: Record<NLIVerdict, number> = { entailment: 0, contradiction: 0, neutral: 0 };

    for (let i = 0; i < evidenceSnippets.length; i++) {
        const snippet = evidenceSnippets[i]!;
        const result = await classifyPair(snippet, claim);
        const dominant = getDominantLabel(result);
        verdictCounts[dominant]++;

        if (dominant === 'entailment' && result.entailment >= nliConfig.ENTAILMENT_THRESHOLD) {
            supportingSnippets.push(snippet);
            entailmentScores.push(result.entailment);
        } else if (dominant === 'contradiction') {
            contradictionCount++;
        }

        if (serverConfig.DEBUG_MODE) {
            logger.debug(
                `NLI: claim='${claim.slice(0, 40)}...' | snippet='${snippet.slice(0, 40)}...' | ` +
                `E=${result.entailment.toFixed(2)} C=${result.contradiction.toFixed(2)} N=${result.neutral.toFixed(2)} => ${dominant}`
            );
        }
    }

    const total = evidenceSnippets.length;
    const neutralCount = verdictCounts.neutral;
    const entailmentRatio = entailmentScores.length / total;
    const neutralRatio = neutralCount / total;
    const contradictionPenalty = (contradictionCount / total) * 0.5;

    let evidenceScore: number;

    if (entailmentScores.length > 0) {
        const avgEntailmentConfidence = entailmentScores.reduce((a, b) => a + b, 0) / entailmentScores.length;
        evidenceScore = (entailmentRatio * 0.6 + avgEntailmentConfidence * 0.4) - contradictionPenalty;
    } else {
        evidenceScore = (neutralRatio * 0.2) - contradictionPenalty;
    }

    evidenceScore = Math.max(0.0, Math.min(1.0, evidenceScore));

    return { supportingSnippets, evidenceScore, verdictCounts };
}
