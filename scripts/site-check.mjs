// Checks that recipeaha.com is up and serving its build whole. Run by
// .github/workflows/site-check.yml after every push to main and every hour.
//
//   node scripts/site-check.mjs [--expect-commit <sha>] [--wait <seconds>] [--newest-build]
//
// 1. Loads /build.json (written by scripts/stamp-build.mjs). With --expect-commit it waits,
//    up to --wait seconds, for Cloudflare to finish building and serve that commit.
// 2. Loads each key page listed there and compares it byte for byte with the build: catches a
//    page served empty, cut short, or left over from another build.
// 3. Runs a real search (POST /api/search, "chicken") and expects recipes back: catches the
//    Worker or the recipe index failing even when the pages are fine.
// 4. With --newest-build (the hourly run), asks GitHub for the newest commit on main and how its
//    Cloudflare build went: catches a site that is up but no longer updating. The crawl's own
//    commits don't start the after-push check (GitHub doesn't run workflows for pushes made with
//    a workflow's token), so without this a crawl whose build fails goes unnoticed, as it did
//    from 2026-12-28 to 12-30.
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

// How long a commit may take to go live before it counts as stuck. A build takes 5 to 8 minutes.
export const BUILD_GRACE_MINUTES = 60;

// What's wrong with the newest build of main, in words, or null. `live` is the commit the site is
// serving and `newest` what newestBuild() found: { sha, title, committed, build }, where `build` is
// Cloudflare's check on that commit ({ status, conclusion, started, url }) or null if it has none.
export function buildProblem(live, newest, now = Date.now()) {
  if (newest.error) return `Newest build: couldn't ask GitHub about it (${newest.error})`;
  if (newest.sha === live) return null;
  const { sha, title, build } = newest;
  const what = `"${title}" (${sha.slice(0, 7)})`;
  const still = `The live site is still ${String(live || 'unknown').slice(0, 7)}`;
  const link = build?.url ? ` Build log: <${build.url}>` : '';
  if (build?.status === 'completed' && ['failure', 'timed_out'].includes(build.conclusion)) {
    return `The website build failed for ${what}, so its changes aren't live. ${still}.${link}`;
  }
  const minutes = (now - Date.parse(build?.started ?? newest.committed)) / 60_000;
  if (minutes > BUILD_GRACE_MINUTES) {
    return `${what} still isn't live after ${Math.floor(minutes)} minutes. ${still}.${link}`;
  }
  return null;
}

// Asks GitHub for main's newest commit and Cloudflare's build of it. Never throws. A refusal
// (4xx) comes back as { error }, because it means this check has stopped working. GitHub being
// down or unreachable comes back as null: that says nothing about the site, so the next run asks.
export async function newestBuild({ repo = process.env.GITHUB_REPOSITORY, token = process.env.GH_TOKEN, fetchImpl = fetch } = {}) {
  const ask = async (path) => {
    const res = await fetchImpl(`https://api.github.com/repos/${repo}/${path}`, {
      headers: { accept: 'application/vnd.github+json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { refused: res.status < 500 });
    return res.json();
  };
  try {
    const commit = await ask('commits/main');
    const { check_runs: runs } = await ask(`commits/${commit.sha}/check-runs?per_page=100`);
    const run = runs.find((r) => r.app?.slug === 'cloudflare-workers-and-pages');
    return {
      sha: commit.sha,
      title: commit.commit.message.split('\n')[0],
      committed: commit.commit.committer.date,
      build: run ? { status: run.status, conclusion: run.conclusion, started: run.started_at, url: run.details_url } : null,
    };
  } catch (e) {
    if (e.refused) return { error: e.message };
    console.log(`::warning::Couldn't ask GitHub about the newest build (${e.message ?? e}); the next run asks again.`);
    return null;
  }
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
export async function checkSite({ expectCommit = '', waitSeconds = 0, everySeconds = 30, load = get, sleep, newest = null } = {}) {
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
  // Asked after build.json, so a deploy landing in between can only make the live site look older
  // for one moment, which the grace period covers. Skipped when there's no commit to compare.
  const latest = newest && stamp.body?.commit ? await newest() : null;
  const stuck = latest && buildProblem(stamp.body.commit, latest);
  if (stuck) problems.push(stuck);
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
  const result = await checkSite({ expectCommit: opt('expect-commit'), waitSeconds: Number(opt('wait', '0')), newest: args.includes('--newest-build') ? newestBuild : null });
  if (result.problems.length) {
    console.error(`::error::recipeaha.com has problems:\n${result.problems.join('\n')}`);
  } else {
    console.log(`recipeaha.com is fine: build ${result.commit.slice(0, 7)}, ${result.pages} key pages match, search works.`);
  }
  console.log(JSON.stringify(result));
  process.exit(result.problems.length ? 1 : 0);
}
