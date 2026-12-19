// Text -> vector. Two embedders:
//   voyage:<model>   real embeddings from Voyage AI (needs VOYAGE_API_KEY)
//   local-hash   a keyword-hashing stand-in so the site runs with no keys
// The index records which one built it, and queries must use the same one.

const STOP = new Set(('a an and are as at be but by for from has have he her his i in is it its me my of on or our she ' +
  'so that the their them they this to was we were what when where which who why will with you your about does do did how ' +
  'jacob heathcoat jacobs tell can could would should please him').split(' '));

const LOCAL_DIM = 2048;

// A few everyday words mapped onto the vocabulary the passages use, so the
// keyless embedder copes with the most common questions.
const ALSO = {
  now: ['current', 'position', 'role'], currently: ['current', 'position'], job: ['position', 'role'], stack: ['skills', 'programming', 'languages', 'backend'],
  tech: ['skills', 'programming'], technologies: ['skills'], school: ['education', 'university', 'degree'], college: ['education', 'university'],
  study: ['education', 'degree'], studied: ['education', 'degree'], based: ['lives', 'indiana'], located: ['lives', 'indiana'], live: ['lives', 'indiana'],
  contact: ['email', 'reach'], hire: ['email', 'reach'], built: ['project'], build: ['project'], projects: ['project'], software: ['career', 'path'],
};

export function tokens(text) {
  return text.toLowerCase().replace(/[^a-z0-9+#.\s-]/g, ' ').split(/[\s-]+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ''))
    .filter((w) => w.length > 1 && !STOP.has(w))
    .flatMap((w) => [w, ...(ALSO[w] || [])])
    .map((w) => (w.length > 4 ? w.replace(/(ing|ers|er|ed|es|s)$/, '') : w));
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function localEmbed(text) {
  const v = new Array(LOCAL_DIM).fill(0);
  const words = tokens(text);
  const grams = words.concat(words.slice(1).map((w, i) => words[i] + '_' + w));
  for (const g of grams) {
    const h = hash(g);
    v[h % LOCAL_DIM] += (h >>> 16) & 1 ? 1 : -1;
  }
  const norm = Math.hypot(...v) || 1;
  return v.map((x) => x / norm);
}

async function voyageEmbed(texts, kind, model) {
  const res = await fetch('https://api.voyageai.com/v1/embeddings', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.VOYAGE_API_KEY}` },
    body: JSON.stringify({ input: texts, model, input_type: kind }),
  });
  if (!res.ok) {
    const err = new Error(`Voyage embeddings request failed with status ${res.status}`);
    err.busy = res.status === 429;
    throw err;
  }
  const body = await res.json();
  return { vectors: body.data.map((d) => d.embedding), tokens: body.usage?.total_tokens ?? 0 };
}

// kind is "document" when indexing and "query" when searching.
export async function embed(texts, kind, embedder) {
  if (embedder === 'local-hash') return { vectors: texts.map(localEmbed), tokens: 0 };
  if (embedder.startsWith('voyage:')) {
    if (!process.env.VOYAGE_API_KEY) throw new Error('The index was built with Voyage embeddings but VOYAGE_API_KEY is not set.');
    return voyageEmbed(texts, kind, embedder.slice('voyage:'.length));
  }
  throw new Error(`Unknown embedder "${embedder}"`);
}

export function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return dot / (Math.sqrt(na * nb) || 1);
}

// Optional text put in front of each question before embedding. Off by
// default: naming the subject was tested and made off-topic questions score
// higher, which weakens the similarity floor.
export function asQuery(question) {
  const prefix = process.env.QUERY_PREFIX ?? '';
  return prefix ? `${prefix} ${question}` : question;
}
