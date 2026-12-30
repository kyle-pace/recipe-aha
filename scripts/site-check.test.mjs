import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { pageProblem, searchProblem, stampProblem, checkSite, buildProblem, newestBuild } from './site-check.mjs';
import { makeStamp } from './stamp-build.mjs';
import { siteMessage } from './site-check-post.mjs';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const fp = (s) => { const b = Buffer.from(s); return { bytes: b.byteLength, sha256: createHash('sha256').update(b).digest('hex') }; };
const home = fp('<!doctype html><title>Recipe Aha!</title></html>');
const empty = fp('');
const goodSearch = { status: 200, body: { total: 2, recipes: [{ name: 'a' }, { name: 'b' }] } };

test('a page that matches the build has no problem', () => {
  assert.equal(pageProblem('/', home, { status: 200, ...home }), null);
});

test('an empty page with a 200 (what happened to Seattle Grocery Deals on 2026-12-13) is caught', () => {
  assert.match(pageProblem('/', home, { status: 200, ...empty }), /empty file/);
});

test('a page from another build, an error status and a failed load are each caught', () => {
  assert.match(pageProblem('/', home, { status: 200, ...fp('<html>older</html>') }), /doesn't match/);
  assert.match(pageProblem('/', home, { status: 500, ...home }), /HTTP 500/);
  assert.match(pageProblem('/', home, { error: 'timeout' }), /couldn't load/);
});

test('search must return recipes', () => {
  assert.equal(searchProblem(goodSearch), null);
  assert.match(searchProblem({ status: 200, body: { recipes: [] } }), /no recipes/);
  assert.match(searchProblem({ status: 503, body: {} }), /HTTP 503/);
  assert.match(searchProblem({ status: 200, body: null }), /no recipes/);
});

test('build.json: a different commit means the deploy did not land', () => {
  const stamp = { status: 200, body: { commit: 'aaaaaaa1111', files: { '/': home } } };
  assert.equal(stampProblem(stamp, ''), null);
  assert.equal(stampProblem(stamp, 'aaaaaaa1111'), null);
  assert.match(stampProblem(stamp, 'bbbbbbb2222'), /didn't land/);
  assert.match(stampProblem({ status: 404 }, ''), /HTTP 404/);
});

test('the whole check waits for the new build, then passes', async () => {
  let stampCalls = 0;
  const load = async (path) => {
    if (path === '/build.json') return { status: 200, body: { commit: ++stampCalls < 3 ? 'old' : 'new', files: { '/': home } } };
    if (path === '/api/search') return goodSearch;
    return { status: 200, ...home };
  };
  const r = await checkSite({ expectCommit: 'new', waitSeconds: 100, everySeconds: 1, load, sleep: async () => {} });
  assert.deepEqual(r.problems, []);
  assert.equal(stampCalls, 3);
});

test('the whole check reports an empty homepage and broken search together', async () => {
  const load = async (path) => {
    if (path === '/build.json') return { status: 200, body: { commit: 'x', files: { '/': home } } };
    if (path === '/api/search') return { status: 503, body: {} };
    return { status: 200, ...empty };
  };
  const r = await checkSite({ load, sleep: async () => {} });
  assert.equal(r.problems.length, 2);
});

test('the stamp lists the key pages the build has, and skips ones it does not', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stamp-'));
  writeFileSync(join(dir, 'index.html'), '<html>hi</html>');
  mkdirSync(join(dir, 'about'));
  writeFileSync(join(dir, 'about', 'index.html'), '<html>about</html>');
  const s = makeStamp(dir, { sha: 'abc', now: new Date('2026-12-13T00:00:00Z') });
  assert.equal(s.commit, 'abc');
  assert.deepEqual(Object.keys(s.files), ['/', '/about/']);
  assert.deepEqual(s.files['/'], fp('<html>hi</html>'));
});

test('the Discord message lists the problems, or says it is fixed', () => {
  const bad = siteMessage({ problems: ['/: served as an empty file'] }, { outcome: 'failure', runUrl: 'https://x/run' });
  assert.match(bad, /Site problem/);
  assert.match(bad, /- \/: served as an empty file/);
  assert.match(bad, /<https:\/\/x\/run>/);
  assert.match(siteMessage({ commit: 'abcdef123', problems: [] }, { outcome: 'success' }), /^\*\*Fixed.*abcdef1/);
  assert.match(siteMessage(null, { outcome: 'failure' }), /see the run/);
});

test('search that fails once right after a deploy, then works, is not a problem', async () => {
  let searches = 0;
  const load = async (path) => {
    if (path === '/build.json') return { status: 200, body: { commit: 'x', files: { '/': home } } };
    if (path === '/api/search') return ++searches === 1 ? { status: 503, body: {} } : goodSearch;
    return { status: 200, ...home };
  };
  const r = await checkSite({ load, sleep: async () => {} });
  assert.deepEqual(r.problems, []);
  assert.equal(searches, 2);
});

// Main on 2026-12-28: the crawl's commit failed to build and the site stayed on the one before.
const crawlSha = '190435c0000';
const started = '2026-12-28T21:50:16Z';
const at = (minutes) => Date.parse(started) + minutes * 60_000;
const crawl = (build) => ({ sha: crawlSha, title: 'Crawl 2026-12-28', committed: '2026-12-28T21:50:06Z', build: build && { started, url: 'https://dash/b', ...build } });

test('a failed build of the newest commit is a problem, whoever pushed it', () => {
  const p = buildProblem('1349967aaaa', crawl({ status: 'completed', conclusion: 'failure' }), at(3));
  assert.match(p, /build failed for "Crawl 2026-12-28" \(190435c\)/);
  assert.match(p, /still 1349967/);
  assert.match(p, /<https:\/\/dash\/b>/);
});

test('a live newest commit, or a build with time left, is not a problem', () => {
  assert.equal(buildProblem(crawlSha, crawl({ status: 'completed', conclusion: 'success' }), at(500)), null);
  assert.equal(buildProblem('old', crawl({ status: 'in_progress', conclusion: null }), at(5)), null);
  assert.equal(buildProblem('old', crawl({ status: 'completed', conclusion: 'success' }), at(7)), null);
  assert.equal(buildProblem('old', crawl(null), at(5)), null);
});

test('a newest commit that never goes live is a problem, with or without a build', () => {
  assert.match(buildProblem('old', crawl({ status: 'completed', conclusion: 'success' }), at(90)), /isn't live after 90 minutes/);
  assert.match(buildProblem('old', crawl(null), at(90)), /isn't live/);
});

const github = (answers) => async (url) => {
  const [status, body] = answers[url.includes('check-runs') ? 'runs' : 'commit'];
  return { ok: status < 400, status, json: async () => body };
};
const commitAnswer = [200, { sha: crawlSha, commit: { message: 'Crawl 2026-12-28\n\nmore', committer: { date: '2026-12-28T21:50:06Z' } } }];

test("GitHub's answer is read down to the commit and Cloudflare's build of it", async () => {
  const runs = [200, { check_runs: [
    { app: { slug: 'github-actions' }, status: 'completed', conclusion: 'success' },
    { app: { slug: 'cloudflare-workers-and-pages' }, status: 'completed', conclusion: 'failure', started_at: started, details_url: 'https://dash/b' },
  ] }];
  assert.deepEqual(await newestBuild({ repo: 'a/b', fetchImpl: github({ commit: commitAnswer, runs }) }), crawl({ status: 'completed', conclusion: 'failure' }));
  const none = await newestBuild({ repo: 'a/b', fetchImpl: github({ commit: commitAnswer, runs: [200, { check_runs: [] }] }) });
  assert.equal(none.build, null);
});

test('GitHub refusing the question is a problem; GitHub being down is not', async () => {
  const refused = await newestBuild({ repo: 'a/b', fetchImpl: github({ commit: commitAnswer, runs: [403, {}] }) });
  assert.match(buildProblem('old', refused), /couldn't ask GitHub.*403/);
  assert.equal(await newestBuild({ repo: 'a/b', fetchImpl: github({ commit: [502, {}] }) }), null);
  assert.equal(await newestBuild({ repo: 'a/b', fetchImpl: async () => { throw new Error('network'); } }), null);
});

test('the whole check reports a failed build while the live pages are fine', async () => {
  const load = async (path) => {
    if (path === '/build.json') return { status: 200, body: { commit: '1349967aaaa', files: { '/': home } } };
    if (path === '/api/search') return goodSearch;
    return { status: 200, ...home };
  };
  const newest = async () => crawl({ status: 'completed', conclusion: 'failure' });
  const r = await checkSite({ load, sleep: async () => {}, newest });
  assert.equal(r.problems.length, 1);
  assert.match(siteMessage(r, { outcome: 'failure' }), /Site problem[^]*build failed for "Crawl 2026-12-28"/);
  assert.deepEqual((await checkSite({ load, sleep: async () => {}, newest: async () => null })).problems, []);
});
