// Vercel function: POST /api/chat
import { handle } from '../server/pipeline.js';

export function POST(request) {
  return handle(request);
}
