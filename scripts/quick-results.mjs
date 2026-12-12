// Ready-made first results for common search links (see src/lib/quick.mjs for why).
//
// buildQuick(index) takes the full index (index.json's shape, not yet got ready) and
// returns:
//   base     everything the page needs to draw results except the recipes themselves (the
//            ingredient list, creators, cuisines, courses, groups, support links), plus
//            `sides`, each cuisine's count of side dishes, which a row's "sides to go with
//            it" line needs and the first page alone can't know
//   files    file name -> { key, total, rows, fresh }: the first page of results for one
//            address, as index.json rows in the order the search puts them, and how many
//            results the whole search has
//   skipped  keys left without a file, and why
//
// Every file is checked before it's written: the page gets the base and those rows ready
// and runs the same search on them, so the search on those rows must read the address the
// same way (the same words, tags and typo fixes) and put the same recipes in the same order
// as the full index does. A key that doesn't is skipped, and the page waits for the whole
// index as before. Nothing here can show a result the full search wouldn't.
import { prepare, queryFor, search, understand } from '../src/lib/search-core.mjs';
import { cleanQ, soleQuery } from '../src/lib/page-state.mjs';
import { QUICK_ROWS, quickFile, quickKey, quickSearch } from '../src/lib/quick.mjs';
import { TRY } from '../src/lib/try-dishes.mjs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

/** An ingredient needs this many recipes for its own file: the browse pages' bar. */
const MIN_INGREDIENT = 40;

/** A search as the page holds it before anything is asked (state in src/scripts/search.ts). */
const blank = () => ({
  q: '', with: [], sites: new Set(), time: 0, cuisine: '', course: '', fresh: false, sidesFor: '', show: '',
  without: [], notWords: [], diet: '', sort: '', keep: '', listKeys: [], collection: '', exact: false, list: false,
});

/**
 * What the page searches for when it arrives at `key`'s address, the way search.ts's
 * parse() and load() read it: the parameter, then a lone `q` read as a typed sentence.
 * Null when the address wouldn't search for anything (an unknown cuisine or creator).
 */
function stateFor(ready, index, key) {
  const s = blank();
  const at = key.indexOf('=');
  const kind = key.slice(0, at);
  const value = key.slice(at + 1);
  if (kind === 'with') {
    const p = index.ing.findIndex((g) => g[0] === value);
    if (p < 0) return null;
    s.with = [p];
  } else if (kind === 'cuisine') {
    if (!index.cuisines.some(([name]) => name === value)) return null;
    s.cuisine = value;
  } else if (kind === 'course') {
    if (!(index.courses || []).some(([id]) => id === value)) return null;
    s.course = value;
  } else if (kind === 'site') {
    if (!ready.creators.some((c) => c.id === value)) return null;
    s.sites.add(value);
  } else {
    const sentence = soleQuery(quickSearch(key));
    const u = understand(ready, sentence);
    s.with = [...u.with];
    s.without = [...u.without];
    s.notWords = [...u.notWords];
    for (const id of u.sites) s.sites.add(id);
    s.time = u.time;
    s.diet = u.diet;
    s.cuisine = u.cuisine;
    s.course = u.course;
    s.show = u.show;
    s.q = cleanQ(u.q);
    // Only plain searches: a sentence that turned into filters ("quick vegan dinner") is
    // drawn with tags, a time and so on, which the page works out with the whole index.
    if (s.with.length || s.without.length || s.notWords.length || s.sites.size || s.time || s.diet || s.cuisine || s.course || s.show) return null;
  }
  return s;
}

/** The same state read in another index, or the same JSON for comparing. */
const asJson = (s) => JSON.stringify({ ...s, sites: [...s.sites] });

