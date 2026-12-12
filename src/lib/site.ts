// Recipe Aha's own domain settings for kp-design's LabLayout: the name in tab titles and
// share cards, the Amplitude project, and the footer links. Recipe Aha started as a lab on
// kylepace.dev, moved to findish.now on 2026-11-16 as finDish, and was renamed Recipe Aha!
// at recipeaha.com on 2026-11-29 (findish.now still answers).
import { APP } from './app-page.mjs';

// Analytics: Recipe Aha's own Amplitude project, "Recipe Aha" (910064), since 2026-11-16. Before
// that it shared kylepace.dev's (902556), where its older events stay. The daily popularity
// job (scripts/popularity.mjs) reads this project with the secrets AMPLITUDE_API_KEY and
// AMPLITUDE_SECRET_KEY.
// Explore (/explore/, added 2026-11-26, Kyle's call): World cuisine's globe and its pages for
// every cuisine, dish and ingredient, moved here from kylepace.dev/world-cuisine/, plus the
// week's recipe shelves (what was the unlisted Discover page). It is Recipe Aha's way to browse
// when you don't know what to search for. Listed since 2026-11-26: the home page and the
// footer link to it and /explore/ is in the sitemap (Every ingredient, /explore/ingredients/, moved to the Cooking Reference on 2026-12-06). Turning this
// off takes all of that away again and asks search engines not to index them.
export const EXPLORE_LISTED = true;

// Ask, the chat experiment (src/chat/, src/scripts/chat.ts, /api/chat). Paused 2026-11-26
// (Kyle: "remove mention of the ask project for now"): while this is off, ?chat=1 does
// nothing, /api/chat answers "off" without calling Claude, and no page mentions Ask, so the
// privacy page can say plainly that what you type stays on your device. Turning it back on
// means putting the privacy page's Ask section back first (it is in git history).
export const ASK_ENABLED = false;

export const SITE = {
  name: 'Recipe Aha',
  analytics: { apiKey: '8c102a3b3b5f8f0206dd6883f2b389cf', liveHosts: ['recipeaha.com', 'findish.now'] },
  // Recipe Aha has no top bar (Kyle, 2026-11-16): it's a standalone product, so the way
  // around is this footer.
  // Kept short (Kyle, 2026-11-26: "a bit too much in the footer", and his name was there
  // twice): kp-design adds "Send feedback" in front and "Made by Kyle Pace" above. What
  // left is still linked elsewhere: New this week is a shelf on Explore, Browse is linked
  // from Explore and About, For AI assistants from About, Accessibility from the display
  // settings panel, and the name at the top of every page goes back to the search.
  // Creators first since 2026-12-08 (Kyle: "putting creators first").
  footer: [
    { href: '/creators/', label: 'Creators' },
    ...(EXPLORE_LISTED ? [{ href: '/explore/', label: 'Browse' }] : [{ href: '/browse/', label: 'Browse' }]),
    // Watch (added 2026-12-03): the creators' cooking videos and Shorts.
    { href: '/watch/', label: 'Watch' },
    { href: '/?saved=1', label: 'Saved' },
    // The app page (/app/, added 2026-12-12): only once the app is in the App Store (APP.live).
    ...(APP.live ? [{ href: '/app/', label: 'The app' }] : []),
    { href: '/about/', label: 'About' },
    { href: '/privacy/', label: 'Privacy' },
    // "Report a problem" (2026-12-12): files a request in Kyle's Jira CSM (src/pages/report.astro).
    { href: '/report/', label: 'Report a problem' },
  ],
  accessibilityHref: 'https://kylepace.dev/accessibility/',
  // "Send feedback" in the welcome dialog and first in every page's footer (Kyle,
  // 2026-11-23). Clicks send "Opened Feedback Link" (opened_from: welcome or footer).
  feedback: 'mailto:mail@kylepace.net?subject=Recipe%20Aha%20feedback',
};

