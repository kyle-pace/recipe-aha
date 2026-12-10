import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildQuick } from './quick-results.mjs';
import { prepare, search } from '../src/lib/search-core.mjs';
import { quickFile } from '../src/lib/quick.mjs';
import { realIndex } from '../src/lib/test-index.mjs';

const index = realIndex();
const keys = ['q=mapo tofu', 'q=pad thai', 'cuisine=Korean', 'course=soup', 'with=tofu', 'site=woks', 'q=quick vegan dinner', 'cuisine=Nowhere', 'q=xyzzy plugh'];
const { base, files, skipped } = buildQuick(index, { only: keys });

test('a ready-made file holds the first page of the full search, in its order, and the full count', () => {
  const full = prepare(JSON.parse(JSON.stringify(index)));
  const f = files[quickFile('cuisine=Korean')];
  assert.ok(f, 'Korean has a file');
  const hits = search(full, { q: '', with: [], sites: new Set(), cuisine: 'Korean' });
  assert.equal(f.total, hits.length);
  assert.deepEqual(f.rows, hits.slice(0, 24).map((h) => index.recipes[h.r.i]));
  for (const key of ['q=mapo tofu', 'q=pad thai', 'course=soup', 'with=tofu', 'site=woks']) assert.ok(files[quickFile(key)], key);
});

test('a sentence that turns into filters, or an address that finds nothing, gets no file', () => {
  assert.equal(files[quickFile('q=quick vegan dinner')], undefined);
  assert.equal(files[quickFile('cuisine=Nowhere')], undefined);
  assert.equal(files[quickFile('q=xyzzy plugh')], undefined);
  assert.ok(Object.values(skipped).flat().includes('q=quick vegan dinner'));
});

test('the shared file has everything but the recipes, and each cuisine’s sides', () => {
  assert.equal(base.recipes, undefined);
  assert.deepEqual(base.videos.rows, []);
  assert.equal(base.ing.length, index.ing.length);
  assert.ok(base.sides.Korean > 0);
});
