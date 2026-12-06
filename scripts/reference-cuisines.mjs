// The cooking reference's cuisine pages (cooking.kylepace.net/cuisines/<slug>/), so a cuisine
// page here can link to "how to cook it" there (Kyle, 2026-12-06, after the globe moved
// there). Both sites take their cuisine slugs from the world cuisine explorer, so our
// explorer match (exploreRef in src/lib/explore.ts) gives the reference's slug; this list
// says which of those the reference really has a page for.
//
//   node scripts/reference-cuisines.mjs [path-to-cooking-reference]
//
// Reads src/data/cuisines.json in a clone beside this repo and writes
// vendor/cooking-reference/cuisines.json. Refuses a thin list (under 300), so a broken
// clone never takes the links away.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MIN_CUISINES = 300;

/** Slugs from the reference's cuisines.json: skips a bad record, refuses a thin list. */
export function referenceSlugs(data) {
  const list = Array.isArray(data) ? data : data?.cuisines;
  if (!Array.isArray(list)) throw new Error('cuisines.json is not a list of cuisines');
  const slugs = [];
  for (const c of list) {
    if (typeof c?.slug === 'string' && /^[a-z0-9-]+$/.test(c.slug)) slugs.push(c.slug);
    else console.warn('Skipped a cuisine with no usable slug:', JSON.stringify(c)?.slice(0, 80));
  }
  const unique = [...new Set(slugs)].sort();
  if (unique.length < MIN_CUISINES) throw new Error(`Only ${unique.length} cuisines; refusing a list under ${MIN_CUISINES}.`);
  return unique;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const src = join(resolve(process.argv[2] || join(root, '..', 'cooking-reference')), 'src/data/cuisines.json');
  if (!existsSync(src)) {
    console.error(`No ${src}. Clone kyle-pace/cooking-reference beside this repo, or pass its path.`);
    process.exit(1);
  }
  const slugs = referenceSlugs(JSON.parse(readFileSync(src, 'utf8')));
  mkdirSync(join(root, 'vendor/cooking-reference'), { recursive: true });
  writeFileSync(join(root, 'vendor/cooking-reference/cuisines.json'), JSON.stringify({ built: new Date().toISOString().slice(0, 10), slugs }, null, 0) + '\n');
  console.log(`Wrote ${slugs.length} cuisine slugs.`);
}
