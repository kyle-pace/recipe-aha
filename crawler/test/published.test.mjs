import { test } from 'node:test';
import assert from 'node:assert/strict';
import { publishedDate, toDay, needsDate } from '../lib/published.mjs';
import { extractRecipe } from '../lib/extract.mjs';
import { parseFeed } from '../lib/feed.mjs';

const TODAY = '2026-12-08';

// The shape Yoast SEO and WP Recipe Maker write on most WordPress recipe sites: a graph with
// the post (Article), the page (WebPage) and the recipe, each with its own datePublished.
const wordpress = `<html><head>
<meta property="article:published_time" content="2026-12-03T15:00:00+00:00" />
<script type="application/ld+json" class="yoast-schema-graph">{"@context":"https://schema.org","@graph":[
{"@type":"Article","@id":"https://a.test/mapo-tofu/#article","headline":"Mapo Tofu","datePublished":"2026-12-03T15:00:00+00:00","dateModified":"2026-12-05T10:00:00+00:00"},
{"@type":"WebPage","@id":"https://a.test/mapo-tofu/","datePublished":"2026-12-03T15:00:00+00:00"},
{"@type":"Recipe","name":"Mapo Tofu","datePublished":"2026-12-02T22:10:00-08:00","recipeIngredient":["1 block tofu","2 tbsp doubanjiang","1 scallion"]}
]}</script></head><body></body></html>`;

test('a recipe’s own datePublished wins, in the site’s own day', () => {
  assert.equal(publishedDate(wordpress, null, TODAY), '2026-12-02');
});

test('a post’s date when the recipe has none, then a page’s, then the meta tag', () => {
  const noRecipeDate = wordpress.replace('"datePublished":"2026-12-02T22:10:00-08:00",', '');
  assert.equal(publishedDate(noRecipeDate, null, TODAY), '2026-12-03');
  const pageOnly = `<script type="application/ld+json">{"@graph":[{"@type":"WebPage","datePublished":"2026-11-20"},{"@type":"Recipe","name":"X"}]}</script>`;
  assert.equal(publishedDate(pageOnly, null, TODAY), '2026-11-20');
  assert.equal(publishedDate('<meta content="2026-12-01T08:00:00Z" property="article:published_time">', null, TODAY), '2026-12-01');
});

test('microdata, a theme’s <time class="published"> and Blogger’s <abbr class="published">', () => {
  assert.equal(publishedDate('<div itemscope itemtype="https://schema.org/Recipe"><meta itemprop="datePublished" content="2026-12-04"></div>', null, TODAY), '2026-12-04');
  assert.equal(publishedDate('<time class="entry-date published" datetime="2026-12-05T09:00:00+05:30">5 Dec</time>', null, TODAY), '2026-12-05');
  assert.equal(publishedDate('<abbr class="published" itemprop="x" title="2026-12-06T10:15:00-08:00">10:15 AM</abbr>', null, TODAY), '2026-12-06');
});

test('broken pages give no date instead of a wrong one', () => {
  assert.equal(publishedDate('', null, TODAY), '');
  assert.equal(publishedDate('<script type="application/ld+json">{"@type":"Recipe","datePublished":</script>', null, TODAY), '');
  assert.equal(publishedDate('<script type="application/ld+json">{"@type":"Recipe","datePublished":"soon"}</script>', null, TODAY), '');
  // A modified date is not a published date.
  assert.equal(publishedDate('<script type="application/ld+json">{"@type":"Recipe","dateModified":"2026-12-07"}</script>', null, TODAY), '');
  // Years out, or before the web had recipe blogs, is a broken field.
  assert.equal(publishedDate('<script type="application/ld+json">{"@type":"Recipe","datePublished":"2031-01-01"}</script>', null, TODAY), '');
  assert.equal(publishedDate('<script type="application/ld+json">{"@type":"Recipe","datePublished":"0001-01-01T00:00:00"}</script>', null, TODAY), '');
});

test('toDay reads written-out dates too', () => {
  assert.equal(toDay('December 7, 2026', TODAY), '2026-12-07');
  assert.equal(toDay('2026-12-09', TODAY), '2026-12-09'); // tomorrow: time zones
  assert.equal(toDay('2026-12-10', TODAY), '');
  assert.equal(toDay(20261207, TODAY), '');
});

test('extractRecipe keeps the date as p, and "" when the page gives none', () => {
  const r = extractRecipe(wordpress, 'https://a.test/mapo-tofu/', { today: TODAY });
  assert.equal(r.p, '2026-12-02');
  const none = extractRecipe(wordpress.replace(/,"datePublished":"[^"]*"/g, '').replace(/<meta property="article:published_time"[^>]*>/, ''), 'https://a.test/mapo-tofu/', { today: TODAY });
  assert.equal(none.p, '');
});

test('a feed post’s date is its pubDate', () => {
  const [post] = parseFeed('<rss><channel><item><title>Soup</title><link>https://n.test/p/soup</link><pubDate>Thu, 04 Dec 2026 12:00:00 GMT</pubDate></item></channel></rss>');
  assert.equal(post.date, '2026-12-04');
});

test('needsDate: only recent recipes with no date yet, whose page changed lately', () => {
  assert.equal(needsDate({ a: '2026-12-06' }, '2026-12-06T10:00:00Z', TODAY), true);
  assert.equal(needsDate({ a: '2026-12-06' }, undefined, TODAY), true); // no lastmod to go by
  assert.equal(needsDate({ a: '2026-12-06' }, '2019-04-01', TODAY), false); // unchanged since 2019
  assert.equal(needsDate({ a: '2026-11-02' }, '2026-12-06', TODAY), false); // found long ago
  assert.equal(needsDate({ a: '2026-12-06', p: '' }, '2026-12-06', TODAY), false); // already looked
  assert.equal(needsDate({ a: '2026-12-06', p: '2026-12-05' }, '2026-12-06', TODAY), false);
});
