// Every creator in Recipe Aha, built at build time from the index (public/index.json) for the
// creator pages (/creators/ and /creators/<id>/, added 2026-11-16). A creator is a site, a
// site and its YouTube channel, or a channel alone (Kenji). Their support links arrive
// already sorted into join, buy and follow by scripts/build-index.mjs (scripts/support.mjs).
//
// Imported, not read from disk: the Cloudflare adapter prerenders inside its own runtime.
import indexJson from '../../public/index.json';
import sourcesJson from '../../vendor/kitchen-catalog/sources.json';
import worldCuisinesJson from '../../vendor/explore/data/cuisines.json';
import { regionOf, REGIONS, ELSEWHERE } from './regions.mjs';
import { timeWords } from './page-state.mjs';

const index: any = indexJson;
// The cuisines KitchenCatalog lists for each source (first is its main one), by creator id.
const listed = new Map<string, string>();
for (const s of (sourcesJson as any).sources)
  if (s.vetted && s.cuisines?.length) {
    const main = String(s.cuisines[0]).replace(/ cuisine$/, '');
    listed.set(s.id, main);
    if (s.youtube?.id) listed.set(s.youtube.id, main);
  }

export type SupportLink = { label: string; url: string; kind: 'join' | 'buy' | 'follow'; book?: boolean; isbn?: string; cover?: string; coverWidth?: number; coverHeight?: number };
export type Pick = { name: string; url: string; key: string; minutes: number; cuisine: string; img: string };
export type VideoPick = { name: string; id: string };

export type Creator = {
  id: string;
  name: string;
  /** Their own site, or their channel when that's all they have. */
  url: string;
  host: string;
  recipes: number;
  videos: number;
  channel?: string;
  /** Their recipes are on hold: 'blocked' while their site keeps the crawler out, 'new' before the first crawl. */
  paused?: 'blocked' | 'new';
  /**
   * The cuisine half or more of their recipes are, or '' when they cook all over. With no
   * recipes here to go by (a channel alone, or a site on hold), the main one KitchenCatalog lists.
   */
  cuisine: string;
  /** Every cuisine their recipes here are, with how many, most first. */
  cuisines: { name: string; count: number }[];
  join: SupportLink[];
  buy: SupportLink[];
  follow: SupportLink[];
  picks: Pick[];
  /** Their recipes the latest crawl's week found (the index's `fresh`), newest first. Often none. */
  fresh: Pick[];
  videoPicks: VideoPick[];
};

/** The name a group of creators who cook all over goes under. */
export const MANY = 'Many cuisines';

/**
 * A creator's page. A channel alone has an id like "rhs-yt"; its page drops the "-yt" so the
 * address stays the same if their site is crawled later and the creator's id becomes "rhs".
 */
export const slugOf = (id: string) => id.replace(/-yt$/, '');
export const pagePath = (id: string) => `/creators/${slugOf(id)}/`;
export const n = (x: number, one: string) => `${x.toLocaleString('en-US')} ${x === 1 ? one : one + 's'}`;
export const andList = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
export const fmtTime = (m: number) => timeWords(m);
const hostOf = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch {
    return u;
  }
};

