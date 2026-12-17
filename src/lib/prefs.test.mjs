import test from 'node:test';
import assert from 'node:assert/strict';
import { PREFS_COOKIE, WORDS_MAX, hasPrefs, prefWord, prefsCookie, readPrefs } from './prefs.mjs';

const back = (set) => set.split(';')[0]; // what document.cookie gives back for a cookie just set

test('settings go into a session cookie and come back the same', () => {
  const set = prefsCookie({ diet: 'vegan', out: ['any-nuts', 'any-dairy'], words: ['Cilantro', 'blue cheese'] });
  assert.match(set, /; Path=\/; SameSite=Lax; Secure$/);
  assert.doesNotMatch(set, /Max-Age|Expires/i);
  assert.deepEqual(readPrefs(`other=1; ${back(set)}; more=2`), { diet: 'vegan', out: ['any-nuts', 'any-dairy'], words: ['cilantro', 'blue cheese'], videos: true });
  assert.doesNotMatch(prefsCookie({ diet: 'vegan' }, false), /Secure/);
});

test('no settings clears the cookie', () => {
  assert.match(prefsCookie({ diet: '', out: [] }), new RegExp(`^${PREFS_COOKIE}=; .*Max-Age=0$`));
  assert.equal(hasPrefs(readPrefs('')), false);
  assert.equal(hasPrefs({ diet: '', out: ['any-pork'], words: [] }), true);
  assert.equal(hasPrefs({ diet: '', out: [], words: ['olives'] }), true);
});

test('anything unknown in the cookie is dropped', () => {
  assert.deepEqual(readPrefs(`${PREFS_COOKIE}=${encodeURIComponent('diet=keto&out=any-pork,ground-beef,any-pork')}`), { diet: '', out: ['any-pork'], words: [], videos: true });
  assert.deepEqual(readPrefs(`${PREFS_COOKIE}=%E0%A4%A`), { diet: '', out: [], words: [], videos: true });
  assert.deepEqual(readPrefs('x=1'), { diet: '', out: [], words: [], videos: true });
  assert.deepEqual(prefsCookie({ diet: 'paleo', out: ['any-pork', 'beef'] }).split(';')[0], `${PREFS_COOKIE}=${encodeURIComponent('out=any-pork')}`);
});

test('typed things to leave out are tidied, kept once and limited', () => {
  assert.equal(prefWord('  Cilantro!! '), 'cilantro');
  assert.equal(prefWord('<b>olives</b>'), 'b olives b');
  assert.equal(prefWord('jalapeño'), 'jalapeño');
  assert.equal(prefWord('123'), '');
  const many = Array.from({ length: 20 }, (_, i) => 'word' + 'abcdefghijklmnopqrst'[i]);
  assert.equal(readPrefs(prefsCookie({ words: [...many, 'Olives', 'olives'] }).split(';')[0]).words.length, WORDS_MAX);
  assert.deepEqual(readPrefs(prefsCookie({ words: ['Olives', 'olives', ''] }).split(';')[0]).words, ['olives']);
});

test('the settings know the same diets as the search', async () => {
  const { DIETS } = await import('./search-core.mjs');
  for (const diet of DIETS) assert.equal(readPrefs(prefsCookie({ diet }).split(';')[0]).diet, diet);
});

test('leaving videos out is a setting of its own', () => {
  const p = readPrefs(prefsCookie({ videos: false }).split(';')[0]);
  assert.equal(p.videos, false);
  assert.equal(hasPrefs(p), true);
  assert.equal(readPrefs('').videos, true);
});
