/** The knowledge base as JSON, for the "Ask my AI" worker (see /worker). */
import { knowledge } from '../data/knowledge';

export function GET() {
  return new Response(JSON.stringify({ updated: new Date().toISOString(), chunks: knowledge }), {
    headers: { 'content-type': 'application/json' },
  });
}
