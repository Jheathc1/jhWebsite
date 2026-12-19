// Nearest-passage search. Uses Upstash Vector when it is configured and the
// index was built with real embeddings; otherwise searches the vectors that
// ship with the site (fine for a corpus this small, and needs no account).
import { available } from './config.js';
import { cosine } from './embed.js';

let upstash;
async function upstashIndex() {
  if (!upstash) {
    const { Index } = await import('@upstash/vector');
    upstash = new Index({ url: process.env.UPSTASH_VECTOR_REST_URL, token: process.env.UPSTASH_VECTOR_REST_TOKEN });
  }
  return upstash;
}

export function usesUpstash(index) {
  return available().vector && index.embedder.startsWith('voyage:');
}

// Returns [{ id, score }] with score as cosine similarity, best first.
export async function search(vector, topK, index) {
  if (usesUpstash(index)) {
    const db = await upstashIndex();
    const hits = await db.query({ vector, topK, includeMetadata: false });
    // Upstash reports cosine scores normalised to 0..1 as (1 + cos) / 2.
    return hits.map((h) => ({ id: String(h.id), score: 2 * h.score - 1 }));
  }
  const { default: vectors } = await import('./data/vectors.js');
  return Object.entries(vectors)
    .map(([id, v]) => ({ id, score: cosine(vector, v) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export async function upsertAll(chunks, vectors) {
  const db = await upstashIndex();
  // Write the new vectors first and remove stale ones after, so the live
  // site is never searching an empty index while this runs.
  await db.upsert(chunks.map((c, i) => ({ id: c.id, vector: vectors[i], metadata: { title: c.title, cluster: c.cluster } })));
  const keep = new Set(chunks.map((c) => c.id)), stale = [];
  let cursor = '0';
  do {
    const page = await db.range({ cursor, limit: 200 });
    for (const v of page.vectors) if (!keep.has(String(v.id))) stale.push(String(v.id));
    cursor = String(page.nextCursor ?? '');
  } while (cursor && cursor !== '0');
  if (stale.length) await db.delete(stale);
}
