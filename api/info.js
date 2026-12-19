// Vercel function: GET /api/info — pipeline facts the page displays.
import { describe } from '../server/pipeline.js';

export function GET() {
  return new Response(JSON.stringify(describe()), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}
