// Reads a recipe from a blog page that has no recipe data (no schema.org Recipe), for
// sources marked `format: "text"` in KitchenCatalog. Kyle's call, 2026-11-30: several
// small blogs he picked (Aakhol Ghor, Dine with Dina, hsa*ba and others) write their
// recipes as plain text, and leaving them out left whole cuisines empty.
//
// It finds the post's own text (not the sidebar or the comments), splits it into lines
// at every block element, and hands the lines to the newsletter reader in post.mjs, which
// keeps a page only when it holds a run of ingredient lines with amounts plus a sign it is
// a recipe. Lines written name first ("Rohu fish - 4-5 pieces") are turned round so the
// amount leads. Only the same few facts leave this file: the name, the link, the
// ingredient names, a time and yield when written, and the page's own photo.

import { clean, decodeEntities } from './text.mjs';
import { recipeFromLines, amountLine } from './post.mjs';

// Where a post's own text starts, most specific first: Blogger, WordPress, then any article.
const STARTS = [
  /<div\b[^>]*\bclass=(["'])[^"']*\bpost-body\b[^"']*\1[^>]*>/i,
  /<div\b[^>]*\bclass=(["'])[^"']*\bentry-content\b[^"']*\1[^>]*>/i,
  /<article\b[^>]*>/i,
  /<main\b[^>]*>/i,
];
// Where it ends: the comments, the post's footer, related posts or the sidebar.
const ENDS = [
  /<div\b[^>]*\bclass=(["'])[^"']*\bpost-footer\b/i,
  /<(?:div|section|ol)\b[^>]*\bid=(["'])(?:comments|respond|disqus_thread)\1/i,
  /<(?:div|section|ol)\b[^>]*\bclass=(["'])[^"']*\b(?:comments-area|comment-list|jp-relatedposts|related-posts)\b/i,
  /<(?:aside|footer)\b/i,
];
// An <aside> is usually the sidebar, but Webflow recipe templates (The Sudanese Kitchen) put
// the ingredient list in one, inside a card whose class says so. Such an aside is not an end.
const INGREDIENT_BOX = /\bclass=(["'])[^"']*ingredient[^"']*\1[^>]*>\s*$/i;

export function postText(html) {
  const s = String(html || '');
  let start = 0;
  for (const re of STARTS) {
    const m = re.exec(s);
    if (m) { start = m.index; break; }
  }
  let end = s.length;
  const rest = s.slice(start + 1);
  for (const re of ENDS) {
    const all = new RegExp(re.source, 'gi');
    let m;
    while ((m = all.exec(rest))) {
      if (/^<aside/i.test(m[0]) && INGREDIENT_BOX.test(rest.slice(Math.max(0, m.index - 200), m.index))) continue;
      if (start + 1 + m.index < end) end = start + 1 + m.index;
      break;
    }
  }
  return s.slice(start, end);
}

// Lines at every block element and <br>. A heading or a line that is all bold is `strong`;
// items of one list share a `list` number, as in post.mjs's toLines.
export function pageLines(html) {
  const s = String(html || '')
    .replace(/<(script|style|noscript|svg|form|button|select)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  const out = [];
  let list = 0;
  let lists = 0;
  const re = /<(\/?)(h[1-6]|p|li|div|td|th|dt|dd|tr|ul|ol|br|section|label|blockquote)\b[^>]*>/gi;
  let last = 0;
  let heading = false;
  const push = (chunk) => {
    for (const piece of chunk.split(/\n/)) {
      const bold = /^\s*<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>\s*$/i.exec(piece);
      const text = clean(piece);
      if (!text) continue;
      out.push({ text: flip(text), strong: heading || Boolean(bold), heading, list });
    }
  };
  let m;
  while ((m = re.exec(s))) {
    push(s.slice(last, m.index));
    last = re.lastIndex;
    const [, close, tag] = m;
    const t = tag.toLowerCase();
    if (t === 'ul' || t === 'ol') list = close ? 0 : ++lists;
    if (/^h[1-6]$/.test(t)) heading = !close;
  }
  push(s.slice(last));
  return out;
}

// "Rohu fish - 4-5 pieces (250 grams)" → "4-5 pieces (250 grams) Rohu fish", when that reads
// as an amount line and the original doesn't. Short lines only, so prose is left alone.
// A numbered list written as paragraphs ("3. Onions - 1 big, chopped") loses its number first.
const NAME_FIRST = /^([^\d\s][^:–-]{1,40}?)\s*[-–:]\s+(.{1,80})$/;
export function flip(text) {
  if (amountLine(text)) return text;
  const bare = text.replace(/^\d{1,2}\s*[.)]\s+(?=\D)/, '');
  if (bare !== text && amountLine(bare)) return bare;
  const m = NAME_FIRST.exec(bare.replace(/[.\s]+$/, ''));
  if (!m) return text;
  // Only the amount itself comes to the front: "1 Kg Chopped, I prefer small pieces" → "1 Kg".
  const amount = m[2].split(/[,(;]/)[0].trim().replace(/\btable ?spoons?\b/i, 'tbsp').replace(/\btea ?spoons?\b/i, 'tsp');
  const turned = `${amount} ${m[1]}`;
  return amountLine(turned) ? turned : text;
}

export function recipeFromPage(html, pageUrl, { defaultCuisine } = {}) {
  const meta = (prop) => {
    const m = new RegExp(`<meta\\s+(?:property|name)=["']${prop}["']\\s+content=["']([^"']*)["']`, 'i').exec(html)
      || new RegExp(`<meta\\s+content=["']([^"']*)["']\\s+(?:property|name)=["']${prop}["']`, 'i').exec(html);
    return m ? decodeEntities(m[1]) : '';
  };
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(postText(html));
  // The post's own heading, wherever the theme puts it (Blogger's <h3 class="post-title">):
  // a Blogger page's <title> can be the blog's name alone (The Iraqi Family Cookbook).
  const heading = /<h[1-3]\b[^>]*class=["'][^"']*\b(?:entry-title|post-title)\b[^"']*["'][^>]*>([\s\S]*?)<\/h[1-3]>/i.exec(html);
  const site = meta('og:site_name');
  const tag = (/<title>([^<]*)/i.exec(html) || [])[1] || '';
  // A <title> carries the site's name after a dash or bar ("Yalanchi – The Armenian Kitchen").
  const fromTag = decodeEntities(tag).split(/\s+[|–—]\s+/)[0];
  let title = clean(meta('og:title') || (h1 && h1[1]) || (heading && heading[1].replace(/<[^>]+>/g, '')) || fromTag || '');
  // An untitled Blogger post is titled with the blog's name, which its masthead <h1> also
  // carries: that isn't the dish, so let the post's own heading name it instead. Only when
  // that <h1> is the blog's name (the whole <title>, or og:site_name): a WordPress theme puts
  // the post's own <h1> just above `entry-content`, and that one is the dish (theGundruk,
  // whose every recipe lost its name this way until 2026-12-10).
  const masthead = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  const mastText = masthead ? clean(masthead[1].replace(/<[^>]+>/g, '')) : '';
  const blogName = Boolean(mastText) && (mastText === clean(tag) || mastText === clean(site));
  if (masthead && !h1 && blogName && mastText === title) title = '';
  if (site) title = title.replace(new RegExp(`\\s*[|:–—-]\\s*${site.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i'), '');
  // Squarespace adds the section: "Afghan Lamb Kebab — Blog".
  title = title.replace(/\s+[—|]\s+(?:blog|recipes?|home|journal|news)$/i, '');
  // A title in capitals ("TENDER AFGHAN LAMB KEBAB") reads as shouting in results.
  if (/[A-Z]/.test(title) && !/[a-z]/.test(title)) title = title.toLowerCase().replace(/(^|[\s(-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
  const image = meta('og:image') || null;
  const recipe = recipeFromLines(pageLines(postText(html)), { title, link: pageUrl, image }, { defaultCuisine, titleFirst: true });
  return recipe?.n ? recipe : null; // a recipe with no name can't be found or shown
}
