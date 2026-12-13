// The app page (/app/, src/pages/app.astro): the iPhone and iPad app, Recipe Aha! on the App Store.
//
// Unlisted until the app is out (Kyle, 2026-12-12: "it can be unlisted for now since the app is not
// live yet, but I will plan to put a download banner etc on that page when it goes live").
//
// Live since 2026-12-13 (Kyle: "yeah lets do it", the day Apple approved 1.0). APP.live:
//   - shows Apple's App Store badge in the download spot (public/app/app-store-badge.svg, Apple's own
//     black US artwork, from https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg
//     (see https://developer.apple.com/app-store/marketing/guidelines/); the test in
//     app-page.test.mjs fails while live is on and the file is missing),
//   - adds Safari's own download banner (<meta name="apple-itunes-app">, `banner` below) to the pages
//     people search and browse on, not only this one (see BANNER_NOTE),
//   - lets search engines index the page and puts it in the sitemap and the footer ("The app").
// Off, the spot says the app is coming, and nothing links here.
export const APP = {
  live: true,
  // Recipe Aha! in App Store Connect (bundle ID com.recipeaha).
  storeId: '6846350106',
};
// Safari's own App Store banner (Smart App Banner). BANNER_NOTE: it shows only in Safari on an
// iPhone or iPad, says "Open" instead of "Get" once the app is installed, can be closed and stays
// closed, and sits above the page, so it moves nothing and needs no code or analytics of ours.
// That makes it the quietest way to tell phone visitors, which is why it goes on the search,
// Browse, Watch, Creators and the browse pages, the About page and this one (each page adds
// {banner && <meta slot="head" name="apple-itunes-app" content={banner} />}). Taps on it can't be
// counted. To keep it to this page only, take that line out of the others.
export const banner = APP.live ? `app-id=${APP.storeId}` : '';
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
