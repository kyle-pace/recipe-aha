import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { referenceSlugs } from './reference-cuisines.mjs';

test('the saved list is whole and every slug is an address', () => {
  const { slugs } = JSON.parse(readFileSync(new URL('../vendor/cooking-reference/cuisines.json', import.meta.url), 'utf8'));
  assert.ok(slugs.length >= 300);
  for (const s of slugs) assert.match(s, /^[a-z0-9-]+$/);
  assert.ok(slugs.includes('korean-cuisine'));
});

test('a bad record is skipped, the rest kept', () => {
  const list = Array.from({ length: 300 }, (_, i) => ({ slug: `c-${i}` }));
  const slugs = referenceSlugs([...list, { slug: '../x' }, null, { name: 'No slug' }]);
  assert.equal(slugs.length, 300);
});

test('a thin or wrong-shaped list is refused', () => {
  assert.throws(() => referenceSlugs([{ slug: 'thai-cuisine' }]), /refusing/);
  assert.throws(() => referenceSlugs({ nope: 1 }), /not a list/);
});
