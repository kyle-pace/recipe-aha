// What an ingredient goes well with, counted from the recipes in the index. Shown on each
// ingredient page as "Goes well with" (src/components/BrowsePage.astro). Moved here from the
// Cooking Reference (kyle-pace/cooking-reference, its Pairings page) on 2026-11-29, Kyle's
// call: pairings are counted from Recipe Aha's own recipes and are about ingredients, so they
// belong on Recipe Aha's ingredient pages. Build time only; nothing ships to the browser.
//
// The score is the reference's (its src/lib/pairing-score.js, all-recipes view): how far above
// chance two ingredients share recipes, with thin evidence discounted, plus credit for how much
// more of A's cooking B is in than of cooking in general, so something in everything (garlic,
// soy sauce) earns little for being in A's recipes too. One site alone never makes a pairing.

/** In everything; never shown as a pairing. */
export const STAPLES = new Set(['salt', 'kosher-salt', 'sea-salt', 'fine-sea-salt', 'water', 'black-pepper', 'white-pepper', 'cooking-oil', 'neutral-oil', 'sugar', 'white-sugar', 'all-purpose-flour', 'cornstarch', 'baking-powder', 'baking-soda', 'ice']);
/** Broad groups that say little as a pairing ("fresh herbs"): their kinds count instead. */
export const BUCKETS = new Set(['fresh-herbs', 'lemons-and-limes', 'leafy-greens', 'seafood', 'shellfish', 'fish', 'nuts', 'squash', 'garlic-and-onions', 'potatoes-and-root-vegetables', 'broth', 'noodles', 'rice', 'cheese', 'sausage', 'drinks', 'juice', 'asian-greens', 'dried-mushrooms', 'tinned-fish', 'lettuce', 'salad-greens']);
/** Recipes two ingredients must share before they're scored. */
export const MIN_TOGETHER = 3;
/** Recipes an ingredient needs to be scored at all. */
export const MIN_RECIPES = 5;

/** The bands shown, strongest first. Weaker pairs ("worth trying" on the reference) are left
 *  out: on a page of recipes they read as noise (lamb with cuttlefish, from three recipes). */
export const BANDS = { strong: 'Strong', good: 'Good' };

/**
 * Pairings for every ingredient, as Map<id, [{ id, name, together, band }]>, best first.
 * `index` is public/index.json's shape: ing rows [id, name, ...] and recipe rows with the site
 * at 0 and ingredient positions (with parents) at 5. `catalog` is KitchenCatalog's items.
 */
export function buildPairings(index, catalog, { max = 8 } = {}) {
  const ids = index.ing.map((g) => g[0]);
  const names = index.ing.map((g) => g[1]);
  const up = (id) => {
    const o = [];
    for (let p = catalog[id]?.parent, n = 0; p && n < 10; p = catalog[p]?.parent, n++) o.push(p);
    return o;
  };
  const usable = ids.map((id) => !!catalog[id] && !catalog[id].product && !BUCKETS.has(id));

  const count = ids.map(() => 0);
  const pairs = new Map(); // a * 4096 + b (a < b) -> { n, sites: Set }
  let N = 0;
  for (const r of index.recipes) {
    const set = [...new Set(r[5] || [])].filter((p) => usable[p]).sort((a, b) => a - b);
    if (set.length < 2) continue;
    N++;
    for (const a of set) count[a]++;
    for (let i = 0; i < set.length; i++)
      for (let j = i + 1; j < set.length; j++) {
        const k = set[i] * 4096 + set[j];
        let e = pairs.get(k);
        if (!e) pairs.set(k, (e = { n: 0, sites: new Set() }));
        e.n++;
        e.sites.add(r[0]);
      }
  }

  const related = (a, b) => up(ids[a]).includes(ids[b]) || up(ids[b]).includes(ids[a]);
  const out = new Map();
  const add = (a, b, e) => {
    if (count[a] < MIN_RECIPES || count[b] < MIN_RECIPES || STAPLES.has(ids[b])) return;
    const na = count[a], nb = count[b], co = e.n;
    const base = nb / N, share = co / na;
    if (share / base < 1.15) return;
    const pxy = (co - Math.sqrt(co)) / N;
    if (pxy <= 0) return;
    const score = Math.log(pxy / ((na / N) * (nb / N))) / -Math.log(pxy) + 0.25 * Math.sqrt(Math.max(0, share - base));
    if (e.sites.size < 2) return; // one site alone never makes a pairing
    const band = score >= 0.38 && share >= 0.04 ? 'strong' : score >= 0.25 && share >= 0.02 ? 'good' : '';
    if (!band) return;
    (out.get(ids[a]) || out.set(ids[a], []).get(ids[a])).push({ id: ids[b], name: names[b], together: co, band, score });
  };
  for (const [k, e] of pairs) {
    if (e.n < MIN_TOGETHER) continue;
    const a = Math.floor(k / 4096), b = k % 4096;
    if (related(a, b)) continue;
    add(a, b, e);
    add(b, a, e);
  }

  // Best first; one of a family only (not "beef steak" after "beef sirloin steak").
  for (const [id, list] of out) {
    const rank = (x) => (x.band === 'strong' ? 0 : 1);
    list.sort((x, y) => rank(x) - rank(y) || y.score - x.score || y.together - x.together);
    const kept = [];
    for (const x of list) {
      if (kept.length >= max) break;
      const parent = catalog[x.id]?.parent;
      // A kind of the other, or two kinds of one thing (two cuts of beef). Kinds of a broad
      // group (cilantro and basil, both fresh herbs) are different enough to show both.
      const family = (k) => up(k.id).includes(x.id) || up(x.id).includes(k.id) || (!!parent && catalog[k.id]?.parent === parent && !BUCKETS.has(parent));
      if (kept.some(family)) continue;
      kept.push({ id: x.id, name: x.name, together: x.together, band: x.band });
    }
    out.set(id, kept);
  }
  return out;
}
