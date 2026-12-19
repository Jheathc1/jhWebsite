// Hybrid retrieval: vector search and keyword search, fused.
//
// Each method ranks the passages on its own; reciprocal-rank fusion then
// rewards passages that either method ranks highly. A passage found by both
// rises to the top, and one found by only one is still kept.
import index from './data/index.js';
import precomputed from './data/queries.js';
import { asQuery, embed } from './embed.js';
import { buildKeywordIndex, keywordSearch } from './keyword.js';
import { search } from './store.js';

const kw = buildKeywordIndex(index.chunks);
const byId = new Map(index.chunks.map((c) => [c.id, c]));
const RRF = 60, KEYWORD_WEIGHT = 0.7;

async function vectors(texts) {
  const need = texts.filter((t) => !precomputed[t.toLowerCase()]);
  let tokens = 0, fresh = [];
  if (need.length) {
    const out = await embed(need.map(asQuery), 'query', index.embedder);
    tokens = out.tokens; fresh = out.vectors;
  }
  return { tokens, list: texts.map((t) => precomputed[t.toLowerCase()] || fresh[need.indexOf(t)]) };
}

function fuse(vec, key) {
  const score = new Map();
  vec.forEach((h, i) => score.set(h.id, (score.get(h.id) || 0) + 1 / (RRF + i + 1)));
  key.forEach((h, i) => score.set(h.id, (score.get(h.id) || 0) + KEYWORD_WEIGHT / (RRF + i + 1)));
  const cos = new Map(vec.map((h) => [h.id, h.score])), kws = new Map(key.map((h) => [h.id, h]));
  return [...score.entries()].filter(([id]) => byId.has(id))
    .map(([id, rrf]) => ({ id, rrf, score: cos.has(id) ? Math.round(cos.get(id) * 1000) / 1000 : null, keyword: kws.has(id) }))
    .sort((a, b) => b.rrf - a.rrf);
}

// One or more queries in a single embedding request. With `keywordOnly`, or
// when the embedding service is rate limited, vector search is skipped.
export async function retrieve(queries, { keywordOnly = false } = {}) {
  let vecs = null, tokens = 0, degraded = keywordOnly;
  if (!keywordOnly) {
    try { const v = await vectors(queries); vecs = v.list; tokens = v.tokens; }
    catch (err) { if (!err || !err.busy) throw err; degraded = true; }
  }
  const results = [];
  for (let i = 0; i < queries.length; i++) {
    const vec = vecs ? (await search(vecs[i], index.chunks.length, index)).filter((h) => byId.has(h.id)) : [];
    const key = keywordSearch(kw, queries[i]);
    results.push({
      query: queries[i], vector: vecs ? vecs[i] : null, vec, key, ranked: fuse(vec, key),
      best: vec.length ? vec[0].score : 0,
      // A keyword match counts as strong evidence the question is about
      // Jacob when it hits a rare term and accounts for most of the query.
      strongKeyword: key.length > 0 && key[0].rare && key[0].coverage >= 0.6,
    });
  }
  return { results, tokens, degraded };
}

export const passage = (id) => byId.get(id);
export const allPassages = () => index.chunks;
export { index };
