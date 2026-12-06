// Watch (/watch/, added 2026-12-03, Kyle's call): the creators' YouTube videos, food and
// cooking only, with Shorts on their own shelf. Built at build time from
// public/watch.json, which scripts/build-index.mjs writes with scripts/watch.mjs. The same
// shelves appear on creator pages, cuisine pages and Browse (src/components/VideoShelf.astro).
//
// Imported, not read from disk: the Cloudflare adapter prerenders inside its own runtime.
import watchJson from '../../public/watch.json';
import allJson from '../../public/watch-all.json';
import filesJson from '../../public/watch-files.json';
import { CREATORS, pagePath } from './creators';
import { TOPICS, inTopic, inSeason, themeFor } from './watch-topics.mjs';

type Row = [number, string, string, string];
const watch = watchJson as unknown as {
  built: string;
  channels: { id: string; name: string; creator: string; cuisine?: string }[];
  videos: Row[];
  shorts: Row[];
};

export type VideoCard = {
  id: string;
  title: string;
  /** The creator's id (their site's, or the channel's for a channel alone). */
  source: string;
  creatorName: string;
  /** Their page on Recipe Aha, where the ways to back them are. */
  page: string;
  date: string;
  short: boolean;
  /** The video's cuisine: the one its title names, or its channel's for a specialist cook. */
  cuisine?: string;
};

const byId = new Map(CREATORS.map((c) => [c.id, c]));
const card = (short: boolean) => (r: Row): VideoCard => {
  const ch = watch.channels[r[0]];
  const c = byId.get(ch.creator) || byId.get(ch.id);
  return { id: r[2], title: r[1], source: c?.id || ch.creator, creatorName: c?.name || ch.name, page: pagePath(c?.id || ch.creator), date: r[3], short };
};

const VIDEOS = watch.videos.map(card(false));
const SHORTS = watch.shorts.map(card(true));

/** "Nov 30", or "Nov 30, 2024" when it isn't from the year of the build. */
export function dateWords(d: string, built = watch.built): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  const date = new Date(`${d}T12:00:00Z`);
  const md = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return d.slice(0, 4) === built.slice(0, 4) ? md : `${md}, ${d.slice(0, 4)}`;
}

/**
 * Newest first, cooks taking turns: at most `per` from one creator in a row of `n`, so one
 * busy channel doesn't fill the shelf.
 */
function mixed(list: VideoCard[], n: number, per = 2): VideoCard[] {
  const out: VideoCard[] = [];
  const count = new Map<string, number>();
  for (const v of list) {
    if ((count.get(v.source) || 0) >= per) continue;
    count.set(v.source, (count.get(v.source) || 0) + 1);
    out.push(v);
    if (out.length === n) break;
  }
  return out;
}

/** The newest long videos from across the cooks here. */
export const newest = (n = 12) => mixed(VIDEOS, n);

/** A mix of the newest Shorts. */
export const newestShorts = (n = 12, per = 2) => mixed(SHORTS, n, per);

/** A creator's own newest videos and Shorts, for their page and their shelf on Watch. */
export function forCreator(id: string, n = 12) {
  return { videos: VIDEOS.filter((v) => v.source === id).slice(0, n), shorts: SHORTS.filter((v) => v.source === id).slice(0, n) };
}

/**
 * Videos for a cuisine: ones whose title names it (or a dish of it), and the videos of cooks
 * who mostly cook it (scripts/watch.mjs videoCuisine; 2026-12-04, Matty Matheson's videos
 * aren't Canadian cooking because he lives in Canada). Cooks take turns. Empty when there
 * aren't enough to fill a shelf.
 */
export function forCuisine(name: string, n = 12): VideoCard[] {
  const list = mixed(ALL_VIDEOS.filter((v) => v.cuisine === name), n, 3);
  return list.length >= MIN_SHELF ? list : [];
}

/** A shelf with fewer than this isn't shown. */
export const MIN_SHELF = 4;

