import test from 'node:test';
import assert from 'node:assert/strict';
import { withoutSiteName } from './site-name.mjs';

test('a site name after a dash or bar comes off a recipe name', () => {
  assert.equal(withoutSiteName('Sfenj - Moroccan Donuts — My Moroccan Food', 'My Moroccan Food'), 'Sfenj - Moroccan Donuts');
  assert.equal(withoutSiteName('Yalanchi | The Armenian Kitchen', 'The Armenian Kitchen'), 'Yalanchi');
});

test('a name that only is, or only mentions, the site stays as it is', () => {
  assert.equal(withoutSiteName('My Moroccan Food', 'My Moroccan Food'), 'My Moroccan Food');
  assert.equal(withoutSiteName('My Moroccan Food Favourite Tagine', 'My Moroccan Food'), 'My Moroccan Food Favourite Tagine');
  assert.equal(withoutSiteName('Chicken — Woks of Life Style', 'The Woks of Life'), 'Chicken — Woks of Life Style');
});
