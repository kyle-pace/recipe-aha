import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newKeywords } from './keywords.mjs';
import { words } from '../src/lib/search-core.mjs';

test('keywords keep only words the name does not have', () => {
  assert.equal(newKeywords('15-Minute Coconut Curry Noodle Soup', 'coconut curry noodle soup · curry noodles · laksa'), 'laksa');
  assert.equal(newKeywords('Mapo Tofu', 'mapo tofu · sichuan · Sichuan tofu'), 'sichuan');
  assert.equal(newKeywords('Pie', ''), '');
  assert.equal(newKeywords('Cookies', 'cookie'), '', 'cookies and cookie are one word to the search');
});

test('names and keywords in scripts without spaces are left whole', () => {
  assert.equal(newKeywords('Mapo Tofu (麻婆豆腐)', 'mapo tofu'), 'mapo tofu');
  assert.equal(newKeywords('Mapo Tofu', '麻婆豆腐 · mapo tofu'), '麻婆豆腐 · mapo tofu');
});

test('the search reads the same new words from the trimmed keywords', () => {
  const cases = [
    ['Chicken Adobo', 'filipino adobo · adobong manok · chicken-adobo, braise'],
    ['Leaves of Kale Salad', 'kale leaves · leafy salad · greens'],
    ['Oven Fries', 'fries · fry · baked'],
  ];
  for (const [name, kw] of cases) {
    const title = new Set(words(name));
    const want = new Set(words(kw).filter((w) => !title.has(w)));
    const got = new Set(words(newKeywords(name, kw)).filter((w) => !title.has(w)));
    assert.deepEqual([...got].sort(), [...want].sort(), name);
  }
});
