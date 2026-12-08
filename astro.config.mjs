// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// Recipe Aha (finDish until 2026-11-29) lives at recipeaha.com. It moved from
// kylepace.dev/recipe-search/ to findish.now on 2026-11-16, and findish.now still answers. It's
// its own Worker on its own domain (the Custom Domain in wrangler.jsonc), so it serves
// everything at the root: pages in src/pages/, public files in public/, the favicon,
// robots.txt, sitemap.xml and the 404 page.
export default defineConfig({
  site: 'https://recipeaha.com',
  session: false,
  // Discover became the second half of Explore on 2026-11-26. Its data files
  // (/discover.json, /discover/keys.json) stay where they are.
  // Broad labels stopped being cuisines on 2026-12-01 ("Asian is not a cuisine"), so their
  // browse pages are gone; send anyone who had one to the full list.
  redirects: {
    '/discover': '/explore/#shelves',
    // Shorts were called Quick tips for their first night (2026-12-03).
    '/watch/tips': '/watch/shorts/',
    ...Object.fromEntries(['asian', 'western', 'international', 'fusion', 'european', 'latin', 'italian-japanese-fusion'].map((c) => [`/cuisine/${c}`, '/browse/'])),
    // The 2026-12-08 cleanup (scripts/cuisine.mjs): labels that aren't cuisines and parts of the
    // world go to the full list; a split or misspelled label goes to the cuisine it folds into.
    ...Object.fromEntries(['n', 'na', 'best', 'baked-goodies', 'continental', 'fushion', 'eastern-europe', 'eastern-european', 'western-europe',
      'north-africa', 'north-america', 'south-and-central-america', 'south-asia', 'african', 'west-african', 'east-african',
      'latin-american', 'south-american'].map((c) => [`/cuisine/${c}`, '/browse/'])),
    ...Object.fromEntries(Object.entries({
      'middle-east': 'middle-eastern', tamilnadu: 'indian', andhra: 'indian', chettinad: 'indian', ligure: 'ligurian', liguria: 'ligurian',
      'italian-riviera': 'ligurian', italiana: 'italian', 'south-africa': 'south-african', 'american-italian': 'italian-american',
      'japanese-western': 'japanese', 'japanese-chinese': 'japanese', island: 'caribbean',
    }).map(([from, to]) => [`/cuisine/${from}`, `/cuisine/${to}/`])),
  },
  adapter: cloudflare({ imageService: 'compile' }),
});
