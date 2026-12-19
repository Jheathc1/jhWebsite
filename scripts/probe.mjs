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
const { default: index } = await import('../server/data/index.js');
const { embed, asQuery } = await import('../server/embed.js');
const { search } = await import('../server/store.js');
const { floorFor, settings } = await import('../server/config.js');

const questions = process.argv.slice(2);
if (!questions.length) { console.log('Give one or more questions in quotes.'); process.exit(1); }
const s = settings(), floor = floorFor(index.embedder, s.floor);
// One embedding request for all questions, to stay inside provider rate limits.
const { vectors } = await embed(questions.map(asQuery), 'query', index.embedder);
for (let i = 0; i < questions.length; i++) {
  console.log(`\n${questions[i]}`);
  for (const h of await search(vectors[i], s.topK + 3, index)) {
    console.log(`  ${h.score >= floor ? 'used ' : 'below'} ${h.score.toFixed(3)}  ${h.id}`);
  }
}
console.log(`\nFloor ${floor}, top ${s.topK} above it are sent to the model.`);
