import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { regionOf, fromChain, ELSEWHERE } from './regions.mjs';

const world = new Map(
  JSON.parse(readFileSync(new URL('../../vendor/explore/data/cuisines.json', import.meta.url))).cuisines
    .filter((c) => Array.isArray(c.region))
    .map((c) => [c.name.toLowerCase(), c.region]),
);

test('cuisines land in their region, from the real World cuisine data', () => {
  const want = {
    Japanese: 'East Asia',
    Korean: 'East Asia',
    Vietnamese: 'Southeast Asia',
    Thai: 'Southeast Asia',
    Filipino: 'Southeast Asia',
    Indian: 'South Asia',
    Assamese: 'South Asia',
    'Sri Lankan': 'South Asia',
    Turkish: 'The Middle East and Central Asia',
    Afghan: 'The Middle East and Central Asia',
    Palestinian: 'The Middle East and Central Asia',
    Moroccan: 'Africa',
    Nigerian: 'Africa',
    'Cuisine of Saint Helena': 'Africa',
    French: 'Europe',
    Ligurian: 'Europe',
    Mexican: 'The Americas',
    Colombian: 'The Americas',
    Canadian: 'The Americas',
  };
  for (const [cuisine, region] of Object.entries(want)) assert.equal(regionOf(cuisine, world), region, cuisine);
});

test('a kind of cuisine with no entry goes by its parent; an unknown one is Elsewhere', () => {
  const tiny = new Map([['indian cuisine', ['Asian cuisine', 'South Asian cuisine']]]);
  assert.equal(regionOf('Made Up Pradeshi', tiny, { 'Made Up Pradeshi': 'Indian' }), 'South Asia');
  assert.equal(regionOf('Nowhere', tiny, { Nowhere: 'Nowhere' }), ELSEWHERE.name);
  assert.equal(fromChain(['Asian cuisine']), '');
});
