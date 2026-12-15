// public/app-config.json is read by the iPhone and iPad app (docs/app-config.md). The app ignores
// anything it can't use, so a mistake here would quietly change nothing; this test says so first.
// The checks match AppConfig.swift in kyle-pace/recipe-aha-app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(root, 'public/app-config.json'), 'utf8'));

const QUERY_KEYS = new Set(['text', 'vegetarian', 'maxMinutes', 'course', 'fresh']);
const isWordList = (list) => Array.isArray(list) && list.length <= 1000 && list.every((w) => typeof w === 'string' && w.trim());

test('the schema is one the app reads', () => {
  assert.equal(config.schema, 1);
});

test('home ideas are searches the app can already run', () => {
  assert.ok(Array.isArray(config.homeIdeas) && config.homeIdeas.length >= 5, 'at least 5 ideas');
  const labels = new Set();
  for (const idea of config.homeIdeas) {
    const label = idea.label?.trim();
    assert.ok(label && label.length <= 40, `label: ${JSON.stringify(idea.label)}`);
    assert.ok(!labels.has(label), `two ideas called ${label}`);
    labels.add(label);
    if (idea.asked !== undefined) assert.equal(typeof idea.asked, 'string');
    const q = idea.query;
    assert.ok(q && typeof q === 'object', `${label}: a query`);
    for (const key of Object.keys(q)) assert.ok(QUERY_KEYS.has(key), `${label}: the app has no "${key}"`);
    if (q.text !== undefined) assert.ok(typeof q.text === 'string' && q.text.length <= 60, `${label}: text`);
    if (q.maxMinutes !== undefined) assert.ok(Number.isInteger(q.maxMinutes) && q.maxMinutes >= 0 && q.maxMinutes <= 600, `${label}: maxMinutes`);
    if (q.course !== undefined) assert.match(q.course, /^[a-z-]{1,20}$/, `${label}: course`);
    for (const key of ['vegetarian', 'fresh']) if (q[key] !== undefined) assert.equal(typeof q[key], 'boolean', `${label}: ${key}`);
    const empty = !q.text?.trim() && !q.vegetarian && !q.maxMinutes && !q.course && !q.fresh;
    assert.ok(!empty, `${label}: the query is empty`);
  }
  // Five show at a time with at most one long label (12 characters or more), so most must be short.
  const short = config.homeIdeas.filter((i) => i.label.trim().length < 12).length;
  assert.ok(short >= 4, 'at least four short labels');
});

test('a course an idea names is one the index has', () => {
  let courses;
  try {
    courses = new Set(JSON.parse(readFileSync(join(root, 'public/index.json'), 'utf8')).courses.map(([c]) => c));
  } catch {
    return; // public/index.json is built, not committed; checked whenever it's there
  }
  for (const idea of config.homeIdeas) {
    if (idea.query.course) assert.ok(courses.has(idea.query.course), `${idea.label}: no course "${idea.query.course}" in the index`);
  }
});

test('tips have words and a symbol name', () => {
  assert.ok(Array.isArray(config.tips) && config.tips.length > 0);
  for (const tip of config.tips) {
    assert.ok(tip.lead?.trim() && tip.lead.length <= 40, `lead: ${JSON.stringify(tip.lead)}`);
    assert.ok(tip.text?.trim() && tip.text.length <= 80, `text: ${JSON.stringify(tip.text)}`);
    // The app checks the symbol exists on the phone; here only that it looks like one.
    if (tip.symbol !== undefined) assert.match(tip.symbol, /^[a-z0-9]+(\.[a-z0-9]+)*$/, `symbol: ${tip.symbol}`);
  }
});

test('word lists are lists of words', () => {
  for (const key of ['vague', 'vagueAlone', 'filler', 'tools']) {
    assert.ok(isWordList(config.words?.[key]), `words.${key}`);
  }
  // A dish word here would hide real searches: "fresh pasta" must stay a search.
  assert.ok(!config.words.vague.includes('fresh'), '"fresh" belongs in vagueAlone, not vague');
});

test('switches are true or false', () => {
  for (const key of ['showLastOpened', 'showNewThisWeek', 'showTips']) {
    assert.equal(typeof config.features?.[key], 'boolean', `features.${key}`);
  }
});
