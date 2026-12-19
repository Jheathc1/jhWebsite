// Abuse and cost limits: a per-visitor rate limit, a per-visitor daily token
// budget, and a site-wide daily token budget that acts as a hard spend cap.
// Backed by Upstash Redis when configured, otherwise by process memory
// (good enough for local development; not shared between serverless instances).
import { createHash } from 'node:crypto';
import { available, settings } from './config.js';

const memory = new Map();
let redis, limiter;

async function backend() {
  if (!available().redis) return null;
  if (!redis) {
    const [{ Redis }, { Ratelimit }] = await Promise.all([import('@upstash/redis'), import('@upstash/ratelimit')]);
    const s = settings();
    redis = Redis.fromEnv();
    limiter = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(s.questionsPerWindow, `${s.windowSeconds} s`), prefix: 'ask:rate' });
  }
  return redis;
}

// Visitors are keyed by a salted hash, so raw IP addresses are never stored.
export function visitorKey(ip) {
  return createHash('sha256').update(`${process.env.VISITOR_SALT || 'jh-site'}:${ip}`).digest('hex').slice(0, 24);
}

const day = () => new Date().toISOString().slice(0, 10);
const keys = (visitor) => ({ v: `ask:tok:v:${visitor}:${day()}`, g: `ask:tok:g:${day()}` });

async function readTokens(visitor) {
  const k = keys(visitor), db = await backend();
  if (db) {
    const [v, g] = await db.mget(k.v, k.g);
    return { visitor: Number(v) || 0, global: Number(g) || 0 };
  }
  return { visitor: memory.get(k.v) || 0, global: memory.get(k.g) || 0 };
}

async function rateOk(visitor) {
  const s = settings(), db = await backend();
  if (db) return (await limiter.limit(visitor)).success;
  const key = `rate:${visitor}`, now = Date.now();
  const recent = (memory.get(key) || []).filter((t) => now - t < s.windowSeconds * 1000);
  if (recent.length >= s.questionsPerWindow) { memory.set(key, recent); return false; }
  recent.push(now); memory.set(key, recent);
  return true;
}

// Decide whether this visitor may ask another question right now.
export async function admit(visitor) {
  const s = settings(), used = await readTokens(visitor);
  const budget = { used: used.visitor, limit: s.visitorDailyTokens };
  if (used.global >= s.globalDailyTokens) return { ok: false, reason: 'site', budget };
  if (used.visitor >= s.visitorDailyTokens) return { ok: false, reason: 'budget', budget };
  if (!(await rateOk(visitor))) return { ok: false, reason: 'rate', budget };
  return { ok: true, budget };
}

// Record tokens spent and return the visitor's updated budget.
export async function charge(visitor, tokens) {
  const s = settings(), k = keys(visitor), db = await backend();
  let used;
  if (db) {
    const p = db.pipeline();
    p.incrby(k.v, tokens); p.expire(k.v, 172800); p.incrby(k.g, tokens); p.expire(k.g, 172800);
    const out = await p.exec();
    used = Number(out[0]) || 0;
  } else {
    used = (memory.get(k.v) || 0) + tokens;
    memory.set(k.v, used); memory.set(k.g, (memory.get(k.g) || 0) + tokens);
  }
  return { used: Math.min(used, s.visitorDailyTokens), limit: s.visitorDailyTokens };
}