/** The addresses worth a ready-made file. */
function keysOf(index, ready) {
  const keys = new Set();
  const add = (k, v) => {
    const key = quickKey(quickSearch(`${k}=${v}`));
    if (key) keys.add(key);
  };
  // Dishes: the home page's ideas and the dish phrases the search completes to.
  for (const d of [...TRY, ...(index.phrases || [])]) add('q', d);
  // Browse's "Search all" links and the creator pages' links.
  for (const [name, n] of index.cuisines) if (n >= 5) add('cuisine', name);
  for (const [id] of index.courses || []) add('course', id);
  for (const c of ready.creators) add('site', c.id);
  ready.ing.forEach((g, p) => p < index.ing.length && ready.ingUsed[p] >= MIN_INGREDIENT && add('with', g[0]));
  return [...keys];
}

/**
 * buildQuick() on every core the machine has (each search reads all 40,000 recipes, and
 * there are about 2,000 of them: a minute on one core, a quarter of that on four).
 */
export async function buildQuickParallel(index) {
  const n = Math.max(1, Math.min(8, availableParallelism()));
  if (n === 1) return buildQuick(index);
  const text = JSON.stringify(index);
  const parts = await Promise.all(
    Array.from({ length: n }, (_, part) =>
      new Promise((done, fail) => {
        const w = new Worker(new URL(import.meta.url), { workerData: { text, part, parts: n } });
        w.once('message', done);
        w.once('error', fail);
      }),
    ),
  );
  const out = { base: parts[0].base, files: {}, skipped: {} };
  for (const p of parts) {
    Object.assign(out.files, p.files);
    for (const [why, keys] of Object.entries(p.skipped)) (out.skipped[why] ??= []).push(...keys);
  }
  return out;
}

if (!isMainThread && workerData?.text) {
  const { text, part, parts } = workerData;
  parentPort.postMessage(buildQuick(JSON.parse(text), { part, parts }));
}

export function buildQuick(index, { part = 0, parts = 1, only = null } = {}) {
  // Getting ready adds the groups to leave out after the ingredients, so each copy starts clean.
  const clean = JSON.stringify(index);
  const full = prepare(JSON.parse(clean));
  const { recipes: _r, fresh: _f, ...rest } = JSON.parse(clean);
  const sides = {};
  for (const r of full.recipes) if (r.course === 'side' && r.cuisine) sides[r.cuisine] = (sides[r.cuisine] || 0) + 1;
  const base = { ...rest, videos: { ...rest.videos, rows: [] }, sides };
  const freshSet = new Set(index.fresh || []);

  const files = {};
  const skipped = {};
  const skip = (key, why) => (skipped[why] ??= []).push(key);
  const keys = (only || keysOf(index, full)).filter((_, n) => n % parts === part);
  for (const key of keys) {
    const state = stateFor(full, index, key);
    if (!state) {
      skip(key, 'not a plain search');
      continue;
    }
    const first = search(full, state, { first: QUICK_ROWS });
    if (!first.length) {
      skip(key, 'nothing found');
      continue;
    }
    const rows = first.map((h) => index.recipes[h.r.i]);
    const fresh = first.map((h, n) => (freshSet.has(h.r.i) ? n : -1)).filter((n) => n >= 0);
    // The check: the page's own search on just these rows must come out the same.
    const mini = prepare({ ...base, recipes: rows, fresh });
    const again = stateFor(mini, index, key);
    if (!again || asJson(again) !== asJson(state)) {
      skip(key, 'reads differently on the first page alone');
      continue;
    }
    // A word's ingredients are only the ones some recipe uses, so on these rows alone a word
    // can lose an ingredient none of them has: that changes nothing for them, and is allowed.
    const read = (ready, s) => {
      const Q = queryFor(ready, s);
      return { ...Q, terms: Q.terms.map((t) => ({ ...t, ing: t.ing?.filter((p) => mini.ingUsed[p] > 0).join() || null })) };
    };
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    if (!same(read(mini, again), read(full, state))) {
      skip(key, 'reads differently on the first page alone');
      continue;
    }
    const got = search(mini, again).map((h) => h.r.key);
    if (!same(got, first.map((h) => h.r.key))) {
      skip(key, 'orders differently on the first page alone');
      continue;
    }
    files[quickFile(key)] = { key, total: first.total, rows, fresh };
  }
  return { base, files, skipped };
}
