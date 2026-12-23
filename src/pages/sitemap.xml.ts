// The sitemap, built with the site (it was a hand-kept public/sitemap.xml until 2026-11-16,
// when every creator got a page). Add new pages to PAGES; browse pages come from the index.
// Each creator's own page is left out (noindex since 2026-11-25); /creators/ stays. So is a
// cuisine with only a few recipes (`listed` in src/lib/browse.ts).
import type { APIRoute } from 'astro';
import { ALL, CRAWLED, listed } from '../lib/browse';
import { EXPLORE_LISTED } from '../lib/site';
import { APP } from '../lib/app-page.mjs';

export const prerender = true;

// Pages written by hand. They carry no lastmod: a date nobody keeps is worse than none.
// The app page joins them once the app is in the App Store (APP.live in src/lib/app-page.mjs).
const PAGES = ['/about/', '/bot/', '/how-its-built/', '/assistants/', '/privacy/', ...(APP.live ? ['/app/'] : [])];
// Pages built from the index change with every weekly crawl, so their lastmod is its date.
const FROM_INDEX = ['/', '/creators/', '/browse/', '/watch/', '/watch/shorts/', ...(EXPLORE_LISTED ? ['/explore/'] : [])];

export const GET: APIRoute = () => {
  const dated = [...FROM_INDEX, ...ALL.filter(listed).map((b) => b.path)];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[
  ...dated.map((u) => `  <url><loc>https://recipeaha.com${u}</loc><lastmod>${CRAWLED}</lastmod></url>`),
  ...PAGES.map((u) => `  <url><loc>https://recipeaha.com${u}</loc></url>`),
].join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
