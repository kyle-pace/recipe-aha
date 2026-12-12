// What the 404 page (src/pages/404.astro) can offer for the address that missed.
// Pure, so it's tested (not-found.test.mjs); src/scripts/not-found.ts runs it in the browser.
//
// Two kinds of help:
//   moved   a place that used to be here and lives somewhere else now, with its new link:
//           the globe and the pages for one cuisine, dish or ingredient went to the Cooking
//           Reference on 2026-12-06 (Kyle: no redirects, so this page points the way instead).
//   words   the words in the address ("/cuisine/sri-lankan/" gives "sri lankan"), put in the
//           search box so one tap searches for them. Only plain words: no numbers, file names
//           or the site's own folder names.
//
// The result never goes into an attribute or an event: the page sets it as the box's value
// and as text in a masked line (AGENTS.md, "Autocapture never carries typed words").

const REFERENCE = 'https://cookreference.com';

// Folder names that say where a page sat, not what it was about.
const FOLDERS = new Set([
  'explore', 'browse', 'cuisine', 'course', 'with', 'creators', 'watch', 'shorts', 'discover',
  'recipe', 'recipes', 'recipe-search', 'search', 'about', 'app', 'page', 'pages', 'i', 'www',
  'index', 'home', 'en', 'tag', 'tags', 'category', 'categories', 'dish', 'dishes', 'ingredient',
  'ingredients', 'globe', 'all', 'new',
]);

// What bots try on every site: no point offering to search for these.
const JUNK = /^(wp|wordpress|admin|administrator|login|xmlrpc|cgi|bin|phpmyadmin|env|git|config|backup|vendor|node_modules|well|known)$/;

const MAX_WORDS = 5;

/** Which part of the site the address was in, for the page's one event. */
export function pathKind(pathname) {
  const first = segments(pathname)[0] || '';
  if (first === 'explore' || first === 'discover') return 'explore';
  if (['creators', 'cuisine', 'course', 'with', 'watch', 'browse'].includes(first)) return first;
  return 'other';
}

/** A page that moved to the Cooking Reference: { href, text } or null. */
export function movedTo(pathname) {
  const parts = segments(pathname);
  if (parts[0] !== 'explore') return null;
  if (parts[1] === 'globe') {
    return { href: `${REFERENCE}/globe/${parts.slice(2).map(encodeURIComponent).join('/')}${parts.length > 2 ? '/' : ''}`, text: 'The globe of cuisines has a new home' };
  }
  if (parts[1] === 'ingredients' && parts.length === 2) {
    return { href: `${REFERENCE}/ingredients/`, text: 'Every ingredient, A to Z, has a new home' };
  }
  if (['cuisine', 'dish', 'ingredient'].includes(parts[1]) && parts[2] && /^[a-z0-9-]+$/.test(parts[2])) {
    const name = parts[2].replace(/-/g, ' ');
    return { href: `${REFERENCE}/globe/${parts[1]}/${parts[2]}/`, text: `Read about ${name}` };
  }
  return null;
}

/** The words worth searching for in the address, or '' when there are none. */
export function wordsIn(pathname) {
  const all = segments(pathname);
  if (all.some((p) => p.startsWith('.') || p.split(/[-_.]/).some((w) => JUNK.test(w)))) return '';
  const parts = all.filter((p) => !FOLDERS.has(p));
  // The last part that reads as words: "/cuisine/sri-lankan/" and "/recipes/mapo-tofu.html".
  for (let k = parts.length - 1; k >= 0; k--) {
    const words = parts[k]
      .replace(/\.(html?|php|aspx?)$/, '')
      .split(/[-_+\s]+/)
      .filter((w) => /^\p{L}{2,}$/u.test(w));
    if (!words.length) continue;
    if (words.length === 1 && FOLDERS.has(words[0])) continue;
    return words.slice(0, MAX_WORDS).join(' ');
  }
  return '';
}

function segments(pathname) {
  let path = String(pathname || '').slice(0, 300);
  try {
    path = decodeURIComponent(path);
  } catch {}
  return path
    .toLowerCase()
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);
}
