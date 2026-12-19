// Runtime settings for the chat pipeline. Everything is read lazily so the
// same code works in a Vercel function, the Vite dev server and the scripts.

const num = (name, fallback) => {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && process.env[name] !== undefined && process.env[name] !== '' ? v : fallback;
};

export function settings() {
  return {
    // Model that writes the answers. Any current Claude model id works here.
    model: process.env.CHAT_MODEL || 'claude-opus-5-5',
    effort: process.env.CHAT_EFFORT || 'low',
    // Enough room for the model's thinking plus a short answer.
    maxOutputTokens: num('CHAT_MAX_TOKENS', 1500),
    // 'agent': the model starts from the best passages and can search again or
    // open passages itself. 'full': the model is given every passage up front.
    answerMode: process.env.ANSWER_MODE === 'full' ? 'full' : 'agent',
    // How many rounds of tool calls the model may make before it must answer.
    maxToolRounds: num('MAX_TOOL_ROUNDS', 3),
    embedModel: process.env.EMBED_MODEL || 'voyage-3.5-lite',
    topK: num('TOP_K', 5),
    // Cosine-similarity floor. Below it, the question is treated as out of
    // scope and no model call is made. Tune with `npm run eval`.
    floor: process.env.SIM_FLOOR === undefined || process.env.SIM_FLOOR === '' ? null : Number(process.env.SIM_FLOOR),
    maxQuestionChars: 300,
    maxHistoryTurns: 4,
    // Abuse and cost limits.
    questionsPerWindow: num('RATE_QUESTIONS', 8),
    windowSeconds: num('RATE_WINDOW_SECONDS', 600),
    visitorDailyTokens: num('VISITOR_DAILY_TOKENS', 60000),
    globalDailyTokens: num('GLOBAL_DAILY_TOKENS', 800000),
    allowedOrigins: (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  };
}

export function available() {
  return {
    llm: Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN),
    voyage: Boolean(process.env.VOYAGE_API_KEY),
    vector: Boolean(process.env.UPSTASH_VECTOR_REST_URL && process.env.UPSTASH_VECTOR_REST_TOKEN),
    redis: Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN),
  };
}

// Default floors differ because the two embedders score very differently.
export function floorFor(embedder, configured) {
  if (configured !== null && Number.isFinite(configured)) return configured;
  // Kept low on purpose: it only turns away questions that are plainly
  // unrelated. Borderline ones go to the model, which applies the scope rule.
  return embedder.startsWith('voyage') ? 0.36 : 0.12;
}
