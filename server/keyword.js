// Keyword search (BM25) over the passages. It complements vector search:
// exact terms such as "Matter", "Strands" or "pytest" always match here,
// even when the embedding places the question somewhere unhelpful.
import { tokens } from './embed.js';

const K1 = 1.2, B = 0.75;

export function buildKeywordIndex(chunks) {
  const docs = chunks.map((c) => {
    const terms = tokens(c.text), tf = new Map();
    for (const t of terms) tf.set(t, (tf.get(t) || 0) + 1);
    return { id: c.id, tf, len: terms.length };
  });
  const df = new Map();
  for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) || 0) + 1);
  const avgLen = docs.reduce((s, d) => s + d.len, 0) / (docs.length || 1);
  return { docs, df, avgLen, n: docs.length };
}

// Returns [{ id, score, matched, rare, coverage }] best first, only for passages that
// share at least one term with the query. `matched` counts distinct query
// terms found; `rare` is true when one of them appears in very few passages.
export function keywordSearch(kw, query) {
  const terms = [...new Set(tokens(query))];
  const idf = (t) => { const n = kw.df.get(t) || 0; return Math.log(1 + (kw.n - n + 0.5) / (n + 0.5)); };
  // How much of the query's weight a passage accounts for. Words that appear
  // nowhere in the passages weigh the most, so "write a poem about cats"
  // scores low even though "write" matches something.
  const total = terms.reduce((sum, t) => sum + idf(t), 0) || 1;
  const out = [];
  for (const d of kw.docs) {
    let score = 0, matched = 0, rare = false, covered = 0;
    for (const t of terms) {
      const f = d.tf.get(t);
      if (!f) continue;
      const n = kw.df.get(t);
      score += idf(t) * (f * (K1 + 1)) / (f + K1 * (1 - B + B * d.len / kw.avgLen));
      matched++; covered += idf(t);
      if (n <= Math.max(2, Math.round(kw.n * 0.1))) rare = true;
    }
    if (matched) out.push({ id: d.id, score, matched, rare, coverage: covered / total });
  }
  return out.sort((a, b) => b.score - a.score);
}
