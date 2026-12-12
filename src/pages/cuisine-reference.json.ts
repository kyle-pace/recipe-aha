// Which cuisines have a "How to cook … food" page on the Cooking Reference, for the Recipe Aha app
// (Kyle, 2026-12-11: "a link back to cooking reference when it makes sense"). The same pairs as
// the browse pages' line (BrowsePage.astro): cuisine name to page. Fields are only ever added.
import type { APIRoute } from 'astro';
import { CUISINES } from '../lib/browse';
import { exploreRef, REFERENCE } from '../lib/explore';
import referenceJson from '../../vendor/cooking-reference/cuisines.json';

export const prerender = true;

const slugs = new Set((referenceJson as { slugs: string[] }).slugs);

export const GET: APIRoute = () => {
  const cuisines: Record<string, string> = {};
  for (const b of CUISINES) {
    const slug = exploreRef(b)?.replace(/^cuisine\//, '');
    if (slug && slugs.has(slug)) cuisines[b.name] = `${REFERENCE}/cuisines/${slug}/`;
  }
  return new Response(JSON.stringify({ version: 1, cuisines }), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
};
