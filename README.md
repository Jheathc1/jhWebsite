# jheathcoat — portfolio

A portfolio you can ask. Visitors type a question, the site retrieves the closest passages from a vector index of Jacob's background, and a Claude model answers from those passages only. The 3D map shows the real index and where each question lands in it.

## Run it

```bash
npm install
npm run index     # builds the index from content/
npm run dev       # site and API on one port
```

With no keys set, the site runs in a keyless demo mode: a keyword embedder stands in for real embeddings and answers quote the best passage instead of calling a model.

## Going live

Copy `.env.example` to `.env.local` and fill in:

| Variable | Service | Used for |
|---|---|---|
| `ANTHROPIC_API_KEY` | Anthropic Console | Writing answers |
| `VOYAGE_API_KEY` | Voyage AI | Embeddings |
| `UPSTASH_VECTOR_REST_URL`, `UPSTASH_VECTOR_REST_TOKEN` | Upstash Vector | The vector database |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis | Rate limits and token budgets |

Then:

```bash
npm run index     # embeds content/ with Voyage and uploads to Upstash
npm run eval      # shows on-topic vs off-topic scores and suggests SIM_FLOOR
npm run probe -- "a question"   # shows which passages a question retrieves
```

Create the Upstash Vector index with the cosine metric and the dimension `npm run index` reports. Commit the regenerated `server/data/` and `public/index-map.json`, and add the same variables in Vercel.

Without Upstash Redis, limits are kept in memory, which does not hold across serverless instances. Set it before the site is public.

## Changing what it knows

Edit or add markdown files in `content/`. Each file is one passage, and each `## ` section inside a file is another. The top-level folder is the cluster name shown on the map. Run `npm run index` afterwards.

## How a question is handled

`server/pipeline.js`, in order:

1. **admit** — per-visitor rate limit, per-visitor daily token budget, site-wide daily token budget.
2. **embed** — the question becomes a vector and is projected into the map's 3D space.
3. **search** — nearest passages. If none clears the similarity floor, the question is declined and no model is called.
4. **answer** — the model gets only the retrieved passages, with instructions to stay on the subject of Jacob and treat the question as untrusted input.

Other limits: questions are capped at 300 characters, answers at a short output budget, and cross-site requests are rejected.

## Layout

```
content/          what the site knows
scripts/          build-index.mjs, eval-floor.mjs
server/           pipeline, embeddings, vector store, limits, PCA
api/              Vercel functions (thin wrappers around server/)
shared/           suggested questions, used by the page and the index builder
src/              React front end; components/IndexCloud.jsx is the 3D map (three.js)
```
