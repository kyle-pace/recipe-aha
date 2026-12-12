// Ready-made first results for common search links (2026-12-10, Kyle: "Build it").
//
// The whole recipe index is about 1.3 MB on the wire and takes a phone a couple of seconds
// to get ready, so a link like /?cuisine=Korean or /?q=mapo+tofu used to wait for all of it
// before showing a single recipe. The build now works out the first page of results for the
// links people arrive on most (every dish idea and dish phrase, each cuisine, course, creator
// and common ingredient), and writes each one to a small file: the recipes on that first
// page, in index.json's own row shape, and how many there are in all. The page fetches the
// one file its address names, plus a shared file with everything but the recipes (the
// ingredient list, the creators, the cuisines), draws those rows the usual way, and swaps
// in the full search when the index is ready.
//
// This file is the part both sides need: which addresses have a ready-made file, and its
// name. The build (scripts/quick-results.mjs) and the page (src/scripts/search.ts) both use
// it, so they can't disagree.
import { cleanQ } from './page-state.mjs';

/** How many results the first page shows (PAGE in src/scripts/search.ts). */
export const QUICK_ROWS = 24;

/** The address parameters a ready-made file can stand for, one at a time. */
export const QUICK_KINDS = ['q', 'with', 'cuisine', 'course', 'site'];

/** Words as the key holds them: one space between, lowercase (the search ignores case). */
const keyWords = (text) => cleanQ(text).toLowerCase();

/**
 * The key of an address that may have a ready-made file: "q=mapo tofu", "cuisine=Korean",
 * "with=tofu". Null for anything else: two things at once, a filter, an order, a list.
 * Campaign tags (utm_*) are ignored. `search` is location.search, with or without its "?".
 */
export function quickKey(search) {
  const p = new URLSearchParams(String(search ?? '').replace(/^\?/, ''));
  let key = null;
  for (const [k, v] of p) {
    if (k.startsWith('utm_')) continue;
    if (key || !QUICK_KINDS.includes(k)) return null;
    const value = k === 'q' ? keyWords(v) : v.trim();
    // One ingredient or creator only, and no empty values.
    if (!value || (k !== 'q' && value.includes(','))) return null;
    key = `${k}=${value}`;
  }
  return key;
}

/** The address a key stands for, as the page's own links write it. */
export const quickSearch = (key) => {
  const at = key.indexOf('=');
  return `?${new URLSearchParams([[key.slice(0, at), key.slice(at + 1)]])}`;
};

/** A short, stable hash (FNV-1a, 32 bits), so two keys that read alike get different files. */
function fnv(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/** The file a key's results are in, inside the build's folder: "q-mapo-tofu-1x2y3z.json". */
export function quickFile(key) {
  const at = key.indexOf('=');
  const slug = key
    .slice(at + 1)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return `${key.slice(0, at)}-${slug ? slug + '-' : ''}${fnv(key)}.json`;
}
