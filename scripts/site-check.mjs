// Checks that recipeaha.com is up and serving its build whole. Run by
// .github/workflows/site-check.yml after every push to main and every hour.
//
//   node scripts/site-check.mjs [--expect-commit <sha>] [--wait <seconds>]
//
// 1. Loads /build.json (written by scripts/stamp-build.mjs). With --expect-commit it waits,
//    up to --wait seconds, for Cloudflare to finish building and serve that commit.
// 2. Loads each key page listed there and compares it byte for byte with the build: catches a
//    page served empty, cut short, or left over from another build.
// 3. Runs a real search (POST /api/search, "chicken") and expects recipes back: catches the
//    Worker or the recipe index failing even when the pages are fine.
//
// Prints what it found as JSON on the last line (for the workflow's Discord step) and exits 1
// when anything is wrong.

import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const SITE = 'https://recipeaha.com';

const fingerprint = (buf) => ({ bytes: buf.byteLength, sha256: createHash('sha256').update(buf).digest('hex') });
const n = (x) => x.toLocaleString('en-US');

// What's wrong with one live page, in words, or null when it matches the build.
export function pageProblem(path, expected, live) {
  if (live.error) return `${path}: couldn't load it (${live.error})`;
  if (live.status !== 200) return `${path}: HTTP ${live.status}`;
  if (live.bytes === 0) return `${path}: served as an empty file (built at ${n(expected.bytes)} bytes)`;
  if (live.bytes !== expected.bytes || live.sha256 !== expected.sha256) {
    return `${path}: doesn't match the build (${n(live.bytes)} bytes live, ${n(expected.bytes)} built)`;
  }
  return null;
}

// What's wrong with a search answer, or null when it found recipes.
export function searchProblem(res) {
  if (res.error) return `Search: couldn't reach it (${res.error})`;
  if (res.status !== 200) return `Search: HTTP ${res.status}`;
  const count = Array.isArray(res.body?.recipes) ? res.body.recipes.length : 0;
  if (!count) return 'Search: "chicken" found no recipes';
  return null;
}

// Is /build.json usable? Returns a problem in words, or null.
export function stampProblem(stamp, expectCommit) {
  if (stamp.error) return `build.json: couldn't load it (${stamp.error})`;
  if (stamp.status !== 200) return `build.json: HTTP ${stamp.status}`;
  if (!stamp.body?.files || !Object.keys(stamp.body.files).length) return 'build.json: has no pages listed';
  if (expectCommit && stamp.body.commit !== expectCommit) {
    return `The deploy didn't land: the live site is still ${String(stamp.body.commit || 'unknown').slice(0, 7)}, not ${expectCommit.slice(0, 7)}`;
  }
  return null;
}

async function get(path, { json = false, init = {} } = {}) {
  const url = `${SITE}${path}${path.includes('?') ? '&' : '?'}site-check=${Date.now()}`;
  try {
    const res = await fetch(url, { headers: { 'cache-control': 'no-cache', ...(init.headers ?? {}) }, ...init, signal: AbortSignal.timeout(30_000) });
    const buf = Buffer.from(await res.arrayBuffer());
    const out = { status: res.status, ...fingerprint(buf) };
    if (json) { try { out.body = JSON.parse(buf.toString('utf8')); } catch { out.body = null; } }
    return out;
  } catch (e) {
    return { error: e.message ?? String(e) };
  }
}

// The whole check. `load` and `sleep` are swappable for tests.
export async function checkSite({ expectCommit = '', waitSeconds = 0, everySeconds = 30, load = get, sleep } = {}) {
  sleep ??= (ms) => new Promise((r) => setTimeout(r, ms));
  const deadline = Date.now() + waitSeconds * 1000;
  let stamp, problem;
  for (;;) {
    stamp = await load('/build.json', { json: true });
    problem = stampProblem(stamp, expectCommit);
    if (!problem || Date.now() + everySeconds * 1000 > deadline) break;
    console.log(`Waiting for the deploy: ${problem}`);
    await sleep(everySeconds * 1000);
  }
  const problems = problem ? [problem] : [];
  // A stale build.json still lists real pages for that older build, so check them anyway.
  const files = stamp.body?.files ?? {};
  for (const [path, expected] of Object.entries(files)) {
    let p = pageProblem(path, expected, await load(path));
    // One retry, in case a deploy landed between reading build.json and the page.
    if (p) { await sleep(5000); p = pageProblem(path, expected, await load(path)); }
    if (p) problems.push(p);
  }
  // Search can answer 503 for a few seconds right after a deploy, while a fresh Worker loads
  // the index (seen on the check's first run, 2026-12-13), so it gets three tries, 15 s apart.
  let s;
  for (let attempt = 1; attempt <= 3; attempt++) {
    s = searchProblem(await load('/api/search', {
      json: true,
      init: { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: 'chicken' }) },
    }));
    if (!s) break;
    if (attempt < 3) { console.log(`Search try ${attempt}: ${s}`); await sleep(15_000); }
  }
  if (s) problems.push(s);
  return { commit: stamp.body?.commit ?? '', pages: Object.keys(files).length, problems };
}

const args = process.argv.slice(2);
const opt = (name, fallback = '') => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] ?? fallback : fallback; };

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const result = await checkSite({ expectCommit: opt('expect-commit'), waitSeconds: Number(opt('wait', '0')) });
  if (result.problems.length) {
    console.error(`::error::recipeaha.com has problems:\n${result.problems.join('\n')}`);
  } else {
    console.log(`recipeaha.com is fine: build ${result.commit.slice(0, 7)}, ${result.pages} key pages match, search works.`);
  }
  console.log(JSON.stringify(result));
  process.exit(result.problems.length ? 1 : 0);
}
