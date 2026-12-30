# Recipe Aha on the web and in the app: keeping them in step

Recipe Aha (finDish until 2026-11-29) has two front ends: the website (this repo, `kyle-pace/recipe-aha`, at recipeaha.com) and the iPhone and iPad app
(`kyle-pace/recipe-aha-app`, private, called findish-app until 2026-12-12; checked out next to this repo, often still as `~/Developer/findish-app`).
They should feel like one product. Someone who searches "mapo tofu" on the site and in the app
should get the same recipes in the same order, see the same creators and the same ways to back
them, and find the same features unless there's a reason one side does something differently.

This page is the agreement between the two repos. Both AGENTS.md files point here. Change it in
this repo only; the app repo links to it rather than keeping a copy.

## What they share, and where each piece lives

| Piece | Source of truth | How the other side gets it |
| --- | --- | --- |
| The recipes, videos, creators, support links, cuisines, courses | `public/index.json`, built by `scripts/build-index.mjs` | The app downloads `https://recipeaha.com/index.json` and reads it in `App/Sources/Index/RecipeIndex.swift` |
| Search and ranking (typo fixing, dish-first order, diets, related rules) | `src/lib/search-core.mjs` | Bundled into the app with `src/lib/related.mjs` by `App/update-search.sh` (`App/Resources/findish-search.js`) and run on the device in JavaScriptCore |
| Which sites are in Recipe Aha and how to back each creator | `sources.yaml` and the index's `support` | Through the index; the app has no list of its own |
| Analytics events | The Recipe Aha Amplitude project's tracking plan | Both send to the same project with the same event names |
| Name, wordmark, colors | `design/PLAN.md` here | The app uses the same colors, wordmark and favicon-based icon (`Theme.swift`, `Wordmark.swift`, `design/app-icon.html`) |

Nothing about search, ranking or the recipe data is ever written twice. If the app needs a search
behavior the site doesn't have, it goes in `search-core.mjs` behind an option, not in Swift.

## The rules

1. **Search changes start here.** Change `src/lib/search-core.mjs` and its tests in this repo
   first. After the change is merged, run `App/update-search.sh` in the app repo, commit the new
   bundle, and send a TestFlight build if people would notice the difference. The bundle's first
   line names the recipe-search commit it came from; `App/update-search.sh --check` says whether
   the app is behind.
2. **The index only grows.** Installed copies of the app read the live `index.json`, and old
   versions stay on phones for months. Add new fields at the end of a row or as new keys. Never
   remove, rename, reorder or change the type of an existing field without first shipping an app
   version that copes with both, and say so in both repos' docs. `RecipeIndex.swift` must ignore
   fields it doesn't know.
3. **Every decision about what people see is made for both sides** and written in the
   decision log below, saying what each side does and whether that's the same, adapted, one
   side only, or later. Same isn't the goal; a deliberate choice for each side is.
4. **Every user-facing feature gets a row in the table below**, in the same pull request that adds
   it. Either both sides have it, or the row says which side doesn't and why ("web only: it's
   there for search engines", "app only: needs the device"). "Not yet" is fine, as long as it's
   written down.
