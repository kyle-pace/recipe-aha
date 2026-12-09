// Which language a page is written in, for a site that mixes languages under the same paths
// (crawl.language in KitchenCatalog; Vienna Sunday Kitchen posts in English and German side by
// side, and marks every page lang="de"). Recipe Aha reads English only (Kyle, 2026-12-08).
//
// It counts the small, common words of each language in the page's text (scripts and styles
// left out): a recipe in German is full of "und", "mit" and "die", one in English of "the",
// "and" and "with". Names of dishes don't count, since they're often in the other language.

const WORDS = {
  en: ['the', 'and', 'with', 'of', 'to', 'for', 'is', 'you', 'it', 'this', 'until', 'into', 'add', 'minutes', 'cup', 'cups'],
  de: ['und', 'der', 'die', 'das', 'mit', 'für', 'ist', 'ein', 'eine', 'nicht', 'den', 'zu', 'auf', 'bis', 'minuten', 'dann'],
  fr: ['et', 'le', 'la', 'les', 'avec', 'pour', 'est', 'une', 'dans', 'pas', 'du', 'des', 'jusqu', 'puis'],
  es: ['y', 'el', 'los', 'las', 'con', 'para', 'es', 'una', 'del', 'por', 'hasta', 'minutos', 'luego'],
  it: ['e', 'il', 'gli', 'con', 'per', 'è', 'una', 'della', 'nel', 'fino', 'minuti', 'poi'],
  pt: ['e', 'o', 'os', 'com', 'para', 'é', 'uma', 'do', 'da', 'até', 'minutos', 'depois'],
  nl: ['en', 'het', 'de', 'met', 'voor', 'is', 'een', 'niet', 'van', 'tot', 'minuten', 'dan'],
};

// Fewer hits than this, in every language, and the page gives no clear answer.
const MIN_HITS = 20;

/** Counts of each language's common words in a page. */
export function languageCounts(html) {
  const text = String(html || '')
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .toLowerCase();
  const counts = Object.fromEntries(Object.keys(WORDS).map((k) => [k, 0]));
  const sets = Object.entries(WORDS).map(([k, list]) => [k, new Set(list)]);
  for (const w of text.match(/[\p{L}]+/gu) || []) {
    for (const [k, set] of sets) if (set.has(w)) counts[k]++;
  }
  return counts;
}

/**
 * Whether a page is in the wanted language: its common words lead by a clear margin.
 * A page with too few words to tell is kept (a short recipe shouldn't vanish on a guess).
 */
export function inLanguage(html, lang) {
  if (!lang || !WORDS[lang]) return true;
  const counts = languageCounts(html);
  const mine = counts[lang];
  const others = Math.max(...Object.entries(counts).filter(([k]) => k !== lang).map(([, n]) => n));
  if (mine < MIN_HITS && others < MIN_HITS) return true;
  return mine > others * 1.5;
}
