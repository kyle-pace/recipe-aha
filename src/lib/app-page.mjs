// The app page (/app/, src/pages/app.astro): the iPhone and iPad app, Recipe Aha! on the App Store.
//
// Unlisted until the app is out (Kyle, 2026-12-12: "it can be unlisted for now since the app is not
// live yet, but I will plan to put a download banner etc on that page when it goes live").
//
// GOING LIVE is one switch: set APP.live to true. That
//   - shows the App Store badge in the download spot (public/app/app-store-badge-black.svg and
//     -white.svg: download Apple's own artwork from https://developer.apple.com/app-store/marketing/guidelines/
//     first; the test in app-page.test.mjs fails while live is on and either file is missing),
//   - adds Safari's own download banner on this page (<meta name="apple-itunes-app">),
//   - lets search engines index the page and puts it in the sitemap and the footer.
// Until then the spot says the app is coming, and nothing links here.
export const APP = {
  live: false,
  // Recipe Aha! in App Store Connect (bundle ID com.recipeaha).
  storeId: '6846350106',
};
export const appStoreUrl = (id = APP.storeId) => `https://apps.apple.com/app/id${id}`;

// The screens, in the store's order, with the store's headlines. The pictures come from the app's
// repo (design/store/marketing/iphone-6.3/<id>.png) through scripts/app-shots.mjs, which writes
// public/app/shots/<id>.webp. To swap a screen: put the new store screenshot in that folder and run
// the script. To add or reorder: change this list, then run it.
export const SHOT_WIDTH = 600;
export const SHOTS = [
  {
    id: '1-home',
    headline: 'Find a dish from cooks worth knowing',
    alt: 'The app’s home screen: “What are you hungry for?” with “dumplings” typed in the box and suggestions under it, an ingredient and dumpling recipes from different cooks.',
  },
  {
    id: '2-dish',
    headline: 'Search 100+ cooks at once',
    alt: 'Results for dumplings: momo, potstickers, mandu and pierogi from four different cooks, each with its time and cuisine, and quick filters at the bottom.',
  },
  {
    id: '3-ingredients',
    headline: 'Start with what’s in your fridge',
    alt: 'Results for cabbage and pork, starting with the 7 recipes that use both: potsticker dumplings, gołąbki cabbage rolls and kimchi mandu.',
  },
  {
    id: '4-watch',
    headline: 'Watch them make it',
    alt: 'The Watch tab: a cook’s video of folding pork and cabbage jiaozi, ready to play, cuisines to pick from and a row of Shorts.',
  },
  {
    id: '5-creator',
    headline: 'Get to know the cook, and support them',
    alt: 'A cook’s page: who they are, a link to their site, their membership and cookbook to back them, and their recipes.',
  },
];
