# AI Writing Assistant

A TypeScript CLI writing assistant built with **LangChain**, **LangGraph**, **Google Gemini**, **Zod**, **local RAG style memory**, and **LangSmith** observability.

Give it any rough sentence or paragraph and it will:
- Fix grammar, spelling, and clarity issues.
- Rewrite your text in a chosen primary tone (`formal`, `casual`, `professional`, `friendly`, or `concise`) plus provide all tone variations.
- Retrieve your closest past preferred rewrites from local vector memory (RAG) so outputs match your personal style.
- Self-critique the draft in a LangGraph loop before returning the final result.

---

## Tech Stack

- **Runtime & Language:** Node.js (ESM) + TypeScript (`strict` mode)
- **LLM & Embeddings:** Google Gemini (`gemini-3.5-flash-lite` + `gemini-embedding-001`) via `@langchain/google-genai`
- **Orchestration:** `@langchain/langgraph` (`StateGraph` with conditional retry edge)
- **Structured Output:** `zod` + `.withStructuredOutput(...)`
- **Observability:** LangSmith (`LANGCHAIN_TRACING_V2`)

---

## Project Structure

```text
writing-assistant/
├── data/
│   └── style-memory.json       # Local vector store of saved style examples
├── src/
│   ├── 01-hello-gemini.ts      # Step 2: Basic Gemini call via LangChain
│   ├── 02-structured-polish.ts # Step 3: Zod structured output demo
│   ├── 03-langgraph-polish.ts  # Step 5: LangGraph pipeline runner
│   ├── 04-rag-polish.ts        # Step 7: Standalone RAG style-matching demo
│   ├── polish.ts               # Shared tones, Zod schema, and LangChain chain
│   ├── style-memory.ts         # Gemini embeddings + cosine similarity store
│   ├── graph-polish.ts         # 4-node LangGraph workflow (retrieve -> analyze -> rewrite -> critique)
│   └── cli.ts                  # Interactive CLI (RAG + LangGraph + save to memory)
├── .env.example                # Environment variable template
├── package.json
└── tsconfig.json
```

---

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
   *(On Windows PowerShell, use `npm.cmd install` if `.ps1` execution is restricted.)*

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and add your keys:
   ```env
   GOOGLE_API_KEY=your_gemini_api_key_here

   # Optional: LangSmith Observability
   LANGCHAIN_TRACING_V2=false
   LANGCHAIN_ENDPOINT=https://aws.api.smith.langchain.com
   LANGCHAIN_API_KEY=your_langsmith_api_key_here
   LANGCHAIN_PROJECT=writing-assistant
   ```

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run cli` | Run the full interactive CLI (RAG + LangGraph + save to style memory) |
| `npm run dev` | Run Step 2 basic Gemini hello-world (`src/01-hello-gemini.ts`) |
| `npm run step3` | Run Step 3 Zod structured output demo (`src/02-structured-polish.ts`) |
| `npm run step5` | Run Step 5 LangGraph pipeline (`src/03-langgraph-polish.ts`) |
| `npm run step7` | Run Step 7 standalone RAG demo (`src/04-rag-polish.ts`) |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |

*(On Windows PowerShell, replace `npm` with `npm.cmd`.)*

---

## How the LangGraph + RAG Pipeline Works

```text
START
  └─▶ retrieve  (embeds input, fetches top 2 similar rewrites from data/style-memory.json)
        └─▶ analyze   (identifies grammar, spelling, and clarity issues)
              └─▶ rewrite   (generates primary tone + formal/casual/professional/friendly variations)
                    └─▶ critique  (checks naturalness & meaning; loops back to rewrite once if needed)
                          └─▶ END
```

In `npm run cli`, after each rewrite you can choose `y` to save the result into `data/style-memory.json` so future rewrites adapt to your preferred phrasing.

---

## Troubleshooting

- **LangSmith `403 Forbidden`:** Make sure `LANGCHAIN_ENDPOINT` matches your LangSmith account region:
  - Standard US (GCP): `https://api.smith.langchain.com`
  - AWS US (`aws.smith.langchain.com`): `https://aws.api.smith.langchain.com`
  - EU (`eu.smith.langchain.com`): `https://eu.api.smith.langchain.com`
- **LangSmith `fetch failed` (offline / firewall):** Set `LANGCHAIN_TRACING_V2=false` in `.env` to run locally without tracing.