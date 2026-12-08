// The day a recipe was published, as the site itself says it, for "New this week".
// Read from, in order: the recipe's own data (schema.org datePublished), the post or page
// it sits in (the same field on a BlogPosting, Article or WebPage in the page's JSON-LD),
// the page's article:published_time, a datePublished in microdata, and a <time> or <abbr>
// the theme marks as the post's published date (Blogger). Never a sitemap's lastmod or the
// day we found it: those say when a page changed or when we looked, not when it was new.
// Returns 'YYYY-MM-DD', or '' when the page gives no date we can trust.

import { decodeEntities } from './text.mjs';

const POSTS = ['BlogPosting', 'Article', 'NewsArticle', 'SocialMediaPosting'];

export function publishedDate(html, raw, today = new Date().toISOString().slice(0, 10)) {
  const s = String(html || '');
  const tries = [
    raw && raw.datePublished,
    ...fromJsonLd(s),
    meta(s, 'article:published_time'),
    meta(s, 'og:published_time'),
    itemprop(s),
    marked(s),
  ];
  for (const t of tries) {
    const day = toDay(Array.isArray(t) ? t[0] : t, today);
    if (day) return day;
  }
  return '';
}

// A date as 'YYYY-MM-DD', or '' when it isn't one. A date written with its own day first
// ("2026-12-07T22:00:00-08:00") keeps the site's own day. Anything before 1995 or after
// tomorrow is a broken field, not a date.
export function toDay(value, today = new Date().toISOString().slice(0, 10)) {
  if (typeof value !== 'string' || !value.trim()) return '';
  const v = decodeEntities(value.trim());
  let day = '';
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
  if (iso) day = iso[0];
  else if (/\d{4}/.test(v) && /[a-z]/i.test(v)) {
    const d = new Date(v);
    if (!Number.isNaN(d.getTime())) day = d.toISOString().slice(0, 10);
  }
  if (!day || Number.isNaN(Date.parse(day))) return '';
  const tomorrow = new Date(Date.parse(today) + 864e5).toISOString().slice(0, 10);
  if (day < '1995-01-01' || day > tomorrow) return '';
  return day;
}

// datePublished from every JSON-LD block: a Recipe's first, then a post's, then a page's.
function fromJsonLd(html) {
  const found = { recipe: [], post: [], page: [] };
  for (const m of html.matchAll(/<script[^>]*type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data;
    try {
      data = JSON.parse(m[1].trim().replace(/^<!\[CDATA\[|\]\]>$/g, ''));
    } catch {
      continue;
    }
    walk(data, found, 0);
  }
  return [...found.recipe, ...found.post, ...found.page];
}

function walk(node, found, depth) {
  if (!node || typeof node !== 'object' || depth > 6) return;
  if (Array.isArray(node)) {
    for (const n of node) walk(n, found, depth + 1);
    return;
  }
  const types = [].concat(node['@type'] || []);
  if (node.datePublished) {
    if (types.includes('Recipe')) found.recipe.push(node.datePublished);
    else if (types.some((t) => POSTS.includes(t))) found.post.push(node.datePublished);
    else if (types.includes('WebPage')) found.page.push(node.datePublished);
  }
  for (const key of ['@graph', 'mainEntity', 'mainEntityOfPage', 'hasPart', 'itemListElement', 'item']) walk(node[key], found, depth + 1);
}

function meta(html, prop) {
  const m = new RegExp(`<meta\\s+(?:property|name)=["']${prop}["']\\s+content=["']([^"']*)["']`, 'i').exec(html)
    || new RegExp(`<meta\\s+content=["']([^"']*)["']\\s+(?:property|name)=["']${prop}["']`, 'i').exec(html);
  return m ? m[1] : '';
}

function itemprop(html) {
  const m = /<[a-z]+\b[^>]*\bitemprop=["']datePublished["'][^>]*>/i.exec(html);
  if (!m) return '';
  return (/\b(?:content|datetime)=["']([^"']+)["']/i.exec(m[0]) || [])[1] || '';
}

// <time class="published" datetime="…">, <time class="entry-date published" datetime="…">,
// Blogger's <abbr class="published" title="…">.
function marked(html) {
  const t = /<time\b[^>]*\bclass=["'][^"']*\bpublished\b[^"']*["'][^>]*>/i.exec(html);
  if (t) return (/\bdatetime=["']([^"']+)["']/i.exec(t[0]) || [])[1] || '';
  const a = /<abbr\b[^>]*\bclass=["'][^"']*\bpublished\b[^"']*["'][^>]*>/i.exec(html);
  if (a) return (/\btitle=["']([^"']+)["']/i.exec(a[0]) || [])[1] || '';
  return '';
}

// Recipes found before the crawler read publish dates have none. One found in the last
// `days` days whose page the sitemap says changed in that time (or gives no lastmod) is
// fetched once more for its date, so this week's new recipes aren't missed. An older one
// can't have been published this week. `p: ''` means we looked and the page gives none.
export function needsDate(recipe, lastmod, today, days = 8) {
  if (!recipe || recipe.p !== undefined || !recipe.a) return false;
  const since = new Date(Date.parse(today) - days * 864e5).toISOString().slice(0, 10);
  if (recipe.a < since) return false;
  return !lastmod || String(lastmod).slice(0, 10) >= since;
}
// At most this many pages a run per site are fetched again only for their date.
export const DATE_REFETCH_LIMIT = 100;
