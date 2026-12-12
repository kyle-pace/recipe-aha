import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quickFile, quickKey, quickSearch } from './quick.mjs';

test('one search parameter has a key; anything more has none', () => {
  assert.equal(quickKey('?q=Mapo+Tofu'), 'q=mapo tofu');
  assert.equal(quickKey('q=mapo%20%20tofu.'), 'q=mapo tofu');
  assert.equal(quickKey('?cuisine=Korean'), 'cuisine=Korean');
  assert.equal(quickKey('?with=tofu&utm_source=x'), 'with=tofu');
  assert.equal(quickKey('?site=woks'), 'site=woks');
  assert.equal(quickKey(''), null);
  assert.equal(quickKey('?q='), null);
  assert.equal(quickKey('?with=tofu,ginger'), null);
  assert.equal(quickKey('?q=tofu&time=30'), null);
  assert.equal(quickKey('?site=woks&q=tofu'), null);
  assert.equal(quickKey('?q=tofu&q=rice'), null);
  assert.equal(quickKey('?saved=1'), null);
});

test('a key reads back as its own address', () => {
  for (const key of ['q=mapo tofu', 'cuisine=Middle Eastern', 'with=green-onion', 'course=main']) assert.equal(quickKey(quickSearch(key)), key);
});

test('file names are safe and tell close keys apart', () => {
  assert.match(quickFile('q=crème brûlée'), /^q-creme-brulee-[0-9a-z]+\.json$/);
  assert.notEqual(quickFile('cuisine=Korean'), quickFile('cuisine=korean'));
  assert.match(quickFile('q=麻婆豆腐'), /^q-[0-9a-z]+\.json$/);
});
