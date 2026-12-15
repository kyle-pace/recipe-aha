// The crawl's #aha Discord report (crawler/lib/discord.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crawlMessage, postToDiscord } from '../lib/discord.mjs';

// Shaped like data/status.json after the 2026-12-13 crawl.
const status = {
  run: '2026-12-13T07:59:28.728Z',
  sources: {
    koreanbapsang: { id: 'koreanbapsang', result: 'ok', added: 2, count: 254 },
    woks: { id: 'woks', result: 'ok', added: 5, count: 1541 },
    camilamade: { id: 'camilamade', result: 'error', error: 'HTTP 403', added: 0 },
    old: { id: 'old', result: 'not run', added: 9 },
    gone: { id: 'gone', result: 'paused' },
  },
};
const run = 'https://github.com/kyle-pace/recipe-aha/actions/runs/1';

test('a clean run is one line with what it added', () => {
  const m = crawlMessage({ status, title: 'Crawl: all sites', runUrl: run });
  assert.match(m, /^Crawl: all sites: 7 new recipes from 3 sources, no problems\./);
  assert.match(m, /Run: <https:\/\/github\.com\/kyle-pace\/recipe-aha\/actions\/runs\/1>/);
});

test('problems are listed, with the counts after them', () => {
  const m = crawlMessage({ status, alerts: ['camilamade: failed (HTTP 403 for https://camilamade.com/sitemap_index.xml)'], title: 'Crawl: all sites' });
  assert.match(m, /^\*\*Crawl: all sites: 1 problem\*\*\n- camilamade: failed/);
  assert.match(m, /7 new recipes from 3 sources\./);
});

test('a crawl that stopped, and tests that failed, count as problems', () => {
  const m = crawlMessage({ status, alerts: ['old: from the last run'], crawl: 'failure', tests: 'failure', title: 'Crawl: woks' });
  assert.doesNotMatch(m, /from the last run|7 new/);
  assert.match(m, /^\*\*Crawl: woks: 2 problems\*\*/);
  assert.match(m, /stopped with an error/);
  assert.match(m, /search tests failed/);
  assert.match(m, /\(woks\)/);
});

test('a broken status and a flood of alerts still make one Discord message', () => {
  const alerts = Array.from({ length: 300 }, (_, i) => `site${i}: failed (${'x'.repeat(50)})`);
  const m = crawlMessage({ status: { sources: { a: null, b: { result: 'ok', added: 'lots' } } }, alerts });
  assert.ok(m.length <= 2000);
  assert.match(m, /and 285 more/);
});

test('without a webhook nothing is sent; a failing one returns false instead of throwing', async () => {
  assert.equal(await postToDiscord('hi', { url: '' }), false);
  assert.equal(await postToDiscord('hi', { url: 'https://example.invalid/x', fetchImpl: async () => { throw new Error('down'); } }), false);
  assert.equal(await postToDiscord('hi', { url: 'https://example.invalid/x', fetchImpl: async () => new Response('no', { status: 404 }) }), false);
});

test('what is sent never pings anyone and never unfurls links', async () => {
  let body;
  await postToDiscord('hi @everyone', { url: 'https://example.invalid/x', fetchImpl: async (_u, o) => { body = JSON.parse(o.body); return new Response(null, { status: 204 }); } });
  assert.deepEqual(body.allowed_mentions, { parse: [] });
  assert.equal(body.flags, 4);
});
