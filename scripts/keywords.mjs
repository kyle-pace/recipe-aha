// A recipe's keywords, cut down to what the search can use (2026-12-10).
//
// The search reads keywords only for the words a recipe's name doesn't already have
// (src/lib/search-core.mjs: a word in the name scores as a name word before keywords are
// looked at). Sites' keywords mostly repeat the name ("Coconut Curry Noodle Soup" carries
// "coconut curry noodle soup"), which made keywords the third biggest thing in the page's
// recipes file. So the index keeps each keyword word only when it adds a word, as the search
// reads words: same result for every search, about 60% less to download.
//
// Anything in a script without spaces (Chinese, Japanese, Korean, Thai) is kept whole, since
// those are matched as a piece of the name and keywords together.
import { words } from '../src/lib/search-core.mjs';

const unspaced = (text) => /[^\u0000-ɏḀ-ỿ]/.test(text);

/** The keyword text with every word the name or an earlier keyword already has left out. */
export function newKeywords(name, keywords) {
  if (!keywords || unspaced(name) || unspaced(keywords)) return keywords;
  const have = new Set(words(name));
  const kept = [];
  for (const piece of keywords.split(/[\s·]+/)) {
    const ws = words(piece);
    if (!ws.some((w) => !have.has(w))) continue;
    kept.push(piece);
    for (const w of ws) have.add(w);
  }
  return kept.join(' ');
}
