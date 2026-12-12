// Watch (/watch/, added 2026-12-03, Kyle's call): the creators' YouTube videos, food and
// cooking only, with Shorts on their own shelf. The index build (scripts/build-index.mjs)
// calls buildWatch() and writes public/watch.json, which src/lib/watch.ts reads at build time.
//
// "Food and cooking only" is a best guess from titles, like the diet flags: rules for the
// kinds of upload that aren't cooking (trailers and premieres, vlogs, Q&As, podcasts,
// livestreams, giveaways, channel news, promos), plus HIDE for anything the rules miss and
// KEEP for anything they catch wrongly, both by video id. Nothing here changes the search,
// which keeps every long video a channel posts.

/** Words that mark an upload as something other than cooking. Checked against the title. */
const NOT_COOKING = [
  [/\btrailers?\b/i, 'trailer'],
  [/\bpremiere\b/i, 'premiere'],
  [/\bsneak (peek|preview)\b/i, 'preview'],
  [/\bteaser\b/i, 'preview'],
  [/\bcoming soon\b/i, 'preview'],
  [/\bdrops in \d/i, 'preview'],
  [/\bit[’']?s here!/i, 'promo'],
  [/\bvlogs?\b|\bvlogger\b/i, 'vlog'],
  [/\bbehind the scenes\b/i, 'behind the scenes'],
  [/\bq ?& ?a\b|\bq and a\b|\bask me anything\b/i, 'Q&A'],
  [/\bpodcast\b/i, 'podcast'],
  [/\blive ?stream|🔴|^\W*live\b/i, 'livestream'],
  [/\bgiveaway\b/i, 'giveaway'],
  [/\bchannel update\b/i, 'channel news'],
  [/\bmerch\b/i, 'promo'],
  [/\be-?book\b/i, 'promo'],
  [/\bpre-?order\b/i, 'promo'],
  [/\bbook tour\b/i, 'promo'],
  [/\bsubscribe\b/i, 'promo'],
  [/\bunboxing\b/i, 'promo'],
  [/\bbloopers?\b/i, 'outtakes'],
  [/#ad\b|\bsponsored\b/i, 'promo'],
  [/\bhappy (father|mother)[’']?s day\b|\bhappy (new year|holidays)\b/i, 'greeting'],
];

/** Video ids the rules let through that aren't cooking (a travel clip, a thank-you). Add with a note. */
export const HIDE = new Set([
  'wrGelJkSBzE', // Pati Jinich, "The Oldest Winery in The Americas": a travel clip
]);

/** Video ids the rules caught that are cooking after all. */
export const KEEP = new Set([]);

/** Why a title isn't cooking ("trailer", "vlog"), or '' when it is. */
export function notCooking(title = '', id = '') {
  if (KEEP.has(id)) return '';
  if (HIDE.has(id)) return 'hidden by hand';
  for (const [re, why] of NOT_COOKING) if (re.test(title)) return why;
  return '';
}

/** A title without the hashtags creators add for YouTube ("#shorts", "#cooking"). */
export function cleanTitle(title = '') {
  const t = title
    .replace(/(^|\s)#[\p{L}\p{N}_]+/gu, ' ')
    .replace(/\s+([|:\-–—])\s*$/u, '')
    .replace(/\s+/g, ' ')
    .trim();
  return t || title.trim();
}

/** How many of each channel's newest uploads go in watch.json. */
import { cuisineInTitle, PARENTS, VIDEO_NAMED } from './cuisine.mjs';

export const PER_CHANNEL = { videos: 24, shorts: 30 };

/**
 * watch.json from the channels and each one's data file rows ({ id, n, p, sh? }, newest
 * first or not). Channels are { id, name, creator, cuisine }; `creator` is the creator id the
 * channel belongs to (its site's, or its own for a channel alone).
 *   { version: 1, built, channels: [{ id, name, creator, cuisine, url }],
 *     videos: [[channel, title, id, date]], shorts: [[channel, title, id, date]],
 *     left: { [why]: count } }
 * Rows are newest first across all channels. One bad row is skipped, not fatal.
 */
/** A channel's own address on YouTube (for the Shorts viewer's "Their channel" link), or ''. */
export function channelUrl(u) {
  return typeof u === 'string' && /^https:\/\/(www\.)?youtube\.com\/[\w@./-]+$/.test(u) ? u : '';
}

export function buildWatch(channels, rowsFor, { built = '', decode = (s) => s } = {}) {
  const out = { version: 1, built, channels: [], videos: [], shorts: [], left: {} };
  channels.forEach((ch, ci) => {
    out.channels.push({ id: ch.id, name: ch.name, creator: ch.creator || ch.id, ...(ch.cuisine ? { cuisine: ch.cuisine } : {}), ...(channelUrl(ch.url) ? { url: channelUrl(ch.url) } : {}) });
    const rows = (rowsFor(ch.id) || [])
      .filter((r) => r && typeof r.id === 'string' && /^[\w-]{11}$/.test(r.id) && typeof r.n === 'string')
      .sort((a, b) => String(b.p || '').localeCompare(String(a.p || '')));
    const take = { videos: [], shorts: [] };
    for (const r of rows) {
      const kind = r.sh ? 'shorts' : 'videos';
      if (take[kind].length >= PER_CHANNEL[kind]) continue;
      const title = decode(r.n);
      const why = notCooking(title, r.id);
      if (why) {
        out.left[why] = (out.left[why] || 0) + 1;
        continue;
      }
      take[kind].push([ci, cleanTitle(title), r.id, r.p || '']);
    }
    out.videos.push(...take.videos);
    out.shorts.push(...take.shorts);
  });
  const newest = (a, b) => b[3].localeCompare(a[3]);
  out.videos.sort(newest);
  out.shorts.sort(newest);
  return out;
}

/**
 * Each row's sixth place, when there is one, is its cuisine (a position in `cuisines`), from
 * videoCuisine(): the title's, or the channel's when its cook is a specialist.
 *
 * Every cooking video and Short the channels have, for Watch's search and "See all"
 * (public/watch-all.json, fetched by src/scripts/watch-search.ts only when someone searches,
 * and read at build time by src/lib/watch.ts for the topic shelves). Added 2026-12-03, when
 * watch.json's newest two dozen per channel made Watch look far smaller than it is.
 *   { version: 1, built, channels: [{ id, name, creator, cuisine, url }],
 *     rows: [[channel, title, id, date, short (1 or 0)]], left: { [why]: count } }
 * Newest first; a video id is kept once; one bad row is skipped, not fatal.
 */
export function buildCatalog(channels, rowsFor, { built = '', decode = (s) => s } = {}) {
  const out = { version: 1, built, channels: [], cuisines: [], rows: [], left: {} };
  const cuisineAt = new Map();
  const cuisineIndex = (c) => {
    if (!cuisineAt.has(c)) cuisineAt.set(c, out.cuisines.push(c) - 1);
    return cuisineAt.get(c);
  };
  const seen = new Set();
  channels.forEach((ch, ci) => {
    out.channels.push({ id: ch.id, name: ch.name, creator: ch.creator || ch.id, ...(ch.cuisine ? { cuisine: ch.cuisine } : {}), ...(channelUrl(ch.url) ? { url: channelUrl(ch.url) } : {}) });
    for (const r of rowsFor(ch.id) || []) {
      if (!r || typeof r.id !== 'string' || !/^[\w-]{11}$/.test(r.id) || typeof r.n !== 'string' || seen.has(r.id)) continue;
      const title = decode(r.n);
      const why = notCooking(title, r.id);
      if (why) {
        out.left[why] = (out.left[why] || 0) + 1;
        continue;
      }
      seen.add(r.id);
      const row = [ci, cleanTitle(title), r.id, typeof r.p === 'string' ? r.p : '', r.sh ? 1 : 0];
      const cuisine = videoCuisine(title, ch.cuisine, ch.name);
      if (cuisine) row.push(cuisineIndex(cuisine));
      out.rows.push(row);
    }
  });
  out.rows.sort((a, b) => b[3].localeCompare(a[3]));
  return out;
}

/**
 * A video's cuisine: one its title names or a dish that belongs to one (cuisineInTitle), else
 * its channel's, which build-index.mjs gives a channel only when its cook mostly cooks that
 * cuisine (specialistCuisine). Added 2026-12-04, Kyle: Matty Matheson's videos were "Canadian
 * cooking" only because he lives in Canada.
 */
export function videoCuisine(title, channelCuisine = '', channelName = '') {
  // A channel that signs its titles with its own name ("… - Hot Thai Kitchen!", "… - Japanese
  // Cooking 101") isn't naming a cuisine: take the name out first.
  const own = String(channelName).trim();
  const t = own ? String(title).split(own).join(' ') : String(title);
  return cuisineInTitle(t, VIDEO_NAMED) || channelCuisine || '';
}

// Where a cook lives says little about what they cook: these are never a channel's cuisine.
const GENERIC = new Set(['American', 'Canadian', 'Australian', 'British', 'English', 'New Zealand', 'International', 'World']);

/**
 * The cuisine a channel stands for, or ''. `labels` counts its cook's recipes on the site by
 * cuisine (a kind counts for its parent: South Indian for Indian). With 20 or more labelled
 * recipes, the listed cuisine has to be 60% of them (The Woks of Life is Chinese); with fewer
 * (a channel alone, a site that labels nothing), any listed cuisine but a generic one stands
 * (Maangchi is Korean; Matty Matheson isn't Canadian, J. Kenji López-Alt isn't American).
 */
export function specialistCuisine(cuisine, labels = new Map()) {
  if (!cuisine) return '';
  let labelled = 0;
  let mine = 0;
  for (const [c, n] of labels) {
    if (!c) continue;
    labelled += n;
    if (c === cuisine || PARENTS[c] === cuisine) mine += n;
  }
  if (labelled >= 20) return mine / labelled >= 0.6 ? cuisine : '';
  return GENERIC.has(cuisine) ? '' : cuisine;
}
