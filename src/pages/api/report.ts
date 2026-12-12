// The contact form, at POST recipeaha.com/api/report: the website's form at /contact/
// (src/pages/contact.astro) and the iPhone and iPad app send a report here, and it becomes a
// request in Kyle's Jira Customer Service Management (src/report/jira.mjs).
//
//   {"kind": "wrong", "note": "...", "email"?: "...", "search"?: "q=dumplings",
//    "recipe"?: {"key", "name", "link", "source"}, "page"?: "/watch/",
//    "app"?: {"version", "build", "device", "os"}}
// answers {"ok": true} or {"error": "...", "reason"?: "..."}. What a report says is passed to
// Jira and nowhere else: nothing about it is logged here but a status and a short reason.
// Two rate limits (wrangler.jsonc) keep it from being used to flood the queue, and a field
// people never see catches simple bots.

import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { readJson, visitorKey } from '../../chat/request.mjs';
import { readReport, summaryFor, descriptionFor, REQUEST_TYPES, LABELS } from '../../report/report.mjs';
import { fileRequest } from '../../report/jira.mjs';

export const prerender = false;

const MAX_BODY = 8192;
const HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const reply = (status: number, value: unknown) => new Response(JSON.stringify(value), { status, headers: HEADERS });
const note = (status: number, reason: string) => console.warn(`report ${status} ${reason}`);

type Limiter = { limit(o: { key: string }): Promise<{ success: boolean }> };
type ReportEnv = { JIRA_EMAIL?: string; JIRA_API_TOKEN?: string; REPORT_PER_VISITOR?: Limiter; REPORT_EVERYONE?: Limiter };
const e = env as ReportEnv;

const UNAVAILABLE = 'Sending isn’t working right now. Please email mail@kylepace.net instead.';

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const body = await readJson(request, MAX_BODY);
  if ('error' in body) return reply(body.status ?? 400, { error: body.error });
  const read = readReport(body.value);
  if ('bot' in read) return reply(200, { ok: true });
  if (!read.report) return reply(read.status ?? 400, { error: read.error });

  // With no token or no rate limiter, reporting is off: it never runs unguarded.
  if (!e.JIRA_EMAIL || !e.JIRA_API_TOKEN) return (note(503, 'no_key'), reply(503, { error: UNAVAILABLE, reason: 'off' }));
  if (!e.REPORT_PER_VISITOR || !e.REPORT_EVERYONE) return (note(503, 'no_limiter'), reply(503, { error: UNAVAILABLE, reason: 'off' }));

  // The address is only the rate limit's key, in memory, never stored.
  const visitor = visitorKey(request.headers.get('cf-connecting-ip') || clientAddress);
  try {
    if (!(await e.REPORT_PER_VISITOR.limit({ key: visitor })).success) return reply(429, { error: 'That’s a lot of messages at once. Try again in a minute.', reason: 'busy' });
    if (!(await e.REPORT_EVERYONE.limit({ key: 'everyone' })).success) return reply(429, { error: 'Lots of messages are coming in. Try again in a minute.', reason: 'busy' });
  } catch {
    return (note(503, 'limiter_failed'), reply(503, { error: UNAVAILABLE, reason: 'off' }));
  }

  const r = read.report;
  const filed = await fileRequest(
    { summary: summaryFor(r), description: descriptionFor(r, { site: new URL(request.url).origin.replace('findish.now', 'recipeaha.com') }), email: r.email, requestType: REQUEST_TYPES[r.kind], label: LABELS[r.kind] },
    { email: e.JIRA_EMAIL, token: e.JIRA_API_TOKEN },
  );
  if (!filed.ok) return (note(502, filed.reason), reply(502, { error: UNAVAILABLE, reason: 'error' }));
  return reply(200, { ok: true });
};

export const ALL: APIRoute = () =>
  new Response(JSON.stringify({ about: 'POST a report: see https://recipeaha.com/contact/' }), {
    status: 405,
    headers: { ...HEADERS, allow: 'POST' },
  });
