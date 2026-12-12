import { test } from 'node:test';
import assert from 'node:assert/strict';
import { movedTo, wordsIn, pathKind } from './not-found.mjs';

test('the globe and the explorer pages point to the Cooking Reference', () => {
  assert.equal(movedTo('/explore/globe/').href, 'https://cookreference.com/globe/');
  assert.equal(movedTo('/explore/cuisine/thai-cuisine/').href, 'https://cookreference.com/globe/cuisine/thai-cuisine/');
  assert.equal(movedTo('/explore/cuisine/thai-cuisine/').text, 'Read about thai cuisine');
  assert.equal(movedTo('/explore/dish/mapo-tofu').href, 'https://cookreference.com/globe/dish/mapo-tofu/');
  assert.equal(movedTo('/explore/ingredients/').href, 'https://cookreference.com/ingredients/');
});

test('nothing moved for other addresses, or odd slugs', () => {
  assert.equal(movedTo('/explore/'), null);
  assert.equal(movedTo('/cuisine/thai/'), null);
  assert.equal(movedTo('/explore/dish/<script>/'), null);
  assert.equal(movedTo('/explore/dish/'), null);
});

test('words in the address', () => {
  assert.equal(wordsIn('/cuisine/sri-lankan/'), 'sri lankan');
  assert.equal(wordsIn('/recipes/mapo-tofu.html'), 'mapo tofu');
  assert.equal(wordsIn('/creators/the-woks-of-life/'), 'the woks of life');
  assert.equal(wordsIn('/with/chicken_thighs'), 'chicken thighs');
  assert.equal(wordsIn('/K%C3%A4sesp%C3%A4tzle/'), 'käsespätzle');
  assert.equal(wordsIn('/explore/dish/x/'), '');
});

test('no words from numbers, folders or junk', () => {
  assert.equal(wordsIn('/'), '');
  assert.equal(wordsIn('/explore/'), '');
  assert.equal(wordsIn('/watch/shorts/'), '');
  assert.equal(wordsIn('/12345/'), '');
  assert.equal(wordsIn('/wp-admin/x.php'), '');
  assert.equal(wordsIn('/.env'), '');
  assert.equal(wordsIn('/wp-login.php'), '');
  assert.equal(wordsIn('/%E0%A4%A'), '');
  assert.equal(wordsIn('/a-b-c-d-e-f-g-h-i'), '');
  assert.equal(wordsIn('/one-two-three-four-five-six-seven/').split(' ').length, 5);
});

test('which part of the site', () => {
  assert.equal(pathKind('/explore/globe/'), 'explore');
  assert.equal(pathKind('/creators/x/'), 'creators');
  assert.equal(pathKind('/cuisine/x/'), 'cuisine');
  assert.equal(pathKind('/whatever'), 'other');
  assert.equal(pathKind('/'), 'other');
});
