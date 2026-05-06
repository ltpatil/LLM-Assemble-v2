export const modelConfig = {
    OPENAI_MODEL: 'gpt-4-turbo',
    ANTHROPIC_MODEL: 'claude-3-opus-20240229',
    GOOGLE_MODEL: 'gemini-2.5-flash',
    GROQ_MODEL_LLAMA: 'llama-3.3-70b-versatile',
    GROQ_MODEL_OPENAI: 'openai/gpt-oss-120b',
    GROQ_MODEL_LLAMA4: 'meta-llama/llama-4-scout-17b-16e-instruct',
    GROQ_MODEL_QWEN: 'qwen/qwen3-32b',
};

export const embeddingConfig = {
    MODEL_NAME: 'Xenova/all-MiniLM-L6-v2',
    DIMENSION: 384,
    SIMILARITY_THRESHOLD: 0.60,
};

export const nliConfig = {
    MODEL_NAME: 'Xenova/nli-deberta-v3-small',
    ENTAILMENT_THRESHOLD: 0.5,
    USE_NLI: true,
};

export const cacheConfig = {
    SIMILARITY_THRESHOLD: 0.92,
    TTL_SECONDS: 3600,
};

export const scoringConfig = {
    WEIGHT_EVIDENCE: 0.5,
    WEIGHT_CONSENSUS: 0.3,
    WEIGHT_CLARITY: 0.2,
};

export const evidenceConfig = {
    WIKIPEDIA_LANGUAGE: 'en',
    WIKIPEDIA_SUGGESTIONS: 3,
    WIKIPEDIA_SENTENCES: 5,
    WEB_SEARCH_FALLBACK: true,
    WEB_SEARCH_RESULTS: 5,
    MIN_CLAIMS_FOR_EVIDENCE: 1,
};

export const llmConfig = {
    TIMEOUT_MS: 15000,
    SKIP_GEMINI: false,
};
