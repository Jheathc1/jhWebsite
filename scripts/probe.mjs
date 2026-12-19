// Shows which passages a question retrieves, and their scores.
//
//   npm run probe -- "What personal projects has he built?" "Another question"
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const f of ['.env.local', '.env']) {
  if (existsSync(path.join(root, f))) process.loadEnvFile(path.join(root, f));
}
const { retrieve, index } = await import('../server/retrieve.js');
const { floorFor, settings } = await import('../server/config.js');

const questions = process.argv.slice(2);
if (!questions.length) { console.log('Give one or more questions in quotes.'); process.exit(1); }
const s = settings(), floor = floorFor(index.embedder, s.floor);
// One embedding request for all questions, to stay inside provider rate limits.
const { results, degraded } = await retrieve(questions);
if (degraded) console.log('Embedding service unavailable: keyword search only.');
for (const r of results) {
  const scope = r.best >= floor ? 'in scope (similarity)' : r.strongKeyword ? 'in scope (keyword)' : 'out of scope';
  console.log(`\n${r.query}   [${scope}, best similarity ${r.best.toFixed(3)}]`);
  for (const h of r.ranked.slice(0, s.topK + 3)) {
    console.log(`  ${h.score === null ? '  -  ' : h.score.toFixed(3)}  ${h.keyword ? 'kw' : '  '}  ${h.id}`);
  }
}
console.log(`\nRanked by vector and keyword search combined. "kw" marks a keyword match. The top ${s.topK} go to the model first.`);
