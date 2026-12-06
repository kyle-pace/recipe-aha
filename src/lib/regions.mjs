// Regions of the world for grouping creators on /creators/ (added 2026-12-06). A cuisine's region
// comes from the explorer's data (vendor/explore/data/cuisines.json, World cuisine's Wikipedia
// region chain, like ["Asian cuisine", "South Asian cuisine", "Indian cuisine"]); HAND fixes the
// few that chain misfiles or lacks. A kind of cuisine with no entry of its own goes by its parent
// (the index's cuisineParents). Tests: src/lib/regions.test.mjs.

/** In the order the page shows them. The last is for creators who cook all over. */
export const REGIONS = [
  { id: 'east-asia', name: 'East Asia' },
  { id: 'southeast-asia', name: 'Southeast Asia' },
  { id: 'south-asia', name: 'South Asia' },
  { id: 'middle-east', name: 'The Middle East and Central Asia' },
  { id: 'africa', name: 'Africa' },
  { id: 'europe', name: 'Europe' },
  { id: 'americas', name: 'The Americas' },
  { id: 'oceania', name: 'Oceania' },
  { id: 'all-over', name: 'Cooking all over' },
];
/** A cuisine no rule places. Shown only if one turns up, after the rest; the build log names it. */
export const ELSEWHERE = { id: 'elsewhere', name: 'Elsewhere' };

const byId = Object.fromEntries(REGIONS.map((r) => [r.id, r.name]));

// Wikipedia files Vietnam under East Asia; people look for it with Thai and Lao food.
const HAND = {
  vietnamese: 'southeast-asia',
  'cuisine of saint helena': 'africa',
  'saint helena': 'africa',
  hawaiian: 'oceania',
};

/** The region one of Wikipedia's region chains points at, or '' when it says too little. */
export function fromChain(chain) {
  const has = (re) => chain.some((x) => re.test(x));
  if (has(/^African cuisine$|African cuisine$/)) return 'africa';
  if (has(/Southeast Asian cuisine$/)) return 'southeast-asia';
  if (has(/^East Asian cuisine$/)) return 'east-asia';
  if (has(/^South Asian cuisine$/)) return 'south-asia';
  if (has(/^(West|Central) Asian cuisine$|Middle Eastern cuisine$/)) return 'middle-east';
  if (has(/^European cuisine$/)) return 'europe';
  if (has(/^Cuisine of the Americas$/)) return 'americas';
  if (has(/^Oceanic cuisine$/)) return 'oceania';
  return '';
}

/**
 * The region name for a cuisine label ("Assamese", "Korean").
 * @param {string} cuisine
 * @param {Map<string, string[]>} world  lowercase cuisine name to its region chain
 * @param {Record<string, string>} parents  a kind of cuisine to the cuisine it is a kind of
 */
export function regionOf(cuisine, world, parents = {}) {
  const seen = new Set();
  let name = cuisine;
  while (name && !seen.has(name)) {
    seen.add(name);
    const k = name.toLowerCase();
    if (HAND[k]) return byId[HAND[k]];
    const chain = world.get(`${k} cuisine`) || world.get(k);
    const id = chain && fromChain(chain);
    if (id) return byId[id];
    name = parents[name];
  }
  return ELSEWHERE.name;
}
