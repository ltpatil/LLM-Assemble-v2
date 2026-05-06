# LLMASSEMBLE v2.0

Multi-model LLM aggregation system that queries multiple AI models, cross-verifies their answers against external evidence, and picks the most reliable one.

Built as part of my MTech thesis at IIIT Pune.

![License](https://img.shields.io/badge/license-MIT-blue.svg)

![Architecture](architecture.png)

## What Changed from V1

V1 queried 4 LLMs and picked the best answer using cosine similarity between responses. The problem? Models trained on similar data agree on the same wrong answers. High consensus ≠ correct answer.

V2 fixes this by not just counting votes — it verifies claims against external sources.

### Scoring: V1 vs V2

**V1** scored responses using:
```
score = cosine_similarity(response, other_responses) * 0.5
      + wikipedia_cosine_similarity * 0.3
      + sentiment_clarity * 0.2
```
Wikipedia verification was also cosine-based — "sky is blue" vs "sky is not blue" would score HIGH similarity because the words overlap. That's wrong.

**V2** replaced cosine-based evidence checking with NLI (Natural Language Inference):
```
score = nli_evidence_score * 0.5
      + embedding_consensus * 0.3
      + sentiment_clarity * 0.2
```
NLI uses a cross-encoder (DeBERTa) that actually understands contradiction. "Sky is blue" vs "sky is not blue" now correctly returns CONTRADICTION instead of high similarity.

### New in V2

- **NLI verification** — `nli-deberta-v3-small` classifies evidence as entailment/contradiction/neutral instead of relying on cosine similarity
- **Web search fallback** — when Wikipedia has no relevant page, Serper.dev provides real-time search snippets as evidence
- **Semantic cache** — identical/near-identical questions (cosine > 0.92) return cached results instantly instead of re-querying all models
- **5 models instead of 4** — added Qwen3 32B alongside Gemini 2.5 Flash, Llama 3.3 70B, GPT-OSS 120B, Llama 4 Scout 17B
- **Confidence signal** — the system now flags when it's uncertain. V1 served every answer with equal confidence, even wrong ones
- **SSE streaming** — frontend shows real-time progress instead of a loading spinner
- **Full UI rewrite** — React 19 + Chakra UI with light/dark mode, score rings, evidence display, collapsible model responses

### What Didn't Work

- **Consensus score can mislead** — when all models hallucinate the same thing, consensus is high but the answer is wrong. NLI helps but doesn't fully solve this
- **Web search adds noise on non-factual topics** — for math, linguistics, and abstract reasoning, web snippets sometimes hurt more than help
- **Sentiment as "clarity"** — using DistilBERT sentiment analysis as a proxy for response quality is a stretch. It's the weakest signal in the pipeline
- **Speed** — V1 returned answers in ~0.3s. V2 takes 15-20s because of 5 parallel model calls + evidence retrieval + NLI scoring
- **Free-tier model quality** — the ceiling is limited. Paid models (GPT-4o, Claude) would score significantly higher

## Tech Stack

| Layer | Tech |
|---|---|
| Backend | Node.js, Express.js, TypeScript |
| Frontend | React 19, Vite 7, Chakra UI |
| NLI | nli-deberta-v3-small (via Transformers.js / ONNX) |
| Embeddings | all-MiniLM-L6-v2 (384-dim, via Transformers.js) |
| Sentiment | distilbert-base-uncased-finetuned-sst-2-english (via Transformers.js) |
| Cache | In-memory semantic cache (cosine threshold 0.92) |
| Evidence | Wikipedia API, Serper.dev |
| DB | SQLite via Prisma |
| Validation | Zod |
| Models | Gemini 2.5 Flash, Llama 3.3 70B, GPT-OSS 120B, Llama 4 Scout 17B, Qwen3 32B |

All models run on free tiers (Google AI Studio, Groq). ML inference (NLI, embeddings, sentiment) runs locally via Transformers.js ONNX runtime — no Python required.

## Project Structure

```
├── backend/
│   ├── prisma/              # DB schema
│   └── src/
│       ├── config/          # env validation (Zod), logger (Winston), model configs
│       ├── controllers/     # aggregate, history, cache, config handlers
│       ├── services/        # evaluator, nli, evidence, sentiment, embeddings, llm providers, cache
│       ├── repositories/    # history CRUD (Prisma)
│       ├── routes/          # versioned API routes
│       ├── middleware/      # auth (Bearer token)
│       ├── validators/      # Zod request schemas
│       ├── errors/          # custom error classes
│       ├── utils/           # correlation IDs, math, error handler
│       ├── types/           # shared TypeScript types
│       ├── dto/             # data transfer objects
│       ├── db/              # Prisma client
│       └── index.ts         # entry point
├── frontend/
│   ├── src/
│   │   ├── components/      # SearchBar, ResultCard, ProgressSteps, HistoryDrawer, ScoreRing, Logo
│   │   ├── theme.js         # Chakra semantic tokens (light/dark)
│   │   └── App.jsx
│   └── public/
├── .gitignore
├── LICENSE
└── Readme.md
```

## Setup

### Prerequisites

- Node.js 18+
- API keys (free tiers work):
  - **Groq** — [console.groq.com](https://console.groq.com) (Llama 3.3, GPT-OSS, Llama 4 Scout, Qwen3)
  - **Google AI Studio** — [aistudio.google.com](https://aistudio.google.com) (Gemini 2.5 Flash)
  - **Serper.dev** *(optional)* — [serper.dev](https://serper.dev) (web search fallback)

### Backend

```bash
git clone https://github.com/ltpatil/LLM-Assemble.git
cd LLM-Assemble/backend

npm install
npx prisma generate
npx prisma db push
```

First run downloads ~300MB of ONNX models (cached in `.cache/models/` after that):
- all-MiniLM-L6-v2 (embeddings)
- nli-deberta-v3-small (NLI cross-encoder)
- distilbert-base-uncased-finetuned-sst-2-english (sentiment)

Set up environment variables:

```bash
cp .env.example .env
```

Open `.env` and fill in:

```env
AGGREGATOR_TOKEN="pick-any-secret-string"
GOOGLE_API_KEY="your-google-ai-studio-key"
GROQ_API_KEY="your-groq-api-key"
SERPER_API_KEY="your-serper-key"              # optional
```

Start the server:

```bash
npm run dev
```

Backend runs at `http://127.0.0.1:8000`. Hit `/` to verify — you should see `{"status":"LLMASSEMBLE API is running","version":"2.0.0"}`.

### Frontend

```bash
cd frontend
npm install
```

Set up frontend env:

```bash
cp .env.example .env
```

Open `frontend/.env` and set the same token:

```env
VITE_API_URL=http://localhost:8000
VITE_API_TOKEN="pick-any-secret-string"       # must match AGGREGATOR_TOKEN in backend
```

Start the dev server:

```bash
npm run dev
```

Frontend opens at `http://localhost:5173`.

## API

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | No | Health check |
| POST | `/api/aggregate` | Bearer | Query all models and return scored result |
| POST | `/api/aggregate/stream` | Bearer | Same as above, but SSE streaming |
| GET | `/api/history` | Bearer | Past query results |
| DELETE | `/api/history/:id` | Bearer | Delete a history entry |
| POST | `/api/cache/clear` | Bearer | Clear the semantic cache |
| POST | `/api/config/override` | Bearer | Toggle NLI, web search, Gemini at runtime |

## License

MIT
