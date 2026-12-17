// The search's settings, set on /settings/ (Kyle, 2026-12-17: "simple settings... have it
// persist as long as the cookie session is active"): a diet, groups to always leave out and
// any other words to leave out ("cilantro"), and whether results include videos. Every search uses them unless they're turned
// off for that search. They're kept in a session cookie, so they last across tabs until the
// browser closes. The site never reads the cookie on its server; only the page does.

// The diets search-core knows (DIETS there), written out so /settings/ doesn't load the search.
const isDiet = (d) => ['pescatarian', 'vegetarian', 'vegan'].includes(d);

export const PREFS_COOKIE = 'recipe-aha-settings';

/** What can be left out from the settings: the index's groups (scripts/diet.mjs), by id, with their names. */
export const PREF_OUT = [
  ['any-dairy', 'Dairy'],
  ['any-egg', 'Eggs'],
  ['any-nuts', 'Nuts'],
  ['any-shellfish', 'Shellfish'],
  ['any-pork', 'Pork'],
];
const OUT_IDS = new Set(PREF_OUT.map(([id]) => id));
/** At most this many typed words, each at most WORD_MAX long. */
export const WORDS_MAX = 12;
const WORD_MAX = 40;

/** A typed thing to leave out, tidied: lower case, letters, spaces, hyphens and apostrophes. '' when nothing's left. */
export function prefWord(text = '') {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}' -]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, WORD_MAX)
    .trim();
}
const wordsOf = (list) => [...new Set(list.map(prefWord).filter(Boolean))].slice(0, WORDS_MAX);

/**
 * The settings in a document.cookie string: { diet: '' | 'pescatarian' | 'vegetarian' | 'vegan', out: group ids, words: other things to leave out, videos: false when results leave videos out }.
 * Anything unknown is dropped.
 */
export function readPrefs(cookie = '') {
  const raw = cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(PREFS_COOKIE + '='));
  let p;
  try {
    p = new URLSearchParams(decodeURIComponent(raw?.slice(PREFS_COOKIE.length + 1) || ''));
  } catch {
    p = new URLSearchParams();
  }
  const diet = p.get('diet');
  return {
    diet: isDiet(diet) ? diet : '',
    out: [...new Set((p.get('out') || '').split(',').filter((id) => OUT_IDS.has(id)))],
    words: wordsOf((p.get('not') || '').split(',')),
    videos: p.get('videos') !== '0',
  };
}

/** The cookie that keeps these settings, or clears it when there are none. No Max-Age: it ends with the browser session. */
export function prefsCookie({ diet = '', out = [], words = [], videos = true }, secure = true) {
  const p = new URLSearchParams();
  if (isDiet(diet)) p.set('diet', diet);
  const kept = out.filter((id) => OUT_IDS.has(id));
  if (kept.length) p.set('out', kept.join(','));
  const ws = wordsOf(words);
  if (ws.length) p.set('not', ws.join(','));
  if (videos === false) p.set('videos', '0');
  const value = p.toString();
  const attrs = `; Path=/; SameSite=Lax${secure ? '; Secure' : ''}`;
  return value ? `${PREFS_COOKIE}=${encodeURIComponent(value)}${attrs}` : `${PREFS_COOKIE}=${attrs}; Max-Age=0`;
}

/** Whether any setting is on. */
export const hasPrefs = (p) => !!(p.diet || p.out.length || p.words.length || p.videos === false);
