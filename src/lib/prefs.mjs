// The search page's settings (Kyle, 2026-12-17: "simple settings... have it persist as long
// as the cookie session is active"): a diet and the things to always leave out. Each search
// someone starts begins with them, as tags they can take off that one search. They're kept
// in a session cookie, so they last across tabs until the browser closes. The site never
// reads the cookie on its server; only the page does.
import { isDiet } from './search-core.mjs';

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

/**
 * The settings in a document.cookie string: { diet: '' | 'pescatarian' | 'vegetarian' | 'vegan', out: group ids }.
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
  };
}

/** The cookie that keeps these settings, or clears it when there are none. No Max-Age: it ends with the browser session. */
export function prefsCookie({ diet = '', out = [] }, secure = true) {
  const p = new URLSearchParams();
  if (isDiet(diet)) p.set('diet', diet);
  const kept = out.filter((id) => OUT_IDS.has(id));
  if (kept.length) p.set('out', kept.join(','));
  const value = p.toString();
  const attrs = `; Path=/; SameSite=Lax${secure ? '; Secure' : ''}`;
  return value ? `${PREFS_COOKIE}=${encodeURIComponent(value)}${attrs}` : `${PREFS_COOKIE}=${attrs}; Max-Age=0`;
}

/** Whether any setting is on. */
export const hasPrefs = (p) => !!(p.diet || p.out.length);
