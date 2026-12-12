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
    headline: 'Recipes from cooks worth knowing',
    alt: 'The app’s home screen: “What are you hungry for?”, new recipes this week and cuisines to start with, with a search box at the bottom.',
  },
  {
    id: '2-dish',
    headline: 'One search, every cook',
    alt: 'Results for dumplings: momo, gyoza, potstickers and mandu from different cooks, each with its time and cuisine.',
  },
  {
    id: '3-ingredients',
    headline: 'Cook with what you have',
    alt: 'Results for chicken and rice, starting with the recipes that use both.',
  },
  {
    id: '4-watch',
    headline: 'Watch them cook',
    alt: 'The Watch tab: a cook’s video to play, cuisines to pick from and a row of Shorts.',
  },
  {
    id: '5-creator',
    headline: 'Every recipe opens on the cook’s site',
    alt: 'A cook’s page: their site, ways to back them, and their recipes.',
  },
];
