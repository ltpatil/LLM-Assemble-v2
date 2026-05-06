export type LLMResponse = {
    providerName: string;
    text: string;
    modelName: string;
};

export type ScoredCandidate = {
    candidateId: number;
    finalScore: number;
    evidenceScore: number;
    consensusScore: number;
    sentimentScore: number;
    response: LLMResponse;
    evidenceSnippets: string[];
};

export type EvaluationResult = {
    winner: ScoredCandidate | null;
    explainability: string;
    allCandidates: ScoredCandidate[];
};

export type AggregateResponse = EvaluationResult & {
    prompt: string;
};

export type ProgressEvent = {
    step: string;
    detail?: string;
    result?: EvaluationResult;
};

export type ProgressCallback = (event: ProgressEvent) => Promise<void>;

export type NLIResult = {
    entailment: number;
    contradiction: number;
    neutral: number;
};

export type NLIVerdict = 'entailment' | 'contradiction' | 'neutral';