5. **Same words for the same thing.** Labels, filter names, course names ("Sides and salads"),
   empty states and the creator support wording match across both, unless the platform has its
   own convention (Apple's "Done", say).
6. **Same analytics names.** A feature on both sides sends the same event name with the same
   property names to the Recipe Aha Amplitude project. App-only events are in the tracking plan's
   "App" category. Add the event to the tracking plan when it ships, on whichever side ships it.
7. **Ask is allowed to differ underneath.** The site's Ask uses Claude through `/api/ask`; the
   app reads the request with Apple's Private Cloud Compute, then Apple's on-device model, then
   rules. What both must
   share: Ask only ever turns words into a search, never writes or names a recipe on its own.
8. **When in doubt, the web goes first.** It ships the same day and is easy to roll back; the app
   catches up in its next TestFlight build. A change that only makes sense in the app can go
   there first, with its row in the table.

## Decided for each side: the decision log

The two sides are one product, but they aren't copies: a choice that is right on a website
(a page for search engines, a link in a footer) can be wrong in an app (a tab, a gesture,
something that needs the device), and the other way round. So every decision about something
people see is made **for both sides at once**, wherever it starts, and written down in the log
below in the same change:

- **What was decided**, in a sentence, and who decided (usually Kyle) and when.
- **Web:** what the website does.
- **App:** what the app does.
- **How they relate:** *same* (same words and behavior), *adapted* (same intent, shaped for the
  platform: say how), *web only* or *app only* (say why the other side doesn't need it), or
  *later* (the other side should follow; say what's left, and add it to the feature table as
  "Not yet").

A decision isn't finished until both lines are filled in. *Later* is a fine answer; leaving the
other side out without saying so is not. Newest first. When an entry stops being true, change
it rather than adding a contradicting one below it.

### 2026-12-29: A line typed over results in the app keeps the search

- **Decision (Kyle, 2026-12-29: follow-ups "did not really work"):** what's typed over results changes the search showing unless it plainly starts over.
- **Web:** no change. Its box holds the words and tags already searched, so people edit them; its Ask, which carries a chat, stays paused.
- **App:** "show me vegetarian ones", "chicken instead" and "something quicker" change the search. A dish or an ingredient on its own ("chicken") and "what can I make with salmon" start a new one. When it isn't clear, the model decides with the last search in hand.
- **How they relate:** *app only*: the app's box empties after each search, so it has to work out what the next line is about.

### 2026-12-29: The app reads sentences with Apple's Private Cloud Compute

- **Decision (Kyle, 2026-12-29, "Cloud first, on-device as backup", and "keep simple queries as non ai search too"):** a sentence typed in the app goes to Apple's larger model on its servers, and to the on-device model when that can't answer. It got 27 of 31 new test searches right; the on-device model got 21 and the old search box 13 (`docs/ask-lab.md` in the app's repo).
- **Web:** nothing in the search changes, and its Ask stays paused. The privacy page and the app page say where sentences are read; they go live with the app version that does it, not before.
- **App:** something short (a dish, an ingredient, a cook) and a change the site's `understand()` reads whole ("vegetarian", "without mushrooms", "can it be thai") use no AI. A sentence or a trickier change goes to Private Cloud Compute (iOS 27, online), then the on-device model, then the rules. The search box says where it's being read, and Settings can keep sentences on the device. "Can it be thai" now changes the search showing; it used to start over. "Asked for Recipes" and "Refined Search" send `read_by` (cloud, device, rules).
- **How they relate:** *app only*: Private Cloud Compute is only for Apple's apps. The site's own reading of plain searches is the same on both.

### 2026-12-23: Overlapping cuisines merged, and the thinnest cuisine pages kept out of Google

- **Decision (Kyle, 2026-12-23, "lets work on 1", from the plan for bringing search traffic back):** one cuisine, one page. New Mexico joins New Mexican; Southwest and South Western join Southwestern; Southern Food and Southern Us join Southern; New Orleans joins Creole; Greek Cuisine (Politiki Kouzina) joins Greek; United States is read like American, so the dish decides; Other is no cuisine.
- **Web:** `scripts/cuisine.mjs` does it on every build, and the nine old addresses forward (`astro.config.mjs`). A cuisine with fewer than 10 recipes (`LISTED_CUISINE` in `src/lib/browse.ts`) keeps its page and its links here, but asks search engines not to list it and isn't in the sitemap. It joins by itself once it has 10.
- **App:** nothing to change: it reads cuisines and `cuisineParents` from `index.json`, so it shows the merged list from the next index it downloads. The Google part doesn't apply to it.
- **How they relate:** *same* for the merges, *web only* for the pages kept out of Google.

### 2026-12-21: New this week has videos too

- **Decision (Kyle):** "It's showing new videos this week as 0 which is not correct". The search left out every video under New this week, on the idea that a video has no date; the index has each video's publish day, and the weekly push already counted the week's videos from it.
- **Web:** `searchVideos()` in `search-core.mjs` keeps, under New this week, the videos published in the same six days up to the latest crawl as the recipes' `fresh` (`videoWeek()`), and New this week alone now brings them, newest first, channels taking turns. The Videos tab counts them. The MCP tool's `new_only` and Ask's do the same, and their notes no longer say videos have no date. A time limit still shows no videos.
- **App:** the same from the next search rebundle (`App/update-search.sh`): the Videos tab under New this week shows the week's videos.
- **How they relate:** *same*.

### 2026-12-16: "Narrow it" names a cuisine only when it's a real share of the results

- **Decision (Kyle, 2026-12-16: "these narrow it filters seem kinda random"):** a cuisine is offered under the count only when at least a sixth of the results are that cuisine, so it says what the results are rather than picking three of many.
- **Web:** `narrowFacets` in `src/lib/page-state.mjs`.
- **App:** has no "Narrow it" line; its quick changes are chosen differently.
- **How they relate:** *web only*.

### 2026-12-17: Settings for a diet and things to always leave out

- **Decision (Kyle in #aha, 2026-12-17):** "simple settings... so someone can choose something and have it persist as long as the cookie session is active. lets do web first". A cog and a popup on the search page came first; Kyle wanted something more like other sites, and picked a Settings page like DuckDuckGo's and Google's with a Yummly-style "Using your preferences" line on results. Then: "a way for setting the settings as 'permanent' when filtering on the page as well".
- **Web:** `/settings/` (`src/pages/settings.astro`), "Settings" in the header and under the home search box. Diet; Always leave out (dairy, eggs, nuts, shellfish, pork, plus up to 12 typed words like "cilantro"); Display opens kp-design's display panel (light or dark and the rest, already there). Kept the moment they change, in a session cookie, `recipe-aha-settings` (`src/lib/prefs.mjs`), so they last across tabs until the browser closes; the server never reads it. Every search uses them on top of its own filters, not as its tags. A line over the results says "Using your settings: vegan, no nuts. Turn off for this search · Edit settings" (`&mine=0` in the address when off). "Any diet" in the Diet menu sets no diet for that search (`&diet=any`). When a search picked a diet or a "no …" the settings don't have, the same line offers "Save to settings", which moves them from the search's tags into the settings.
- **Videos:** "Include videos" under Results on the settings page (Kyle, 2026-12-17: "a toggle to include videos or not"). Off leaves the video row and the Videos tab out of results; a link to `show=videos` still shows videos.
- **The best-guess line** over the results (2026-12-16) became one short line the same day (Kyle: "a bit more minimal"), then was taken out ("just leave the line out for now, I think report a problem covers it"). The settings page and About still say diet filters are a best guess; "Report a problem" and each recipe's "Not vegetarian? Tell us" stay.
- **Events:** "Changed Settings" (`changed_from`: settings, search; `diet`; `leave_out_count`; `include_videos` from the settings page), and "Changed Filter" with `filter_name: settings` (`filter_value`: off, on).
- **App:** later, after Kyle has tried the web.
- **How they relate:** *later*.

### 2026-12-16: A pescatarian diet, and a line that says diet filters are a best guess

- **Decision (asked for in #aha, 2026-12-16):** add pescatarian (no meat, fish and seafood welcome) next to vegetarian and vegan, and say on the search page itself, not only on About, that diet and "no ..." filters can be wrong.
- **Web:** "Pescatarian" in the Diet menu, `?diet=pescatarian`, and "pescatarian" or "pescetarian" typed in the box (search-core `understand`; Ask and the MCP server take it too). Whenever a diet or something left out is in the search, one line under "Narrow it": "Diet and “no …” filters are a best guess from each recipe’s ingredient list. Check the recipe, especially for allergies." with a link to About and "Found a wrong one? Tell us", which opens the contact form on "Report a search result that’s wrong" with the search filled in (Kyle, 2026-12-16). In each recipe's Ingredients, its report link is worded for what was left out ("Not pescatarian? Tell us", "Has dairy? Tell us") and starts the message with the problem; Kyle tried it beside Save on every result and found it too much.
- **App:** later. Rebundle the search (`App/update-search.sh`) for the parsing and the rule, then add Pescatarian to the Diet picker and the same line by the chips.
- **How they relate:** *later*, then *same*: the same diet values in links, and the same words.
- **Also decided (Kyle, 2026-12-16):** "a recipe with optional veg broth can be veg". Diets now go by each recipe's flags alone, which already leave a cook's choice ("chicken or vegetable broth") unflagged; the index's diet lists were hiding those recipes. The app gets this with the rebundle.

### 2026-12-14: The app's home ideas, tips and search words come from recipeaha.com

- **Decision (Kyle, 2026-12-14):** the home chips, the "You can search for" tips and the app's search word lists should change without an app release.
- **Web:** serves `/app-config.json` (`public/app-config.json`), checked by `scripts/app-config.test.mjs`. How to edit it: [app-config.md](app-config.md). The website itself doesn't read it.
- **App:** reads it at launch and in the foreground over a bundled copy of the same file, keeping the last good download (`AppConfig.swift` in the app repo, schema in its `docs/app-config.md`).
- **How they relate:** *app only*: the website changes with every deploy, so it doesn't need a remote copy of its own words.

### 2026-12-14: No moods in the app

- **Decision (Kyle, 2026-12-14):** "something light", "comforting", "healthy", "a dessert with no oven" and the app's mood chips returned nonsense, so moods come out entirely.
- **Web:** never had moods. "Light" or "healthy" is searched as a word, as before.
- **App:** a feeling ("light", "healthy", "comforting") and a kitchen tool after "no" ("no oven") are set aside: left out of the search and named in a line over the results. When nothing else was typed it says "Try a dish, an ingredient or a cook" with the home tips. The home ideas Comfort food, Something spicy and Light and fresh are gone; Breakfast is the breakfast course.
- **How they relate:** *adapted*: the website could do the same in `understand()` (set aside feelings and "no oven" instead of searching them as words); *later*, if Kyle wants it.

### 2026-12-14: The app's home is the question, the box and five ideas

- **Decision (Kyle, 2026-12-13):** the app's home screen was "getting too full of stuff and losing out on the primary cta of searching". A version with only the question, the box and three ideas was "a little too simple"; he kept the screen and moved the tips.
- **Web:** unchanged: the home page has no tips list; its empty box shows recent searches.
- **App:** the question, the box, the home line and five ideas, nothing else. The recipe opened last is gone from the home screen (Kyle, 2026-12-14: "people don't need to see the last thing they opened on that screen"), and the "You can search for" list shows under the box once it has focus and nothing is typed. recipe-aha-app PR 62.
- **How they relate:** *adapted*: both put help in the empty box, the website as recent searches, the app as tips.

### 2026-12-13: Push notifications in the app, sent from this repo

- **Decision (Kyle, 2026-12-13):** the app should ping people, weekly with what their starred cooks posted, and when Kyle has something to say (new cooks, a theme, news). He picked the setup Grocery Deals and Henwood already use: Firebase Cloud Messaging topics, sent from GitHub Actions.
- **App:** four switches under Notifications in Settings (New from your cooks, New cooks, Ideas for the week, News), all off until turned on; it asks once, after the first star. Each switch joins a topic. A notification extension rewrites the weekly push on the phone to name only the starred cooks, so that list never leaves the phone. Tapping opens a cook, Creators, Browse, Watch, New this week or a search.
- **Web:** sends them: `.github/workflows/push.yml` (Mondays after the crawl is live, and "Run workflow" for a written message), `scripts/push/`. The site itself shows no notifications: web push would need a service worker and isn't planned.
- **How they relate:** *one side only*, the app; the website is the sender.

### 2026-12-13: A recipe called exactly what was typed leads the suggestions

- **Decision (Kyle, 2026-12-13):** typing "pizza" put the recipe called "Pizza" under "pizza sauce", "00 pizza flour" and three dish ideas, which "didn't make sense". Of three options he picked "exact name match first".
- **Web:** when one of the four recipe suggestions is named exactly what was typed, it is the first suggestion (and the first the down arrow reaches); the rest keep their order, and "Search for …" stays last.
- **App:** *later*: check how the app orders its suggestions and lead with an exact-name recipe the same way.
- **How they relate:** *same* rule intended on both.

### 2026-12-12: The app's Search home is the box, in the middle of the screen

- **Decision (Kyle, 2026-12-12):** the app's home screen had become "like a second browse page" and "it's not clear right away the primary cta is to search". Of three mockups he picked the box in the middle of the screen, as on the website, "then the box can drop to the bottom later in the flow".
- **Web:** unchanged: the home page is already one centered box with the line "Find a dish from independent cooks worth knowing.", the dish ideas and the links under it.
- **App:** "What are you hungry for?" and the box in the middle of the screen (a solid field with the website's placeholder "A dish, ingredient or cook" and the die), the website's home line, four quick ideas as chips ("Tapped Dish Idea", `dish`, as on the web), then one line for the recipe opened last and one example to ask. Once there's a search, the box is the bar at the bottom over the results. The shelves that were on the home screen (New this week, cuisines, a cook spotlight, ingredients, the seasonal shelf, videos) stay in Browse, Watch and Creators. findish-app branch `claude/centered-search-home`.
- **How they relate:** *same* idea, *adapted* layout: the app keeps its bar at the bottom over results, where the website's box moves to the top.

### 2026-12-13: The app is out, and the website says so

- **Decision (Kyle, 2026-12-13, the day Apple approved 1.0):** turn the app page on and add a download way in.
- **Web:** `/app/` is listed (badge, sitemap, footer "The app", About). Safari's own App Store banner shows on the search, Browse, Watch, Creators, About and the app page, on iPhones and iPads only. On wide screens the home page shows a row under the dish ideas, the app's icon, "Recipe Aha! for iPhone and iPad" and "Get the app", linking to the app page (Kyle: people on a computer won't tap an App Store badge), and an "iPhone app" link under the box on smaller ones. Nothing in the header.
- **App:** nothing to change.
- **How they relate:** web only: the website points phone visitors to the app.

### 2026-12-12: A page for the app on the website

- **Decision (Kyle, 2026-12-12):** an app page on recipeaha.com to go with the App Store launch, unlisted until the app is out, with a download banner to come.
- **Web:** `/app/`, noindex and unlinked while `APP.live` in `src/lib/app-page.mjs` is off; on, it shows Apple's badge and Safari's download banner and joins the sitemap and footer. Its screens are the store screenshots with the store's headlines.
- **App:** nothing to change. The page describes what the app adds (offline search, stars, press and hold, own words); keep those lines true when the app changes.
- **How they relate:** web only: it is the app's page on the web.

### 2026-12-12: Report a problem, into Jira Customer Service Management

- **Decision (Kyle, 2026-12-12):** people should be able to report problems with search results and other things "right from the apps", as tickets, "via a jira ticket", in "the jira csm product".
- **Web:** `/report/`, linked from the footer, from the end of the count line over results and from "Something wrong with this recipe?" under a recipe's ingredients. The form takes the kind of problem, a note, an optional email for a reply, and the search and recipe being looked at (shown, and can be left out). `POST /api/report` files it as a request in the Recipe Aha! service project (AHA) on kylepace.atlassian.net.
- **App:** the same form and the same endpoint, from Settings and a recipe's preview, with the app's version and device added (findish-app).
- **How they relate:** *same*: one endpoint, the same kinds and words, the same events ("Opened Report Form", "Sent Problem Report", "Failed Problem Report").
- **Changed the same day (Kyle, after the first test):** it became one catch-all, "Get in touch", with a menu: feedback, a wrong result, something broken, something missing, take my site or channel out, something else. Web: `/contact/` (`/report/` forwards), opened by "Send feedback" too, and by the crawler page for a removal; each kind is its own Jira request type. App: the same six kinds in Settings' form. Events renamed on both sides to "Opened Contact Form", "Sent Contact Message" and "Failed Contact Message" (`message_kind`). *Same*.

### 2026-12-12: The app's Recipes and Videos are full-width tabs, and "Start over" is a word

- **Decision (Kyle, 2026-12-12):** the app's Recipes/Videos switch, a narrow segmented control in the search toolbar, was "odd and too narrow", and the pencil icon for a new search was unclear. He picked full-width tabs with counts over a full-width segmented control.
- **Web:** unchanged: the results already have "Recipes N" and "Videos N" tabs over the count line (`#kind-tabs`), and "Start over" in the count line.
- **App:** two tabs the width of the screen under the toolbar, "Recipes 31" and "Videos 27", the picked one bold over a tomato rule; at the accessibility text sizes the counts drop off the tabs and stay in the count line. The toolbar's pencil is now a "Start over" text button. Picking a tab sends the website's "Changed Results Tab" (findish-app PR 49).
- **How they relate:** *same*.

### 2026-12-12: No video or Shorts totals at the top of Watch

- **Decision (Kyle, 2026-12-12):** "There's no need to list the number of videos or shorts on the web or in the apps. Not at this level anyway. Only where it makes more sense."
- **Web:** the line under Watch and Shorts no longer says "18,700 cooking videos and 5,800 Shorts". Counts stay where they help someone choose: a search's Videos and Shorts tabs, "See all N" on a shelf, and each cook's counts in "Every cook on Watch". The page descriptions for search engines keep their numbers; nobody sees them on the page.
- **App:** the same rule for Watch in Browse: no totals at the top, counts only on results and lists (findish-app).
- **How they relate:** *same*.

### 2026-12-12: Videos and Shorts is a small switch by Watch's heading

- **Decision (Kyle, 2026-12-12):** the Shorts tab on the Watch page was "a bit odd": a second row of underlined words under the search box that looked like a copy of the Browse, Watch, Creators menu above it. He picked a small two-part switch beside the heading.
- **Web:** `/watch/` and `/watch/shorts/` put Videos and Shorts in a bordered switch next to "Watch" (the current one filled in ink), above the line and the search box. It still links between the two pages and still hides while results are up, where the results' own Videos and Shorts tabs take over.
- **App:** Watch lives inside Browse; Videos and Shorts there should be a segmented control at the top of the view, the platform's own version of the same switch.
- **How they relate:** *adapted*.
### 2026-12-10: Common search links show their first results before the index

- **Decision (Kyle, 2026-12-10, "Build it"):** a link people often arrive on (a dish, a cuisine, a course, a creator, a common ingredient) shows its first page of results in about a second, from a small ready-made file, while the whole index loads.
- **Web:** the build writes the first 24 results for about 2,170 such links, each checked against the full search (`scripts/quick-results.mjs`, `src/lib/quick.mjs`); the page draws them, then hands over to the full search, which draws the same page and adds the rest.
- **App:** nothing to change: the app keeps the index on the device, so it has no first download to wait for on each search.
- **How they relate:** *web only*, because the wait it removes only exists on the web.

### 2026-12-09: Junk and split cuisine labels fold into real cuisines

- **Decision (Kyle, 2026-12-08, "clean those up"):** every cuisine page should be a real cuisine. Labels that aren't one ("N/A", "Baked Goodies", "Vegetarian") give no cuisine, and labels that split a cuisine ("Middle East", "Ligure", "Tamilnadu") join it (#57, then a follow-up for what was left).
- **Web:** `scripts/cuisine.mjs` does it on every build, so weekly crawls keep it. The 24 cuisine pages that went away redirect in `astro.config.mjs`: a label written another way goes to the cuisine it joined (`/cuisine/middle-east` to `/cuisine/middle-eastern/`), and one that isn't a cuisine goes to `/browse/`.
- **App:** nothing to change: it reads cuisines from `index.json`, so it shows the same list from the next build.
- **How they relate:** *same*.

### 2026-12-08: "New this week" is what the cooks published this week

- **Decision (Kyle):** "the new this week section should only be recipes actually published this week not new ones from the crawl". Until now it was what the crawler first found that week, so a newly added creator's back catalogue filled it.
- **Web:** the index's `fresh` is the recipes whose site dates them in the six days up to the latest crawl (the recipe's `datePublished` and the like, a feed's `pubDate`); a site that gives no date is never in it. The count line says "N recipes published this week, up to <day>". Browse's shelf reads "What the cooks published this week." and, in a week with too few for it, "New recipe videos" leads the shelves instead.
- **App:** nothing to change: it reads `fresh` from `index.json` for its Browse shelf, shortcut and filter, so it shows the same recipes from the next build. Its wording ("New this week") still fits.
- **How they relate:** *same*.

### 2026-12-08: The app's usability pass: save from results, a count line, creator pages, a welcome

- **Decision (Kyle):** after a Mobbin pass and mock user tests on the app, "Let's do all the fixes you can". Report: the Claude Doc "Recipe Aha! iPhone app usability pass, December 2026".
- **Web:** already has a count line, "Uses all 2" groups, the typo note, Save on every row, creator pages and the creators-first welcome (PR 48). It has no press-and-hold preview of what goes in a recipe.
- **App:** a count line and "Uses both" / "Uses 1 of 2" groups; "Showing results for …" from the core's own `fixes` (the app's glue now passes them on); a bookmark on every result and every recipe page (a link-only save becomes the full card once "Just the recipe" reads it); press and hold a result to see what goes in it; a Creators search box, YouTube-only cooks and a page per cook; the website's creators-first words on the home screen, a one-time welcome and Creators. Start over and Share moved to the toolbar so the chips show first.
- **How they relate:** *adapted*. Same words and events where both have the feature ("Saved Recipe", "Removed Saved Recipe", "Opened Creator Page"). The preview is *app only* for now: press and hold is a phone gesture; the web could show "what goes in it" under a row later. The app's creator list isn't grouped by region yet (*later*, waiting on Kyle).

### 2026-12-08: Creators first, in the welcome and the words around the site

- **Decision (Kyle):** "really emphasize the creator support side of things… leaning into the independent creator side… putting creators first."
- **Web:** a first-visit welcome is back on the home page (kp-design's LabWelcome, once per browser): "Recipes from the people who make them", who the cooks are, that a recipe is never copied and every result opens on the cook's own site, and that each cook has a page with ways to back them; "Start cooking" and "Meet the creators" (sends "Opened Creators", `opened_from: welcome`). The home line is "Find a dish from independent cooks worth knowing." (was "…recipe sites worth trusting."), and the title, description, manifest and share card say "independent cooks". About's "What it is", the Creators page's lede, each creator page's "How to back them" and Watch's lede lead with the cooks. Creators is first in the footer.
- **App:** later. The app's own onboarding and home line should carry the same message and the same words ("Recipes from the people who make them", "independent cooks", "never copies a recipe"); app builds run on the Mac mini, so it's a follow-up there.
- **Same or different:** later.

### 2026-12-08: Desserts sit lower in dish searches

- **Decision (Kyle):** "Ok … let's fix": a dish search that doesn't ask for something sweet shouldn't lead with desserts ("vegetarian dumplings" led with sweet zongzi and apple dumplings), accepting that a plain "pie" now leads with savoury pies.
- **Web:** `search()` in `search-core.mjs` takes 3 off a dessert when the search has words, none of them sweet (`SWEET`: dessert words, sweets and fruit), and no course is picked.
- **App:** the same, once `App/update-search.sh` rebundles the core.
- **How they relate:** *same*: it is a rule in the shared search, so the MCP server orders the same way too.

### 2026-12-08: The usability pass

- **Decision (Kyle):** "do all the fixes you can" from the December usability pass (Mobbin comparison and mock testing), leaving the creators-first copy and the video tabs to their own changes.
- **Web:** a result row has a closed "Ingredients" toggle listing the recipe's own ingredient names (never amounts or steps; event "Opened Ingredients"); "<Cuisine> sides to go with it" shows once per list, muted; an ingredient search's count leads with how many use them all; an empty search hides Share and names three other sites plus "more places to look"; the home page's dish ideas are drawn before the recipes load; cuisine pages lead with the cuisine's own cooks and dishes and leave roundups out of their picks; creator pages put recipes before videos; Watch search no longer counts a cook's name word that many titles use ("thai"); phone layouts are tighter above the first result.
- **App:** later for the Ingredients toggle (same word and event; the app already has each recipe's ingredients in the index) and the one-sides-line rule. The "Best" and "Famous…" cuisine labels drop out of the index, so the app's Browse loses them by itself. The rest is web layout.
- **How they relate:** *same* for the cuisine labels, *later* for the toggle and sides line, *web only* for the layout changes.

### 2026-12-06: Videos closer to recipes, and Creators in the header

- **Decision (Kyle):** videos should be "more core on the discovery page", and they are recipe videos (not "watch it get made"); the video toggle on search should be easier to use; the creators page should be easier to find. He turned down a line of videos on the home page.
- **Web:** Browse's week of shelves ("This week") puts a shelf of recipe videos after the shelf it goes with: new recipe videos after "New this week", curry videos after the curries, soup and stew videos after the soups, quick recipe videos after the weeknight mains, holiday cooking videos after the holiday shelf, and the creator of the week's own videos after theirs (`src/lib/browse-videos.ts`); "New on Watch" under the shelves is gone. Search results have two tabs over the count, "Recipes 234" and "Videos 35", in place of the "Show" filter; Recipes has a sideways row, "Recipe videos", after the fourth recipe, with "All 35 videos" opening the Videos tab. The header of every page, and the search page after a search, says Browse, Watch and Creators; the home page's links under the box are Browse, Watch and Creators.
- **App:** later. Its Watch view in the Browse tab is being built (decided the same day); search keeps its six videos under the recipes until then. Creators is already a tab.
- **How they relate:** *adapted* for the header (the app has its Creators tab), *later* for the tabs and the row (same words, "Recipes", "Videos", "Recipe videos", and the same event, "Changed Results Tab").

### 2026-12-06: "American" is only for American dishes

- **Decision (Kyle):** American was "a general catch all and not very accurate"; "Just fix it."
- **Web:** a recipe labelled American no longer counts as American by the label alone (`cuisineOf` in `scripts/cuisine.mjs`). It takes its other label, the cuisine its name says, or the one its dish belongs to; else an American sub-cuisine its dish plainly is (Cajun, Tex-Mex, Hawaiian, Southern); else American when the dish plainly is (burgers, meatloaf, brownies); else no cuisine. On the day American went from 6,670 to 1,347 (still the sixth largest, now real American dishes), 4,758 recipes have no cuisine and 565 moved (Italian 99, Southern 70, Mexican 56, French 42, Cajun 35, Greek 35, Tex-Mex 29, Hawaiian 29 and others). `/cuisine/american/` stays.
- **App:** the same, since the app reads the same index. American stays in the home screen's "Start with a cuisine" row, because what's left in it is American food; Southern, Tex-Mex, Cajun and Hawaiian nest under it in Browse.
- **Same or different:** same.

### 2026-12-01: "Asian" and other broad labels aren't cuisines

- **Decision (Kyle):** "Asian is not a cuisine."
- **Web:** the index build no longer files any recipe under Asian, Western, International, Fusion, World, European or Latin (`BROAD` in `scripts/cuisine.mjs`). Such a recipe gets the cuisine its name says ("Banh Bao (Vietnamese Steamed Pork Buns)"), the one its dish plainly belongs to (`BROAD_DISHES`: pad thai, pho, udon, japchae, pancit, laksa, chow mein and a few more), or its site's usual cuisine when that fits the label (Vicky Pham's "Asian" recipes are Vietnamese; RecipeTin Eats's are not Australian); otherwise it has none. On the day: about 470 recipes moved to a real cuisine and about 1,200 now have none (RecipeTin Eats's 450 "Western" among them). Their browse pages (`/cuisine/asian/` and the rest) forward to `/browse/`.
- **App:** the same, since the app reads the same index: the labels leave its cuisine lists and Browse.
- **Same or different:** same.

### 2026-11-30: Sub-cuisines, and a Browse that changes

- **Decision (Kyle):** "ideally we are breaking down cuisine into sub cuisines when we can", and Browse should not show "the same thing on screen each time".
- **Web:** the index publishes `cuisineParents` (`PARENTS` in `scripts/cuisine.mjs`): which cuisines are a kind of another, only for labels sites really use ("South Indian" under "Indian", "Cantonese" under "Chinese", "Tex-Mex" under "American"; 12 pairs that day). The Browse page and `/browse/` list a kind under its cuisine, and a cuisine's page links to its kinds or its parent. The search still treats each label as its own cuisine, so "Indian" does not include "South Indian". Later: decide whether a parent's search includes its kinds (a `search-core.mjs` change). Browse also draws a different dozen cuisines and ingredients each visit.
- **App:** Browse nests each kind under its parent. Each launch it draws a different eight cuisines (half from the most cooked), eight popular ingredients, eight of the week's new recipes ("New this week", at most two from a creator) and a different three shelves; it holds still while the app is open.
- **Same or different:** same idea on both. The app draws once a launch and adds "New this week"; the website draws on every visit and its shelves change weekly.

### 2026-12-06: Cuisine pages link to "how to cook it" on the Cooking Reference

- **Decision (Kyle):** with the globe gone, a cuisine page points people who want to learn the cooking to the reference's page for that cuisine; recipes stay here and the reference only links back.
- **Web:** a line under the About jump on cuisine browse pages, when the reference has the cuisine.
- **App:** later. Its Browse cuisine pages could carry the same link; not built yet.
- **Same or different:** web only for now.

### 2026-12-06: The rest of Explore moves to the Cooking Reference

- **Decision (Kyle):** "move over the entire explore page and everything from aha and just keep aha focused on recipe search and video browsing, then link to Cooking Reference as needed". No redirects.
- **Web:** Every ingredient, the explorer's cuisine, dish and ingredient pages and the browse pages' About sections are gone. Cuisine pages say "How to cook Korean food", ingredient pages "About tofu: where it's cooked and grown, and what goes with it", and a search that is exactly one dish or ingredient "About Bibimbap", all linking to the reference. `/explore/` (Browse) and the app's data under `/explore/app/` stay.
- **App:** nothing changes: it has had no Explore since 2026-11-30, and the files older builds read stay.
- **Same or different:** same. Neither has the explorer's pages now.

### 2026-12-06: The globe moves to the Cooking Reference

- **Decision (Kyle):** the world cuisine globe is more reference than recipe search, so it moves to cookreference.com/globe/, with no redirect from `/explore/globe/` ("so few people use that, it can just move over").
- **Web:** `/explore/globe/` is gone; Browse's "The globe", About, Every ingredient and every "Show on the globe" link go to the Cooking Reference. The explorer's copy, `/explore/app/` and its data, Explore's item pages and the About sections stay here.
- **App:** nothing changes: it left the globe out on 2026-11-30, and the data files older builds read stay at `/explore/app/`.
- **Same or different:** same. Neither has the globe now; both link out to it at most.

### 2026-11-30: The app's Explore tab becomes Browse; the globe stays on the web

- **Decision (Kyle):** "this is meant to be a recipe search app at its core". The app's second tab is Browse: recipes by cuisine, ingredient and course and the week's shelves, listing only what has recipes. The globe, Wander, today's dish and the Wikipedia pages come out of the app and stay on the website. He weighed moving them to the Cooking Reference and set that aside until he knows where that site is going.
- **Web:** the same night Kyle chose Browse for the website too. `/explore/` is headed Browse, and every link to it says Browse; the addresses and event names keep "explore". The globe keeps its page, linked from Browse.
- **App:** done (findish-app, `BrowseTab.swift`). Cuisines with 5 or more recipes, the popular ingredients, the courses and three shelves; a cuisine or ingredient page is its recipes plus "Open this page on recipeaha.com". The Explore code is still in the app, unused.
- **Same or different:** adapted. Both say Browse. The app is the focused one; the website keeps the globe and the Wikipedia pages because a link to them costs a web page nothing.

### 2026-11-29: finDish becomes Recipe Aha! (recipeaha.com)

- **Decision (Kyle):** the product is renamed Recipe Aha!, with a plain two-tone wordmark ("Recipe" in ink, "Aha!" in tomato) and white "Aha!" on tomato as a stand-in icon until a better one is found.
- **Web:** done. recipeaha.com is the site's address, every page says Recipe Aha, and findish.now still answers.
- **App:** done on 2026-11-30: the display name, wordmark and links say Recipe Aha!, the icon is the white "Aha!" on tomato, and it reads its data from recipeaha.com. The bundle ID, targets and the names in App Store Connect are unchanged.
- **Same or different:** the same name and wordmark on both sides once the app catches up; event names don't change.

### 2026-11-29: "Goes well with" on ingredient pages (pairings moved here from the Cooking Reference)

Kyle: pairings should move to finDish. They're counted from finDish's own recipes and are about ingredients, so they now live on each ingredient's page instead of on the Cooking Reference (cookreference.com), which keeps techniques, coffee, fermentation, ratios and blends. The two sites stay separate, with a shared look (Kyle, same day).

- **Web:** each `/with/<id>/` page has "Goes well with <ingredient>" (`#pairs`): up to 8 ingredients that turn up with it in these recipes far more often than chance, strongest first, each marked Strong or Good with how many recipes share them, and each linking to a search for recipes with both (`/?with=a,b`). Worked out at build time by `src/lib/pairings.mjs`; nothing new ships to the browser. The Cooking Reference's ratio and blend pages link here.
- **App:** *later*. The app has no ingredient pages yet; when it gets them (with the About sections), it should read the same list, which means publishing it (a small `pairings.json` beside `index.json`, fields only ever added) rather than working it out on the device.
- **How they relate:** *later* for the app.

### 2026-11-28: Follow-ups in the app's ask box keep the conversation

Kyle: "I asked for shrimp then something healthy then something with fish and it went back to just searching for fish." Each follow-up was being read as a brand new search, because the rule from earlier that day (a dish or an ingredient on its own starts over) also caught "something healthy" (healthy is a mood word, not a filter) and "something with fish".

- **Web:** *later*. The search page has no follow-ups to keep: each Enter is its own search, and Ask (which carried a chat) is paused. When Ask comes back, its instructions already resend the whole search on a follow-up; check it against these three lines in `scripts/ask-questions.json` then.
- **App:** what's typed over results now does one of three things (`Ask.turn`): a filter, "make it…", or a feeling on its own ("something healthy", "spicy") changes the search; "something with…" and "anything with…" add to it (Kyle, same day: "it should add"), and no change drops the dish or ingredients already there unless it says to ("without", "instead", "swap"); "what about…", "how about…", "maybe…" keep how it's being searched (mood, time, diet, cuisine, course, what's left out) and swap what it's for; a dish or an ingredient on its own still starts over. So shrimp, then "something healthy", then "something with fish" is healthy shrimp with fish. In [findish-app#11](https://github.com/kyle-pace/findish-app/pull/11) and [#12](https://github.com/kyle-pace/findish-app/pull/12).
- **How they relate:** *one side only* for now, because only the app holds a conversation.

### 2026-12-06: Creators grouped by region on the website (Kyle)

Kyle: the creators list was "one long list... hard to navigate". By cuisine it had 38 headings,
26 of them holding one creator. He picked regions with jump links.

- **Web:** `/creators/` groups everyone by region (East Asia, Southeast Asia, South Asia, the
  Middle East and Central Asia, Africa, Europe, the Americas, Oceania, then Cooking all over),
  with a line of region links and counts at the top, each row naming its cuisine, and the
  filter box. Clicking a region sends "Opened Creator Region" (`region`).
- **App:** the Creators tab is being redone in its own piece of work (cuisine groups, a search
  box, starred creators first, YouTube-only cooks included).
- **How they relate:** *later*: the app can take the same regions (`regionOf()` in
  `src/lib/regions.mjs`, or the same names) so both sides group alike; until then the app
  groups by cuisine.

### 2026-11-28: Short searches skip Apple's model, a new search starts fresh, and Start over in the app

Kyle, after searching "shrimp" in the app: it added "stir fry" and "30 minutes or less" filters he never typed. Also "a new search on the search page fails" and "there should be a way to reset the search".

- **Web:** unchanged. Plain searches never went to an AI (only sentences that pass `looksLikeAsk()` reach Ask), and the search page already has "Start over" (`#clear-all`). It sends no event yet, so *later* it should send "Cleared Search" with `cleared_from` and `filter_count`, like the app.
- **App:** what's typed goes to Apple's model only when it reads like a sentence by the site's own `looksLikeAsk()`, or when it changes the current search. Otherwise the site's `understand()` reads it, as the web does. The model keeps a time or a dish only when one was typed. Typing a new dish or ingredient over results starts a new search instead of stacking onto the old one; words like "make it", "without" or "quicker" still change it, and the box says "Search again, or change …". A "Start over" chip beside Edit clears the search and every filter, and both it and the toolbar's New search send "Cleared Search". In [findish-app#10](https://github.com/kyle-pace/findish-app/pull/10), merged 2026-11-28.
- **How they relate:** *same* rule for what counts as a sentence (one function, `looksLikeAsk()`), and the same words for the reset ("Start over"). *Adapted*: the app's Start over sits in the chip row because that's where its filters are. *Later* for the web: the "Cleared Search" event.

### 2026-11-27: Recipes on cuisine and ingredient pages, and collection lists, in the app

Kyle, after trying the app: it had none of the website's browse pages, and no way to see a whole collection.

- **Web:** unchanged. `/cuisine/korean/` and `/with/tofu/` lead with recipes and carry Explore's About section; each shelf's "See all" opens the search held to that collection.
- **App:** the app's own Explore page for a cuisine or ingredient leads with "Ready in 30 minutes or less", "More to start with" and "See all N recipes", then "About <name>" and the page as before (Kyle chose this over separate recipe pages). Each shelf has "See all N", opening the collection's whole list. Also: a look-up field on Cuisines in place of a lone button, and Wander starting at a well-connected cuisine. All in [findish-app#8](https://github.com/kyle-pace/findish-app/pull/8), merged and on internal TestFlight (build 2611271654) on 2026-11-27.
- **How they relate:** *same* idea, one page per cuisine and ingredient with recipes first, and the same words ("Ready in 30 minutes or less", "More to start with", "See all"). *Adapted*: on the web the recipe page is the address and About is a section of it; in the app the Explore page is the address and the recipes are a section of it, since Explore is where the app has those pages. A collection is a list page in the app and a held search on the web, because the app's search can't be held to a set of keys yet. *Later* for the app: course pages, and the narrower searches and "Cuisines that cook with" links the web pages have.

### 2026-11-27: Explore's loose ends (Kyle: "all four")

Four small decisions from one clean-up session.

**Today's dish gets a line and holidays.**
- **Web:** still shows no dish of the day. It publishes more for the app in `daily.json`:
  `lines`, a sentence per dish built from the explorer's own links ("A Korean dish made with
  gochujang, rice and egg."), and `dates`, the days a dish is hand-picked for a holiday.
- **App:** shows the sentence under the dish ("Today's dish. …", or "Today's dish, for Burns
  Night. …"), picks the holiday's dish on its day, and leaves today's dish out of "Pick up
  where you left off". All merged 2026-11-27 in [findish-app#7](https://github.com/kyle-pace/findish-app/pull/7) and sent to internal TestFlight; checked in the iPhone simulator only.
- **How they relate:** *app only* on screen (the website has no front page for Explore's
  dishes; its Explore leads with recipes). The wording and the holiday list are the web's.

**A dish finDish has recipes for says so.**
- **Web:** a dish's page under `/explore/dish/` leads with "Find recipes for <dish>" when
  three or more recipe names carry the dish's name (`/explore/links.json`,
  `src/lib/explore-links.mjs`). No button otherwise.
- **App:** every Explore page has had "Find recipes" since 2026-11-26, whether or not the
  search finds anything.
- **How they relate:** *same* words, "Find recipes". *Adapted*: the web shows it only when
  it leads somewhere, because a web page with a dead-end button reads as broken; the app's
  button opens the Search tab, where "nothing found" offers ways on. *Later*: the app could
  read `/explore/links.json` and do the same.

**A search that is exactly one dish or one ingredient points at its Explore page.**
- **Web:** one line above the results, "About Bibimbap, in Explore", like the line a
  one-cuisine search has had since 2026-11-16.
- **App:** nothing yet. The app has no line above results for cuisines either.
- **How they relate:** *web only* for now; *later* for the app, together with the cuisine line.

**The week's shelves and Surprise me reach the app.**
- **Web:** unchanged: shelves lead `/explore/`, and the die is in the home page's box and
  over a search's results.
- **App:** "Recipes for this week" in Explore's Cuisines (the first three shelves, "All" for
  the rest), and a die at the left of the ask box on the home screen. Both merged 2026-11-27 in [findish-app#7](https://github.com/kyle-pace/findish-app/pull/7) and sent to internal TestFlight; checked in the iPhone simulator only.
- **How they relate:** *same* shelf names, blurbs and ids, and the same events ("Viewed
  Collection", "Opened Recipe" with `opened_from: discover`, "Picked Random Recipe").
  *Adapted*: the app shows three shelves in Cuisines with a page for all of them, since
  Cuisines also holds the continents. *Later* for the app: "See all" for one shelf (the web
  holds the search to the shelf's keys; the app's search can't yet), and the die over results.

### 2026-11-26: Search and Explore, one word for one place (Kyle, model A)

Search is for when you know what you want; Explore is for when you don't, and holds
everything else: the week's shelves, cuisines, ingredients, courses, creators and the globe.
"Browse" is never on screen (addresses and event properties keep the word). The map is in
`design/PLAN.md`, "Search and Explore".

- **Web:** the Explore page's section is "Cuisines, ingredients and courses"; `/browse/` is
  "Every cuisine, course and ingredient"; the explorer's page browser is "Cuisines". The home
  page has "Surprise me" as a die inside the search box, and two links under it: Explore and
  The globe.
- **App:** the Explore tab's views are Cuisines, Globe and Wander (Cuisines was Browse). Tabs
  stay Search, Explore, Creators, Saved.
- **How they relate:** *same* words for Explore, Cuisines and the globe. *Adapted* for the way
  in: the website's home page links to Explore and the globe; the app has a tab, with the
  globe one of its views. *Later*: the week's shelves in the app's Explore (the web leads with
  them; the app reads `/discover.json` when it gets them), and "Surprise me" in the app (the
  app has no random pick yet; if it gets one, a die beside the search field, as on the web).
  *Web only*: the full lists at `/browse/`, which are there for search engines.

### Watch (2026-12-03)

- **Web:** a Watch page (`/watch/`) of the creators' full-length cooking videos on shelves (new
  from the cooks here, a few cuisines, a few cooks, chosen fresh each visit), and Shorts
  (`/watch/shorts/`; called Quick tips for its first night) on shelves of their own. Food and cooking only, a best guess
  from titles (`scripts/watch.mjs`). A video plays in YouTube's privacy-enhanced player in a
  dialog, never by itself. Creator pages get "Watch <cook>" and "Shorts from <cook>",
  cuisine pages "Watch <cuisine> cooking", Browse "New on Watch" (video shelves among the week's shelves since 2026-12-06), and a video in search results
  opens the same player. "Shuffle Shorts" opened a random Short with Next Short and Previous
  (arrow keys, swipe), each waiting for a tap to play (the Shorts viewer, 2026-12-08, replaced it). The header of every page but the search says Browse and Watch (and Creators since 2026-12-06); the
  home page's links are Browse and Watch (the globe moved off the home page, and stays on
  Browse).
- **App:** nothing yet.
- **How they relate:** *later* for the app. When it gets Watch, it reads `/watch.json`
  (`version: 1`, fields only added) and uses the same words (Watch, Shorts) and events
  ("Opened Video", "Opened Video On YouTube", "Opened Watch", "Opened Shorts",
  "Started Shorts Shuffle"). Probably a
  third view in the Browse tab rather than a new tab, so recipes stay first.

### Shorts viewer (2026-12-08)

- **Web:** a tapped Short opens full screen, one Short to a screen. Swipe up for the next and
  down for the one before (or the arrow keys, or the up and down buttons). It starts with the
  Shorts in the row that was tapped, then carries on with Shorts from every cook in random
  order. "Shuffle Shorts" opens it on a random one. Each Short names its cook first, with
  "Ways to back them" (their page here), "Their channel" (YouTube) and "Open on YouTube".
  Only the Short in view has YouTube's player, and it waits for a tap to play: Kyle kept the
  no-autoplay rule on 2026-12-08 so every view counts for the cook. Full-length videos keep
  the dialog. It replaced the dialog's "Next Short" and "Previous".
- **App:** nothing yet (it has no Watch).
- **How they relate:** *later* for the app, and *adapted* when it comes: a full-screen,
  vertically paged view of Shorts in the app's Watch, the same credit line and words, the same
  rule (no autoplay), and the same events ("Opened Video" with `opened_from: viewer`,
  "Opened Creator Channel", "Closed Shorts Viewer").

### Pull down to close a video (2026-12-12)

- **Kyle:** "When you open a video you should be able to swipe down to close it", and "a video
  should not have more videos underneath… or the hierarchy is gonna get weird".
- **Web:** on a touch screen the video player follows a downward drag and closes past 90px or
  on a quick flick. The Shorts viewer closes on a swipe down from its first Short (swiping down
  on a later one still goes back), and the tapped Short is now always first, with the ones
  before it in its row after the rest. A drag over YouTube's own frame isn't seen by the page,
  except as Safari's stretch past the top of the Shorts list. The player never had more videos
  under it, so nothing to take out.
- **App:** the same, *adapted*: a video's page and the Shorts viewer close when pulled down past
  the top and let go (the scroll view's own stretch, so it works over the player too), with a
  light tap at the point it will close. "More from <cook>" and "Their Shorts" came out from
  under an opened video; the cook's name still opens their page.
- **How they relate:** *same* gesture and rule (first Short only) on both. The web is touch only.

## Checklist for a change to either side

- Does it touch search or ranking? Then it lives in `search-core.mjs`; rebundle the app.
- Does it change `index.json`? Additive only, or plan the app release first.
- Is it something people see? Write the decision in the log above, with what the web does and what the app does, and update the table below.
- New event? Same name on both sides, in the tracking plan.
- New words on screen? Use the same ones on the other side.
- Update this page, both AGENTS.md files if a rule changed, and the Recipe Aha pages in Confluence.

## Feature table

Last checked: 2026-11-21 (web at recipe-search `7774072`, app 0.6.0 after the parity pass). Rows touched since carry their own dates.

| Feature | Web | App | Notes |
| --- | --- | --- | --- |
| Search by dish words and ingredients | Yes | Yes | Same `search-core.mjs` |
| Push notifications (new from your cooks, new cooks, ideas, news) | Sends them (2026-12-13) | Yes, next build (2026-12-13) | See the decision log, 2026-12-13 |
| A recipe's ingredient names on its result row ("Ingredients" toggle) | Yes (2026-12-08) | Not yet | See the decision log, 2026-12-08 |
| Typo fixing, plurals, dish-first ranking | Yes | Yes | Comes with the bundle |
| Filters: cuisine, time, sites | Yes | Yes | |
| Filter: course | Yes | Yes | App added in 0.6.0 |
| Vegetarian | Yes | Yes | |
| Pescatarian | Yes (2026-12-16) | Not yet | See the decision log, 2026-12-16 |
| "Diet filters are a best guess" line beside the results | No (2026-12-16 to 17, taken out) | Not yet | Kyle: "Report a problem" covers it |
| Vegan, "no dairy" and other groups | Yes | Yes | App: Diet and Leave out in the Edit sheet |
| Settings: a diet and things to always leave out | Yes (2026-12-17, `/settings/`, session cookie) | Not yet | See the decision log, 2026-12-17 |
| Leave out an ingredient | Yes | Yes | |
| Videos from creators' channels | Yes | Yes | Web (2026-12-06): Recipes and Videos tabs, and a row of recipe videos after the fourth recipe. App: six under the recipes with "Show all N videos", played in an in-app browser; tabs and the row later |
| Ways to back each creator | Yes (creator pages) | Yes (Creators tab) | Same `support` data |
| A page per creator | Yes | Yes (2026-12-08) | App: search, YouTube-only cooks, ways to back them, their recipes and videos; not grouped by region yet |
| Starred creators ranked first | No | Yes | App only for now: stars live on the device |
| Ask in your own words | Experiment (`?chat=1`) | Yes | Different engines on purpose (rule 6). Without Apple Intelligence the app reads the sentence with the site's own `understand()`. Only sentences (by `looksLikeAsk()`) and changes the rules can't read whole go to a model: Apple's Private Cloud Compute, then on-device (2026-12-29) |
| Start over (clear the search and every filter) | Yes (`#clear-all`); no event yet | Yes (findish-app#10): the toolbar button (the chip beside Edit moved there 2026-12-08) and nothing found; both send "Cleared Search" | See the decision log, 2026-11-28. Web should send the event later |
| Moods ("comforting", "light") | No | No (removed 2026-12-14) | The app sets these words aside and says so |
| Remote app config (`/app-config.json`: home ideas, tips, search words) | Serves it | Reads it | App only (2026-12-14) |
| Sides to go with a main | Yes | Yes | App shows it once per cuisine on the page |
| Related dishes | Yes | Yes | App bundles `related.mjs` with the search |
| New this week | Yes (footer) | Yes | App: a quick idea on the home screen (when the week has some), a Browse rail and a filter. Recipes and videos published that week (videos since 2026-12-21) |
| Pages for each cuisine, course and ingredient (`/browse/` lists them) | Yes | Browse tab (2026-11-30): cuisines with 5 or more recipes and the popular ingredients have a page of recipes; a course opens Search | See the decision log, 2026-11-30 |
| Surprise me (a random recipe) | Yes: a die in the home page's box, and in the count line | Yes (findish-app#7, 2026-11-27): a die in the box on the home screen (in the middle of the screen since 2026-12-12) | See the decision log, 2026-11-27. The app has no die over results yet |
| The week's shelves (collections) | Yes, on `/explore/#shelves` since 2026-11-26 (`/discover/` forwards there) | Yes (findish-app#7, 2026-11-27): "Recipes for this week" in Explore's Cuisines, three shelves and "All" | Built from `/discover.json`, which the app reads as is. The app has no "See all" for one shelf yet; "See all" is the search held to a shelf (`collection=`, keys in `/discover/keys.json`); same shelf ids and event names |
| Explore: a page for every cuisine, dish and ingredient, Every ingredient | No since 2026-12-06: they moved to the Cooking Reference (cookreference.com), with the globe; browse pages and one-dish searches link there | No, on purpose since 2026-11-30: the app has Browse instead, and a Browse page links to the website | See the decision log, 2026-11-30 |
| Today's dish on Explore | No (the site still publishes the list, `/explore/app/data/web/daily.json`, for app builds from before 2026-11-30) | No since 2026-11-30 (it went with Explore) | See the decision log, 2026-11-30 |
| About sections on cuisine and ingredient pages | Yes (2026-11-26) | Not yet | The app has no browse pages |
| "Goes well with" on ingredient pages | Yes (2026-11-29; moved from the Cooking Reference) | Not yet | See the decision log, 2026-11-29 |
| "Find recipes" on a dish's Explore page | Yes, only for a dish with three or more recipes here (2026-11-27) | Yes, on every page | See the decision log, 2026-11-27 |
| A line to Explore above a one-dish or one-ingredient search | Yes (2026-11-27) | Not yet | With the cuisine line, when the app gets one |
| World cuisine notes on cuisine searches | Yes (link) | Not yet | |
| Recently opened, saved recipes | Yes (this browser) | Yes (Saved, offline) | Since 2026-12-08 the app saves from every result and every page, as the web does |
| A count line and "uses both" groups | Yes | Yes (2026-12-08) | |
| Preview what goes in a recipe before opening it | No | Yes (2026-12-08): press and hold a result | App only for now |
| Clean recipe card, scaling, cook mode | No | Yes | App only: reads the creator's page inside the app |
| Works offline | No | Yes | App keeps the last index |
| A page about the app (`/app/`) | Yes (2026-12-12, unlisted until launch) | No | Web only: it's the app's page on the web |
| Assistants (MCP) | Yes | No | Web only: it's a server |
| Recipes for a shopping list (`/api/with`) | Yes | No | Web only: used by the Grocery Deals app |
| Get in touch: feedback, problems, removal (into Jira CSM) | Yes (`/contact/`: Send feedback, results, a recipe's ingredients, the crawler page) | Yes (Settings, a recipe's preview) | Same endpoint, `/api/report`, the same kinds and events. Added 2026-12-12 |
| Send feedback (email to Kyle) | Yes (footer) | Yes (Settings) | Same words, "Send feedback", and the same event, "Opened Feedback Link" (`opened_from`: welcome, footer, settings). Added 2026-11-23 |
| Shorts viewer: full screen, swipe for the next, the cook credited on each | Yes (2026-12-08) | No | See the decision log, 2026-12-08 |
| Watch: cooking videos and Shorts, playing in the page | Yes (`/watch/`, `/watch/shorts/`, shelves on creator and cuisine pages, and among Browse's week of shelves since 2026-12-06; search, topics and "See all" since 2026-12-04) | No | Added 2026-12-03 |
| About (what finDish is) | Yes (the About page, linked from the footer; the short "About this site" dialog was removed 2026-11-26) | Yes (Settings has an About section) | Web only: the page. |

**Search terms (2026-11-26, web only so far):** the web's "Searched Recipes" now carries `term_kind`, `term`, `ingredient_ids`, `creator_ids`, `cuisine`, `course` and `diet`, all values from finDish's own lists (`src/lib/known-term.mjs`), never typed text. The app should send the same properties with the same rule before the two are compared in one chart.

### Watch search and topics (2026-12-04)

- **Web:** a search box on Watch that looks through every video and Short on the device,
  topics (kinds of dish found in titles, `src/lib/watch-topics.mjs`), one video large at the
  top, more shelves, "See all" on every shelf, and every cook with their counts.
- **App:** nothing yet.
- **How they relate:** *later* for the app. When it gets Watch, it can read
  `/watch-all.json` (fixed address, `version: 1`) and the same topic list, and use the same
  words and events ("Searched Videos", "Opened Video List").
- **Later the same day:** a weekly theme (three topics under one heading), more drawn
  shelves with "More shelves" and "Different shelves", a video shown once per page, and each
  video's cuisine from its title (or its channel for a specialist cook) instead of where the
  cook lives. The index's channel `cuisine` follows the same rule, so the app's cuisine
  filter for videos changes with its next index, with no app change.