function build(): Creator[] {
  const list: Creator[] = [];
  const byId = new Map<string, Creator>();
  const add = (id: string, name: string, url: string, extra: Partial<Creator> = {}) => {
    const c: Creator = { id, name, url, host: hostOf(url), recipes: 0, videos: 0, cuisine: '', cuisines: [], join: [], buy: [], follow: [], picks: [], fresh: [], videoPicks: [], ...extra };
    list.push(c);
    byId.set(id, c);
    return c;
  };
  for (const s of index.sources) add(s.id, s.name, s.site, { recipes: s.count });
  for (const s of index.paused) if (!byId.has(s.id)) add(s.id, s.name, s.site, { paused: s.why === 'paused' ? 'blocked' : 'new' });
  index.videos.sources.forEach((ch: any) => {
    const owner = byId.get(ch.site || ch.id) || add(ch.id, ch.name, ch.channel);
    owner.videos += ch.count;
    owner.channel = ch.channel;
  });

  // Their main cuisine: the one at least half their recipes (or videos, for a channel alone) are.
  // Videos carry a cuisine only when the crawler could tell, so most fall back to the listed one.
  const counts = new Map<string, Map<string, number>>();
  const bump = (id: string, cuisine: string) => {
    if (!cuisine) return;
    const m = counts.get(id) || new Map();
    m.set(cuisine, (m.get(cuisine) || 0) + 1);
    counts.set(id, m);
  };
  const rows = new Map<string, any[]>();
  const isFresh = new Set<any>((index.fresh || []).map((i: number) => index.recipes[i]));
  for (const r of index.recipes) {
    const id = index.sources[r[0]].id;
    bump(id, r[4]);
    (rows.get(id) || rows.set(id, []).get(id)!).push(r);
  }
  const vids = new Map<string, any[]>();
  for (const v of index.videos.rows) {
    const ch = index.videos.sources[v[0]];
    const id = ch.site || ch.id;
    if (!byId.get(id)?.recipes) bump(id, v[5]);
    (vids.get(id) || vids.set(id, []).get(id)!).push(v);
  }

  for (const c of list) {
    const m = counts.get(c.id);
    const total = c.recipes || c.videos;
    if (m && total) {
      const [top, k] = [...m].sort((a, b) => b[1] - a[1])[0];
      if (k / total >= 0.5) c.cuisine = top;
      if (c.recipes) c.cuisines = [...m].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    }
    if (!c.recipes && !c.cuisine) c.cuisine = listed.get(c.id) || '';

    for (const l of (index.support[c.id] || []) as SupportLink[]) c[l.kind].push(l);
    // Their channel is a free way to follow them even when it isn't listed as support.
    if (c.channel && !c.follow.some((l) => /youtube\.com|youtu\.be/.test(l.url)) && c.channel !== c.url)
      c.follow.push({ label: 'YouTube', url: c.channel, kind: 'follow' });

    // A few of their recipes: the most opened first, then ones with a photo, then the newest.
    const site = index.sources.find((s: any) => s.id === c.id)?.site || '';
    const pick = (r: any): Pick => ({ name: r[1], url: r[2].startsWith('http') ? r[2] : site + r[2], key: `${c.id}:${r[2]}`, minutes: r[3], cuisine: r[4], img: r[7] });
    c.picks = (rows.get(c.id) || [])
      .slice()
      .sort((a, b) => (b[9] || 0) - (a[9] || 0) || Number(!!b[7]) - Number(!!a[7]) || String(b[11] || '').localeCompare(String(a[11] || '')))
      .slice(0, 8)
      .map(pick);
    // What the latest crawl's week found from them, newest first: their page leads with it.
    c.fresh = (rows.get(c.id) || [])
      .filter((r) => isFresh.has(r))
      .sort((a, b) => String(b[11] || '').localeCompare(String(a[11] || '')))
      .map(pick);
    // With no recipes here (a channel alone, or a site on hold), their newest videos instead.
    if (!c.recipes)
      c.videoPicks = (vids.get(c.id) || [])
        .slice()
        .sort((a, b) => String(b[3]).localeCompare(String(a[3])))
        .slice(0, 6)
        .map((v) => ({ name: v[1], id: v[2] }));
  }
  return list.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
}

export const CREATORS = build();

// Where in the world each cuisine is, from the explorer's own data (World cuisine, synced into
// vendor/explore/): its Wikipedia region chain, read by regionOf() in src/lib/regions.mjs.
const worldRegions = new Map<string, string[]>();
for (const c of (worldCuisinesJson as any).cuisines) if (c?.name && Array.isArray(c.region)) worldRegions.set(String(c.name).toLowerCase(), c.region);
const PARENT_OF: Record<string, string> = index.cuisineParents ?? {};

/** The region a creator goes under on /creators/: where their main cuisine is, or "Cooking all over". */
export function regionFor(c: Creator): string {
  if (!c.cuisine) return REGIONS.at(-1)!.name;
  return regionOf(c.cuisine, worldRegions, PARENT_OF);
}

/**
 * Creators by region (added 2026-12-06, Kyle: the list by cuisine was "one long list", 38
 * headings, 26 of them holding one creator). Regions go in REGIONS' order, those who cook all
 * over last; inside a region, by cuisine and then name, so the same cuisine sits together.
 */
export function byRegion(): { name: string; id: string; creators: Creator[] }[] {
  const groups = new Map<string, Creator[]>();
  for (const c of CREATORS) {
    const r = regionFor(c);
    if (r === ELSEWHERE.name) console.warn(`creators: no region for ${c.name}'s cuisine "${c.cuisine}"; add it to HAND in src/lib/regions.mjs`);
    (groups.get(r) || groups.set(r, []).get(r)!).push(c);
  }
  return [...REGIONS.slice(0, -1), ELSEWHERE, REGIONS.at(-1)!]
    .filter((r) => groups.has(r.name))
    .map((r) => ({
      ...r,
      creators: groups.get(r.name)!.slice().sort((a, b) => a.cuisine.localeCompare(b.cuisine) || a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })),
    }));
}

/** "Patreon and 2 cookbooks": the short hint of how to back someone, for the list. */
export function supportHint(c: Creator): string {
  const books = c.buy.filter((l) => l.book).length;
  const bits = [
    ...c.join.map((l) => l.label),
    ...c.buy.filter((l) => !l.book).map((l) => l.label),
    ...(books ? [books === 1 ? '1 cookbook' : `${books} cookbooks`] : []),
  ];
  return andList(bits);
}

export const totals = { recipes: index.recipes.length, videos: index.videos.rows.length };
export const linkOnly: { name: string; search: string }[] = index.linkOnly.filter((l: any) => !/youtube/.test(l.search));
