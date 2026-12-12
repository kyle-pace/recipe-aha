// The first search on a visit, at recipeaha.com/api/search. The search page downloads every
// recipe and searches them in the browser, but on a slow connection that takes a while. If
// someone searches before it's done, the page sends just the words here and draws what comes
// back, then switches to its own search the moment the recipes are in (src/scripts/search.ts).
// Nothing about the request is kept or logged.
//
// POST, with the words in a small JSON body, so they never appear in an address that a log or
// a cache could keep:  {"q": "mapo tofu"}
// The answer is the MCP's search (src/mcp/search.mjs, firstSearch), cut down to cards.

import type { APIRoute } from 'astro';
import { firstSearch } from '../../mcp/search.mjs';
import { loadIndex } from '../../mcp/load-index';
import { readJson } from '../../chat/request.mjs';

export const prerender = false;

const MAX_BODY = 1024;
const MAX_Q = 200;
const HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const reply = (status: number, value: unknown) => new Response(JSON.stringify(value), { status, headers: HEADERS });

export const POST: APIRoute = async ({ request }) => {
  // Reading stops the moment the body passes MAX_BODY, whatever its content-length says.
  const read = await readJson(request, MAX_BODY);
  if (read.error) {
    const said = read.status === 413 || read.status === 415;
    return reply(said ? read.status : 400, { error: said ? read.error : 'Send JSON: {"q": "mapo tofu"}' });
  }
  const q = (read.value as { q?: unknown } | null)?.q;
  if (typeof q !== 'string' || !q.trim()) return reply(400, { error: 'Send JSON: {"q": "mapo tofu"}' });
  try {
    return reply(200, firstSearch(await loadIndex(new URL(request.url).origin), q.trim().slice(0, MAX_Q)));
  } catch {
    return reply(503, { error: 'Could not search right now. Try again in a minute.' });
  }
};

// Anything else (a browser opening the address) gets a short note instead of an error page.
export const ALL: APIRoute = () =>
  new Response(JSON.stringify({ about: 'POST {"q": "words"} for the search page’s first results. See https://recipeaha.com/about/' }), {
    status: 405,
    headers: { ...HEADERS, allow: 'POST' },
  });