/** Every cuisine with a full shelf, most videos first. */
export function cuisineShelves() {
  return all.cuisines
    .map((name) => ({ name, videos: forCuisine(name), total: totalForCuisine(name) }))
    .filter((s) => s.videos.length >= MIN_SHELF * 2 && s.total >= 24)
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

/** Every creator with a full shelf of their own, most recent upload first. */
export function creatorShelves() {
  return [...new Set(VIDEOS.map((v) => v.source))]
    .map((id) => ({ id, name: byId.get(id)?.name || id, page: pagePath(id), videos: forCreator(id).videos }))
    .filter((s) => s.videos.length >= MIN_SHELF);
}

export const counts = { videos: VIDEOS.length, shorts: SHORTS.length, cooks: new Set([...VIDEOS, ...SHORTS].map((v) => v.source)).size };
export const SHORTS_ALL = SHORTS;

// Everything (public/watch-all.json, scripts/watch.mjs buildCatalog): for the topic shelves,
// the real counts and the list of cooks. The page's search reads the same rows in the browser.
type AllRow = [number, string, string, string, number, number?];
const all = allJson as unknown as { built: string; channels: typeof watch.channels; cuisines: string[]; rows: AllRow[] };
const allCard = (r: AllRow): VideoCard => {
  const ch = all.channels[r[0]];
  const c = byId.get(ch.creator) || byId.get(ch.id);
  return { id: r[2], title: r[1], source: c?.id || ch.creator, creatorName: c?.name || ch.name, page: pagePath(c?.id || ch.creator), date: r[3], short: !!r[4], cuisine: r[5] === undefined ? '' : all.cuisines[r[5]] };
};
const ALL_VIDEOS = all.rows.filter((r) => !r[4]).map(allCard);
const ALL_SHORTS = all.rows.filter((r) => r[4]).map(allCard);

/** The address of the full list for the page's search, named after its contents. */
export const ALL_FILE = (filesJson as { all: string }).all;

/** How many there really are, for the page's own words. */
export const totals = {
  videos: ALL_VIDEOS.length,
  shorts: ALL_SHORTS.length,
  cooks: new Set([...ALL_VIDEOS, ...ALL_SHORTS].map((v) => v.source)).size,
};

/** "16,200" for 16,248: a round number that is never more than there are. */
export const roundDown = (n: number) => (n >= 1000 ? Math.floor(n / 100) * 100 : n >= 100 ? Math.floor(n / 10) * 10 : n).toLocaleString('en-US');

/**
 * A shelf for each topic in season (src/lib/watch-topics.mjs), cooks taking turns, with how
 * many videos and Shorts it has in all for its "See all". Biggest first.
 */
export function topicShelves(n = 12) {
  return TOPICS.filter((t) => inSeason(t, all.built))
    .map((t) => {
      const videos = ALL_VIDEOS.filter((v) => inTopic(t.id, v.title));
      const shorts = ALL_SHORTS.filter((v) => inTopic(t.id, v.title)).length;
      return { id: t.id, name: t.name, videos: mixed(weekly(videos.slice(0, 72), t.id), n, 2), total: videos.length, shorts, seasonal: !!t.season };
    })
    .filter((s) => s.videos.length >= MIN_SHELF * 2)
    .sort((a, b) => Number(b.seasonal) - Number(a.seasonal) || b.total - a.total);
}

/** Every cook with videos here, with their counts, most videos first. */
export function cooks() {
  const m = new Map<string, { id: string; name: string; page: string; videos: number; shorts: number }>();
  for (const v of [...ALL_VIDEOS, ...ALL_SHORTS]) {
    const c = m.get(v.source) || { id: v.source, name: v.creatorName, page: v.page, videos: 0, shorts: 0 };
    v.short ? c.shorts++ : c.videos++;
    m.set(v.source, c);
  }
  return [...m.values()].sort((a, b) => b.videos + b.shorts - (a.videos + a.shorts) || a.name.localeCompare(b.name));
}

/** How many videos each creator and each cuisine has in all, for their shelves' "See all". */
export const totalFor = (source: string) => ALL_VIDEOS.filter((v) => v.source === source).length;
export const totalForCuisine = (name: string) => ALL_VIDEOS.filter((v) => v.cuisine === name).length;

/** A few videos worth leading with: recent, one per cook, so the one shown changes each visit. */
export function featured(n = 10): VideoCard[] {
  return mixed(ALL_VIDEOS, n, 1);
}

/** This week's theme (src/lib/watch-topics.mjs themeFor), with its three topics' shelves. */
export function theme() {
  const t = themeFor(all.built);
  if (!t) return null;
  const shelves = topicShelves();
  const picked = t.topics.map((id) => shelves.find((s) => s.id === id)).filter((s): s is NonNullable<typeof s> => !!s);
  return picked.length >= 2 ? { ...t, shelves: picked } : null;
}

/**
 * A shelf's picks change with the week, not only with new uploads: the newest few dozen are
 * shuffled the same way all week (seeded by the build's week and the shelf), so topics that
 * share recent videos don't all lead with the same ones.
 */
function weekly<T>(list: T[], salt: string): T[] {
  let h = 2166136261;
  for (const ch of `${all.built.slice(0, 4)}-${Math.floor(new Date(all.built).getTime() / 604800000)}-${salt}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rand = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
  return list.map((x) => [rand(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}
