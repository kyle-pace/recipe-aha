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
    // "Report a problem" became the contact form on its first day (2026-12-12).
    '/report': '/contact/',
    // Shorts were called Quick tips for their first night (2026-12-03).
    '/watch/tips': '/watch/shorts/',
    ...Object.fromEntries(['asian', 'western', 'international', 'fusion', 'european', 'latin', 'italian-japanese-fusion'].map((c) => [`/cuisine/${c}`, '/browse/'])),
    // Labels cleaned up on 2026-12-08 (scripts/cuisine.mjs): a label written another way forwards
    // to the cuisine it joined; one that isn't a cuisine goes to the full list.
    ...Object.fromEntries(['n', 'na', 'best', 'baked-goodies', 'continental', 'fushion', 'island', 'other'].map((c) => [`/cuisine/${c}`, '/browse/'])),
    ...Object.fromEntries(Object.entries({
      'middle-east': 'middle-eastern', 'eastern-europe': 'eastern-european', 'western-europe': 'western-european', 'north-africa': 'north-african',
      'south-asia': 'south-asian', 'south-and-central-america': 'latin-american', 'north-america': 'american', 'south-africa': 'south-african',
      ligure: 'ligurian', liguria: 'ligurian', 'italian-riviera': 'ligurian', italiana: 'italian', 'american-italian': 'italian-american',
      'japanese-western': 'japanese', 'japanese-chinese': 'japanese', tamilnadu: 'indian', andhra: 'indian', chettinad: 'indian',
      // Overlapping pages merged on 2026-12-23.
      'new-mexico': 'new-mexican', southwest: 'southwestern', 'south-western': 'southwestern', 'southern-food': 'southern', 'southern-us': 'southern',
      'new-orleans': 'creole', 'united-states': 'american', 'greek-cuisine-politiki-kouzina': 'greek',
    }).map(([from, to]) => [`/cuisine/${from}`, `/cuisine/${to}/`])),
  },
  adapter: cloudflare({ imageService: 'compile' }),
});
