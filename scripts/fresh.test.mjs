import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { freshRows, dateCoverage } from './fresh.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('new this week is what was published in the six days up to the crawl, newest first', () => {
  const items = [
    { i: 0, p: '2026-12-08', photo: false },
    { i: 1, p: '2026-12-02', photo: true }, // the first day of the week
    { i: 2, p: '2026-12-01', photo: true }, // a day too old
    { i: 3, p: '', photo: true }, // no date: never new
    { i: 4, p: '2026-12-08', photo: true },
    { i: 5, p: '2026-12-09', photo: true }, // after the crawl
  ];
  assert.deepEqual(freshRows(items, '2026-12-08'), [4, 0, 1]);
  assert.deepEqual(freshRows(items, ''), []);
});

test('a new cook’s back catalogue is not new this week', () => {
  // Found by this week's crawl, published years ago.
  const items = Array.from({ length: 500 }, (_, i) => ({ i, p: `20${10 + (i % 15)}-0${1 + (i % 9)}-15`, photo: true }));
  items.push({ i: 500, p: '2026-12-07', photo: true });
  assert.deepEqual(freshRows(items, '2026-12-08'), [500]);
});

test('dateCoverage names the sites read for dates that gave none', () => {
  const m = new Map([['A', { looked: 4, dated: 3 }], ['B', { looked: 2, dated: 0 }], ['C', { looked: 0, dated: 0 }]]);
  assert.deepEqual(dateCoverage(m), { checked: ['A', 'B'], undated: ['B'] });
});

test('the crawled data: every publish date is a real day, and none is after the crawl', () => {
  // Picks whatever the data holds, so a crawl that adds or drops sites doesn't break it.
  const status = JSON.parse(readFileSync(join(root, 'data/status.json'), 'utf8'));
  const crawled = String(status.run || '').slice(0, 10);
  const tomorrow = new Date(Date.parse(crawled) + 864e5).toISOString().slice(0, 10);
  for (const f of readdirSync(join(root, 'data'))) {
    if (!f.endsWith('.json') || f === 'status.json') continue;
    const rows = JSON.parse(readFileSync(join(root, 'data', f), 'utf8'));
    if (!Array.isArray(rows)) continue;
    for (const r of rows) {
      if (r.p === undefined || r.p === '') continue;
      assert.match(r.p, /^\d{4}-\d{2}-\d{2}$/, `${f} ${r.u}`);
      assert.ok(r.p <= tomorrow, `${f} ${r.u} is dated after the crawl`);
    }
  }
});
