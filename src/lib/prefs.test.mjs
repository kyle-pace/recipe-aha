import test from 'node:test';
import assert from 'node:assert/strict';
import { PREFS_COOKIE, hasPrefs, prefsCookie, readPrefs } from './prefs.mjs';

const back = (set) => set.split(';')[0]; // what document.cookie gives back for a cookie just set

test('settings go into a session cookie and come back the same', () => {
  const set = prefsCookie({ diet: 'vegan', out: ['any-nuts', 'any-dairy'] });
  assert.match(set, /; Path=\/; SameSite=Lax; Secure$/);
  assert.doesNotMatch(set, /Max-Age|Expires/i);
  assert.deepEqual(readPrefs(`other=1; ${back(set)}; more=2`), { diet: 'vegan', out: ['any-nuts', 'any-dairy'] });
  assert.doesNotMatch(prefsCookie({ diet: 'vegan' }, false), /Secure/);
});

test('no settings clears the cookie', () => {
  assert.match(prefsCookie({ diet: '', out: [] }), new RegExp(`^${PREFS_COOKIE}=; .*Max-Age=0$`));
  assert.equal(hasPrefs(readPrefs('')), false);
  assert.equal(hasPrefs({ diet: '', out: ['any-pork'] }), true);
});

test('anything unknown in the cookie is dropped', () => {
  assert.deepEqual(readPrefs(`${PREFS_COOKIE}=${encodeURIComponent('diet=keto&out=any-pork,ground-beef,any-pork')}`), { diet: '', out: ['any-pork'] });
  assert.deepEqual(readPrefs(`${PREFS_COOKIE}=%E0%A4%A`), { diet: '', out: [] });
  assert.deepEqual(readPrefs('x=1'), { diet: '', out: [] });
  assert.deepEqual(prefsCookie({ diet: 'paleo', out: ['any-pork', 'beef'] }).split(';')[0], `${PREFS_COOKIE}=${encodeURIComponent('out=any-pork')}`);
});
