# Recipe Aha (was Findish): design plan (November 8, 2026, third pass)

**First pass** read as generated: a hero headline over a pill search bar, pills for every control, a grid of identical rounded cards, an eyebrow label, colored squares and middle-dot meta lines.

**Second pass** made the query a sentence ("I have ___ / I want to make ___") set very large. It was distinctive, but two fields and a sentence asked people to learn a new way to search, and the About section sat under the app.

**Third pass:** Kyle's call. A search engine is the right model for a search engine: one box, centered, with the explanation on its own page. What keeps it from looking generated is in the details below, not in a novel layout.

**Fourth pass, "Hushed" (November 9, Kyle's pick of three):** the third pass, with the volume down. It read as cluttered, worst in dark mode: the bright mint did six jobs (button, actions, idea links, active filter, highlights, focus), every result title had its matching word boxed in green, two columns of big bold near-white titles glowed, the filters wrapped to three lines on a phone, and the home page was a wall of about 25 green links. The fixes:

- **Color does one job.** Nori is only for tags, focus and the underline under a filter that's set. The search button and every action are ink.
- **No highlights in result names.** Every result matches, so marking the words again is noise. The suggestions still highlight as you type.
- **Quieter titles:** body size, semi-bold (600).
- **Filters on one short line,** small, each with a ▾. (On phones the line scrolled sideways until November 17; it is one word, "Filters", now. See "The polish round".)
- **Softer dark mode:** a lifted charcoal (#151918) and an off-white (#DFE5E2) instead of near-black and near-white.
- **Home:** the ideas are smaller, in ink, and the creator line names two creators and links to the full list on About.

The other two directions considered: a cookbook-index list (one column, time on a dotted leader) and a contact sheet of square photos. Their stylesheets are on the `design-options` branch.

## The wordmark (November 22, 2026)

The name is written **finDish**: lowercase f, capital D, so the eye lands on "Dish" and "fin" reads as the front of "find". Kyle settled it on November 22 so people read it as find + dish, in search results too. The wordmark is "finDish" in Atkinson Hyperlegible Next Bold with the capital D in tomato and a basil leaf served in the D's counter: the D is the dish. It's drawn as outlines from the font (`design/wordmark.py` writes `src/components/Wordmark.astro`), so it looks the same whatever font the display settings pick, and the only text in it is a hidden "finDish" (the old mark's hidden name plus its visible "fin" and "ish" read as "Findishfinish" to crawlers). The D with its leaf on the dark background is the icon everywhere: the favicon (`public/favicon-v4.svg`, plus `favicon.ico`, `favicon-96.png` and `apple-touch-icon.png`), the installed web app icons and the iPhone and iPad app icon. Dark-mode tomato went from salmon (#ff9f86) to a truer tomato (#f2593c) the same day, because the salmon looked washed out next to the green leaf. Directions tried and dropped that day: a D built from a fork and plate (too subtle to read as a D), a D-shaped bowl, a magnifying glass, a fried egg or steam in the D. Search results spell the name out: the home title is "finDish: find a dish from independent cooks", the line under the name starts "Find a dish from…", and the WebSite data lists "Findish" and "Find Dish" as other names. The crawler keeps the name FindishBot, since sites may name it in robots.txt.

## The wordmark before (November 16, 2026)

Findish is "fin", a plate-shaped d in tomato red, "ish", in Atkinson bold. The d (a plate seen from above, with its stem) is where find and dish meet. Kyle picked the plate d on November 16 from mocks that combined two earlier ideas, bars over and under the name and the plate d; it replaced the curve under "dish", and he had the bars taken off the same day because they boxed the name in. That night the d got heavier strokes (11 units, matching the bold letters) and lost the extra room on its right so the gaps either side of it are even. Lines over "fin" and under "ish" alone read as a diagonal, so Kyle settled on lines that cross the d: one over "find", one under "dish", highlighting both words with the d shared between them. It's text and one small inline SVG for the d (`src/components/Wordmark.astro`), so it scales and follows light and dark; screen readers hear "Findish" from hidden text and skip the drawing. It's the big name on the home page, the small link home in results, and a link home at the top of every other page (`src/components/SiteHead.astro`, since there's no top bar). The plate d on its own is the favicon (`public/favicon-v3.svg`, tomato since November 16, renamed so search engines refetch it; every page passes it to `LabLayout`), and the home share card (`design/og.html`) uses the full mark.

## The subject

People look for a recipe three ways: by dish ("mapo tofu"), by what they have ("ginger, tofu") and by who they trust ("something from Maangchi"). One box takes all three. Words are words; an ingredient or a creator picked from the suggestions becomes a tag in the box, marked like a highlighter on a shopping list.

## Two modes

- **Home** (nothing searched): the name, one line on what's in it, the box, "Pick one at random", and three short lines of ideas (dishes, ingredients, creators). All centered in the window, like a search engine's front page. No filters.
- **Results** (after a search): the name shrinks to a link home in the upper left, the box sits under it, then the filters as words (Show, Course, Cuisine, Creator, Time), then results. Left-aligned. A main dish carries one tomato link, "Thai sides to go with it", that swaps the search for sides from the same cuisine (Course: sides, Cuisine: Thai) and says which dish they're for.
- **New this week** (November 16): a fourth line under the home page ideas names up to three recipes the latest crawl's week found (not a creator's first crawl) and offers "See all", which shows them as a removable "new this week" tag.

```
Home                                       Results

          Findish                    Findish
   2,226 recipes from …, and 3,761 videos  [ from The Woks of Life × | tofu × | and…   (⌕) ]
 [ A dish, ingredient or creator     (⌕) ] Cuisine: any  Creator: The Woks of Life  Time: any  Pick one at random  Start over
          Pick one at random               102 recipes and 4 videos on YouTube.
   Try mapo tofu, pad thai or dumplings.   [photo] How to Make Frozen Tofu
                                                   8 hours 25 minutes, Chinese, from The Woks of Life
```

## The box

- Square-shouldered (0.5rem corners), a 1px rule at 3:1 contrast, the search button inside on the right as an ink square with a magnifier. Not a pill.
- Tags: ingredients are filled with scallion green; creators are outlined in it and read "from Maangchi", so the two kinds look different without color alone.
- Suggestions group by what they do: things to add (creators, ingredients, each labeled "Creator" or "Ingredient") above a rule, recipes to open below, then "Search for …".

## About

Its own page (`/about/`), built at build time from the index: why it exists, every creator with counts and ways to support them, how it works, and a note for site owners (the crawler's user agent links here). Top bar: Search and About.

## Color

"Tomato and basil" (Kyle's pick, November 16, from three warmer directions; it replaced "Nori", the deep seaweed green from November 8, which read too quiet). A warm cream page, brown-black ink, tomato red as the one bold color, and a soft basil green behind ingredient tags. Tokens in `src/styles/theme.css`; every text pair checked for AA in light and dark.

| Name | Light | Dark | Use |
| --- | --- | --- | --- |
| Cream (page) | #FBF5EC | #1D1714 | Background |
| Raised | #FFFDF9 | #251E1A | The box, menus |
| Ink | #2A1712 | #F1E6DF | Text, actions |
| Muted | #6E5249 | #B8A49B | Secondary text |
| Field rule | #9A7E72 | #7D6A61 | The box's border, underlines under actions |
| Tomato | #B8341C (button #C23B22, white glass) | #FF9F86 (button, dark glass) | The plate d, the search button, focus, links, a filter that's set, the ring around creator tags (#F3C9BC / #5A2C22) |
| Basil | fill #E2EFD9 | fill #25331F | Behind ingredient tags |
| Chili | #9F1D1D | #FF8F80 | Removing |
| Line | #EFE2D6 | #332924 | Dividers |

No source tints: the photos carry the color.

## Type

Atkinson Hyperlegible Next only. The name is the one large thing on the home page; in results it drops to the size of a heading. Numbers in tabular figures, not monospace.

## Still true from before

Results are rows (photo left), one column on phones, two on wide screens. Meta lines are plain sentences ("25 minutes, Chinese, from The Woks of Life"), never middle dots. No pills, eyebrows or badges.


## Where the home page sits (November 16, 2026)

The name and box sit a little above the middle of the window, like a search engine's front page, and the ideas follow under them. The space above is `clamp(2rem, 30svh - 7rem, 18rem)`, so it grows with the window's height: the box's middle lands at 41 to 48 percent of the height from a small phone to a 1920 by 1080 monitor (measured November 16). It used to be centered with flexbox, which pushed the name off the top once the ideas made the column taller than the window.

## A Mobbin pass (November 16, 2026)

Kyle found the home page cramped and the menus fussy. From filter menus on Navan, TravelPerk, Hotjar and Klarna, search home pages on Perplexity and Surfshark, and result lists on Klarna and Airbnb:

- **Home:** clear space between the name and its line, the box, and the ideas (more on tall screens, via `clamp()` with `vh`); lines break evenly (`text-wrap: balance`) so no word sits alone; New this week is set a little apart, since it's news rather than a way in.
- **Filter menus:** as wide as the longest option, one line per option (radio, label, count in a grid), counts right-aligned and never wrapping, a soft basil highlight on hover. Show's counts are plain numbers like the other menus. 40px rows on desktop, 44px on phones.
- **Results:** the "Support them" links are muted ink with a quiet underline instead of tomato, so the recipe's name leads.

## Cuisines and the note card (November 16, 2026)

Kyle wanted people to be able to search for a cuisine, or an ingredient, as the thing itself, without the page getting busy. The rule: one extra thing at a time, and only when the search is clearly about it.

- A cuisine is a suggestion like a creator or an ingredient, and becomes a tag with a basil outline (between an ingredient's fill and a creator's tomato ring).
- When the search is exactly one cuisine, one quiet line under the count: "Explore Thai cuisine on World cuisine". Nothing else. (Since November 27 the same line serves a search that is exactly one dish or one ingredient Explore has a page for: "About Bibimbap, in Explore". One line, one link, never both.) (It was a strip with a Wikipedia sentence for cuisines and ingredients until November 16; the sentences were dictionary definitions, so Kyle cut it to the link.)
- It's a show/hide ("About Thai cuisine"), so anyone who'd rather not see notes can close it to one quiet line; it stays closed on later searches in that browser.

## Creator pages (November 16, 2026)

Findish is heading toward a hundred creators, and backing them is half its point, so each one gets a page (`/creators/<id>/`) and there's a list of all of them (`/creators/`). Built at build time from the index (`src/lib/creators.ts`); no script on a creator page beyond the shared click tracking.

**Who it's for:** someone who just cooked a good recipe and wonders who made it and how to give something back. The page answers in that order: who they are, how to back them, a few of their recipes.

**The one bold thing: the bookshelf.** Their cookbooks stand on a tomato rule like books on a shelf, covers at the same height and different widths, titles under them. A book Open Library has no cover for is drawn as a plain cloth cover (raised color, a tomato band, the title set in it), so a missing cover still looks like a book. Covers are fetched once by `npm run covers` and served from `public/covers/`, never hotlinked.

**Ways to back them, most helpful first,** each group only when it has something: Join (pays them directly), Buy (books, shops), Follow (free). The group comes from the link's address (`scripts/support.mjs`), so nobody tags 100 creators by hand.

```
Findish

The Woks of Life
1,372 recipes and 217 videos, mostly Chinese.
[Search their recipes]   thewoksoflife.com

How to back them
Buy      ┃▌The Woks  ▌┃                       Their books go through Bookshop.org…
━━━━━━━━━┻━━━━━━━━━━━━┻━━━━━━━━━━ (tomato shelf)
Follow   YouTube

A few of their recipes
[photo] Mapo Tofu                     [photo] Scallion Pancakes
        40 minutes, Chinese                   …
Search all 1,372 of their recipes
```

**The list** (`/creators/`): a filter box, a line of regions with counts between two tomato rules (the page's way around), then creators grouped by region in a fixed order around the world (East Asia, Southeast Asia, South Asia, the Middle East and Central Asia, Africa, Europe, the Americas, Oceania) and "Cooking all over" last; inside a region, by cuisine, and each row says its cuisine (or "Mostly Indian and Thai" for someone who cooks all over). Regions since 2026-12-06: by cuisine it was 38 headings, 26 holding one creator. Each is a ruled line, not a card: their name, what Findish has from them, and a short hint like "Patreon and 2 cookbooks". Columns on wide screens.

Checked against the defaults: no cards, pills, eyebrows or dots; group names are real headings; the only color is the tomato shelf and links.

## Browse pages (November 17, 2026)

Pages for someone who arrives from a web search for "Korean recipes" or "recipes with tofu", not from the search box: one per cuisine (`/cuisine/korean/`), per course (`/course/soup/`) and per common ingredient (`/with/tofu/`), and `/browse/` listing them all.

**Who it's for:** someone who wants a few good places to start and doesn't know Findish yet. The page answers in that order: what this is and how many, a few recipes, then the way into the full search.

**Nothing new to look at.** They wear the creator pages' clothes: the same big heading and one muted sentence of counts, the ink "Search all 24 Korean recipes" button, the search's rows (photo, name, a plain sentence: "40 minutes, from The Woks of Life"), then ruled lists of a name and a count. The photos carry the color; the only tomato is links. No intro paragraph of filler about the cuisine: the count and the recipes are the content.

```
findish

Korean recipes
24 Korean recipes from 3 independent cooks. Each one opens on the cook's own site…
[Search all 24 Korean recipes]

A few to start with
[photo] Bibimbap                          [photo] Japchae
        1 hour 10 minutes, from RecipeTin Eats    40 minutes, from The Woks of Life
Search all 24 Korean recipes

By course            Who they're from
Mains  19 recipes    The Woks of Life  19 recipes
```

Checked against the defaults: no cards, pills, eyebrows or dots; headings are real headings; lists are ruled lines.


## The UI pass (November 17, 2026)

From a user test, an engineering audit and a second Mobbin pass. Nothing about the look changed direction; these are the rules that were added.

- **Phone filter menus are sheets:** the page behind dims, each sheet has a "Done" text button at the bottom right (bold ink, tomato underline, like a filter that's set), and a sheet with one choice closes when you pick. (Since the polish round a phone opens all the filters in one sheet; the single menus are what a wider screen shows.)
- **What's chosen with the keyboard gets a tomato bar** down its left edge, on top of the basil fill: the selected suggestion and the focused option in a filter menu. The fill alone was too faint to see (1.2:1).
- **Large text:** the search button sits beside the field as its own item, and takes a full-width row under it when the box gets very narrow; a result's photo goes above its words when the row is too narrow for both.
- **Nothing moves while loading:** a link to a search opens already laid out as results, with its tags and words in the box; the home page's lines hold their place.
- **Opened recipes** are muted ink, like the line under them.
- **Nothing found** lists what would find something (each with its count), then the home page's three idea lines, left-aligned.
- **Ask:** the choice comes first. A question's suggestions are just two rows, "Ask: …" ("Sent to Claude to turn into a search. Not kept.") and "Search for these words" ("Searched here, on your device."). The answer is one block with a tomato rule on the left: the question (tap to put it back in the box; one line on a phone), the answer in full ink, and one small muted line with who answered and "Search my words instead". Centred, without the rule, on the home page.

## The features round (November 17, 2026)

From the Mobbin pass's gap list. Each one is drawn with what the page already has: sentence lines of underlined words, the filter row, the suggestions panel. No chips, no cards, no icons beyond the × that tags already use.

- **Under the empty box:** click into the box with nothing in it and the panel that holds suggestions lists what's kept on this device: "Recent searches" (the last 8, each one line like "tofu, ginger, from The Woks of Life", with a × and "Clear recent searches"), "Recently opened" (up to 5 recipes) and "Your 3 saved recipes". They are real links and buttons under small bold headings, not options in a list, so removing one works with a finger, a keyboard or a screen reader. Typing swaps them for suggestions.
- **Save:** a quiet underlined word at the end of the line under a recipe ("…from The Woks of Life. Save"). Once saved it reads "Saved" in ink with a tomato underline, like a filter that's set. The saved view is a removable "saved" tag, reached from the footer, the panel and one line on the home page ("Or go back to your 3 saved recipes.").
- **The creator's name** in that line is a link to their page.
- **Diet and Order** are two more words in the filter row ("Diet: any", "Order: best match"). The three actions (Pick one at random, Share this search, Start over) left the row for the count line in the polish round, below.
- **"Narrow it"** is one muted sentence under the count: "Narrow it: Chinese (9), Japanese (2), 30 minutes or less (6), vegetarian (2)." Only choices that would narrow this list, and none for a short list.
- **"Related"** is one sentence after the results of a dish search: "Related: twice cooked pork, kung pao chicken." It shows only when there are two or more worth offering, which is less often than not.
- **Ingredient results** (two or more ingredient tags, no dish words) sit under headings: "Uses all 3", "Uses 2 of 3", "Uses 1 of 3" ("Uses both" for two), each with its count, a rule over every heading but the first.
- **Completions:** up to three common dishes that finish what's typed ("map" offers "mapo tofu"), between the tags to add and the recipes, the typed part marked like the words in recipe names.
- **Creator pages** lead with a search box for just that creator (a square-shouldered field and an ink "Search" button, in place of the "Search their recipes" button) and, when the latest crawl found any, "New from them this week" above "How to back them".

```
Results                                             Under the empty box
[ mapo tofu                                  (⌕) ]  [ A dish, ingredient, cuisine or creator (⌕) ]
Show ▾ Course ▾ Cuisine ▾ Creator ▾ Time ▾          Recent searches
Diet: any ▾ Order: best match ▾   Pick…  Share…     pad thai, ginger                          ×
11 recipes and 17 videos on YouTube.                mapo tofu, Chinese cuisine                ×
Narrow it: Chinese (9), 30 minutes or less (6).     Clear recent searches
[photo] Mapo Tofu                                   Recently opened
        35 minutes, Chinese, from The Woks of Life. Save     Mapo Tofu            The Woks of Life
…                                                   Your 2 saved recipes
Related: twice cooked pork, kung pao chicken.
```

Checked against the defaults: the new things are sentences, words in the filter row and headed lists; the only new colour is the tomato underline under "Saved".

## The polish round (November 17, 2026)

The filter row had grown to ten words (seven filters and three actions): about 1,100px in one line on a 390px phone, so the actions were a long swipe away and a filter that was set was easy to miss. From the filter sheets on Airbnb, NYT Cooking and Epicurious (one control, one sheet, a button that says how many it will show), drawn with what the page already has.

- **One word on a narrow screen: "Filters ▾".** It reads "Filters, 2 set" when any are, in ink with the tomato underline of a filter that's set, so the state is in the words and not in a colour. "Narrow" is the row's own width (a container query at 40rem), so a desktop at 200% text gets it too.
- **What's set is a sentence under it:** "mains ×, 30 minutes or less ×, quickest first ×." Underlined words like every other action, each with a chili × that takes it off. Not chips: no fill, no outline, commas between them. It lists only what the box doesn't already show: a cuisine, a creator and a diet are tags in the box with their own ×, and the first build said each of them twice (once in the box, once in the sentence). So "Filters, 2 set" counts the words in the sentence, and a search with only a cuisine reads plain "Filters". The wide row is unchanged: its words ("Cuisine: Chinese ▾") are the controls themselves.
- **One sheet holds every filter,** stacked under bold names with a rule between groups: Show, Course, Cuisine, Creators, Ready in, Diet, Order. The page behind dims. Cuisines the search has none of are left out, and a list longer than twelve shows its first six with "Show all 14 creators". At the bottom, staying put while the filters scroll: "Clear filters" (an underlined word; muted when there is nothing to clear) and the page's second filled button, an ink square-shouldered "Show 24 recipes" that counts as you pick and closes the sheet. ("Nothing matches" when it would show none.)
- **The actions sit with the count:** "24 recipes." on the left and "Pick one at random", "Share this search", "Start over" at the far end of the same line. When there isn't room (a phone) they go under the count together. Nothing on the results page scrolls sideways any more.
- **Wide screens keep the row** of seven words, which now fits one line at 1280 and wraps to two below that.
- **Very large text** (the sheet narrower than 20rem): an option's count goes under its name, and only the "Show" button stays at the bottom; "Clear filters" ends the list.

```
Phone                                   Its sheet
[ Chinese cuisine × vegetarian ×  (⌕) ] Filters
[ tofu                                ]
Filters, 2 set ▾                        Show
mains ×, 30 minutes or less ×.          (•) Recipes and videos        416
24 recipes.                             ( ) Recipes                   334
                                        ────────────────────────────────
Pick one at random  Share this search   Course
Start over                              (•) Any course                334
[photo] Spicy Cold Tofu                 …
        5 minutes, Chinese, from …      ────────────────────────────────
                                        Clear filters   [ Show 24 recipes ]

Desktop
Show: recipes and videos ▾  Course: any ▾  Cuisine: Thai ▾  Creator: any ▾  Time: 30 minutes or less ▾  Diet: any ▾  Order: quickest first ▾
16 recipes.                                              Pick one at random   Share this search   Start over
```

Checked against the defaults: no pills or chips (the set filters are a sentence), no card, no eyebrow; the one new filled thing is the sheet's button, in ink like the search button's shape, and the only colour is the tomato underline and the chili ×.

## A recipe with no photo (2026-11-18)

About 230 recipes have no photo (most are Alton Brown's, whose site shows a stand-in). Their slot used to be a grey box saying "No photo", which Kyle called out as needing something better. Now it holds an empty plate seen from above: a rim and the line of the well, drawn in CSS in the muted ink at low strength. It is the plate from the wordmark's d, so it comes from the subject and not from a stock placeholder; it keeps the rows aligned; and it says "nothing to show here" without a word. A photo that fails to load gets the same plate. It is decoration, hidden from screen readers like the photos' empty alt text, so a screen reader no longer hears "No photo" on each of those rows.


## Discover (November 22, 2026)

Shelves of recipes picked by rules from the index: "From the pantry in 30 minutes", "Easy curries", what's in season, a holiday when one is near, and one creator a week. Built at build time (`src/lib/collections.mjs`), so it changes with every Monday crawl and holds still in between. Behind a flag for now: `/discover/` is built but not linked, not in the sitemap and marked noindex until `DISCOVER_LISTED` in `src/lib/site.ts` is turned on.

**Who it's for:** someone who opens Findish without a dish in mind. The search box is for knowing what you want; this is for being handed a few good places to start.

**The one bold thing: the shelf edge.** Each collection's heading sits on a thick tomato rule that runs the width of the page, like the lip of a pantry shelf, and the recipes sit under it. Everything else is the browse pages' clothes: the same rows (photo, name, a plain sentence of time and creator), the same ruled lists, the photos carrying the color.

```
findish

Discover
Recipes picked from the 22,037 here, grouped for the week. New shelves every Monday.

On the shelves this week          (a ruled list of jump links, each with a count)
For Thanksgiving   299 recipes
Fall produce       1,319 recipes

For Thanksgiving                                  299 recipes
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Stuffing, cranberries, pies and the rest of the table.
[photo] Sweet Potato Casserole        [photo] Fried Rice Stuffing
        38 minutes, from Panlasang Pinoy      from Seonkyoung Longest
See all 299
```

Checked against the defaults: no cards, pills or eyebrows; the count beside a heading is plain muted text, not a badge; the blurb is one sentence about the food, not about the interface; "See all" is a plain link, and only where the shelf is a search the page can run.

## Explore (November 26, 2026)

World cuisine moved in as `/explore/`: a globe of the world's cuisines, a page for every dish, and an About section on the browse pages for a cuisine or an ingredient (`/cuisine/korean/#about`, `/with/tofu/#about`). It arrived wearing the explorer's own clothes: pill buttons, colored dots, middle dots between names, and recipe sites in rounded cards. This pass puts it in finDish's.

**Who it's for:** someone who doesn't know what to search for yet, or who landed on Korean recipes and wonders what Korean cooking is. The globe is for wandering; the About section answers "what is this, what's in it, who cooks it" under the recipes, never above them.

**The one bold thing: the globe,** and the one big ink button that opens it full screen. It is the only dark, colorful object on a cream page, and it keeps its own look inside its frame (the explorer is a copy; its colors mean parts of the world there). Nothing around it competes: no second accent, no decoration.

**Colors:** finDish's own, nothing new. Cream page `#fbf5ec` (charcoal `#1d1714`), ink `#2a1712` (`#f1e6df`) for the button and names, muted ink `#6e5249` (`#b8a49b`) for counts and credits, hairline `#efe2d6` (`#332924`) for rules, tomato `#b8341c` (`#f2593c`) only for links inside sentences, and basil fill `#e2efd9` (`#25331f`) for the one chart, the bars under "Where it's grown".

**Type:** Atkinson Hyperlegible Next throughout. The Wikipedia intro is the only large text (step 1); section headings are step 1 bold with their count beside them in plain muted text.

```
/explore/                                   A dish, or a browse page's About section

findish                                     Bibimbap
Explore                                     Dish from Korean cuisine
670+ of the world's cuisines on a globe…    [ photo ]
[ ⛶ Open the globe full screen ]            Photo: …, CC BY-SA 2.0, via Wikimedia Commons
┌──────────────────────────────────┐        Bibimbap, sometimes romanised as…
│            the globe             │        [Show on the globe]  Wikipedia ↗  Explore on the map
└──────────────────────────────────┘
Open the page browser   Every ingredient    Ingredients 4
                                            Egg   Gochujang   Namul   Rice
Recipes for this week
(the shelves, as on Discover)               Cook it
                                            ───────────────────────────────
                                            Maangchi  Suggested           ↗
                                            maangchi.com
                                            ───────────────────────────────
```

**What changed, against the defaults:**

- **Pills to one button and plain links.** "Show on the globe" is the ink, square-shouldered button the browse pages use for "Search all"; "Wikipedia" and "Explore on the map" are links beside it. Since November 27 a dish finDish has recipes for leads with "Find recipes for <dish>" instead, and "Show on the globe" becomes one of the links: recipes first, as on the rest of Explore, and still one ink button to a row. The arrow on an outside link is the explorer's "opens another site" mark and stays.
- **Dots gone.** The colored dot beside "Dish from Korean cuisine" and the squares beside each recipe site repeated what the words say, so they're hidden (in CSS: the markup is the explorer's).
- **Middle dots gone.** Lists of dishes, ingredients and cuisines are words with room between them, as on Every ingredient. Every word in such a list is a link, so they carry no underline until pointed at.
- **Cards to ruled lines.** Recipe sites and cookbooks are a bold name and a muted sentence between hairlines, like the creators list. "Suggested" is a muted word after the name, not a badge.
- **One chart.** "Where it's grown" keeps its bars (each is that country's share of the biggest harvest, with the tonnes written beside it), in basil.

Left as they were: Every ingredient (`/explore/ingredients/`), which was already words and rules, and everything inside the globe's frame.

**Share card:** `design/og-explore.html`, for Browse (`/explore/`): three shelves of plain recipe and video cards on tomato rules, like the page's shelves, rendered to `public/explore/share-browse.png`. It drew a globe until 2026-12-10, after the globe had moved to the cooking reference.

## The home page, trimmed (2026-11-26)

Kyle: the home page had grown cluttered, and the text was taking away from its job, which is
finding recipes and exploring. Now, top to bottom: the name; one line, "Find a dish from
recipe sites worth trusting." (no totals, those are on About); the box; "Pick one at
random" and "Explore cuisines" side by side; one line of dishes to try. The ingredient and
creator lines only show under "nothing found". On a phone the group sits lower, nearer the
thumb.

Later the same day: "About this site" left the page (the footer's About covers it) and the footer was cut to five links plus "Send feedback".

## Explore, reordered (2026-11-26)

For someone who doesn't know what to search for. Top to bottom: two plain links to the
page's parts and one ink button with a small line-drawn globe, "The globe" (its own page,
`/explore/globe/`, where the framed globe and its big full-screen button live); the week's
shelves (unchanged, the tomato shelf edge is still the bold thing); Browse, as ruled lists
of names with counts, two to a row on a phone. No cards, no pills.

Then: the links under the box became "Surprise me" (was "Pick one at random"), "Explore" and "The globe"; the line reads "Find a dish from recipe sites worth trusting."

## Search and Explore: one word for one place (2026-11-26)

"Browse" and "Explore" had come to mean overlapping things (Browse was a page, a section of
Explore and a view inside the app's Explore tab), because finDish's recipe pages and World
cuisine's explorer each brought their own words. Kyle chose model A:

- **Search** is for when you know what you want: the box.
- **Explore** is for when you don't. Everything else that leads somewhere lives in it: the
  week's shelves, cuisines, ingredients, courses, creators and the globe. The globe is one
  way into Explore, not a place of its own.
- **"Browse" is never on screen.** Addresses keep their names (`/browse/`, `#browse`,
  `browse_kind` in events) so links and charts keep working.

The map, with the words people see:

```
Home (/)            the box, with Surprise me as a die inside it
  Explore           -> /explore/
  The globe         -> /explore/globe/
Explore (/explore/)
  This week's recipes        #shelves
  Cuisines and ingredients   #browse: the most cooked twelve of each, the nine courses,
                             "All N cuisines" -> /browse/, "all N creators" -> /creators/
  The globe                  -> /explore/globe/
Every cuisine, course and ingredient   /browse/ (the full lists)
  A cuisine, course or ingredient      /cuisine/…, /course/…, /with/…
The globe (/explore/globe/)
  Cuisines                   the explorer's page browser (/explore/app/web.html), with a
                             page for every cuisine, dish and ingredient
Creators, Saved, About      footer
```

**Surprise me in the box.** On the home page the box holds a die beside the search button,
divided from the field by a light rule; its words, "Surprise me", sit beside the die when the
box is wider than 30rem and are read out (but hidden) when it's narrower. Under 16rem of box
(very large text) the die and the search button share their own row. In results the die
goes, and "Surprise me" stays in the count line. Under the box are two links only, Explore
and The globe. Mocked up as option 3 of three on 2026-11-26.

## Watch (2026-12-03)

- **Subject and who it's for:** people who learn to cook by watching, and the cooks who make the
  videos. Food and cooking only, every view on the cook's own channel.
- **The one bold element:** the creators' own thumbnails, in rows that scroll sideways and snap.
  Everything around them stays quiet: the page's cream, brown ink, tomato for links and the
  current place.
- **Colors:** the site's own (src/styles/theme.css): cream page, raised cream, brown-black ink,
  muted brown, tomato, and black behind the player.
- **Layout:** title with Videos and Shorts beside it as a small two-part switch (bordered,
  square-shouldered like the search field, the current one filled in ink; since 2026-12-12, when
  Kyle found the old underlined words "a bit odd" because they copied the menu above), then one
  line. Shelves: heading on the left, one plain link and two round buttons on the
  right (the buttons only where a row overflows, and never on a phone, which swipes). Cards are a
  thumbnail, the title in two lines and "Cook, Nov 30" (a comma, like the recipe rows, no dot).
  Shorts are tall cards. The player is a dialog: the video, its title, the cook, "Watch on
  YouTube", "Ways to back <cook>" and Close.
- **Checked against the defaults:** no pills, no card borders or shadows, no eyebrow labels, no
  middle dots, no explaining copy beyond one line per shelf.
- **The header:** every page but the search now says Browse and Watch at the right of the
  wordmark, the current one underlined in tomato. The search page keeps its own two links under
  the box, now Browse and Watch (the globe is reached from Browse).
- **Shuffle Shorts:** the only filled ink button on Watch, at the top of the Shorts page with a
  shuffle mark and one line beside it, and as a plain link on Watch's Shorts shelf. In the
  player, "Previous" (outline) and "Next Short" (filled) sit under the video, side by side; the
  video still waits for a tap. Not a feed that plays by itself: views from autoplay don't count
  for the cook. (Replaced by the Shorts viewer, below, on 2026-12-08.)

## Shorts viewer (2026-12-08)

- **Subject and who it's for:** people who flick through short cooking clips on a phone, and
  the cooks who made them. Kyle: "a full screen swipable thing for the shorts to make that a bit
  more engaging."
- **The one bold element:** the Short itself, as tall as the screen allows, on a dark theater
  ground (#1d1714, the site's own dark mode) whatever the page's mode, so the picture is the
  brightest thing. Under it, the cook's name, large and bold, before the title: creators first.
- **Colors:** theater #1d1714, warm off-white #f1e6df, muted #c9b7ae for the title-free
  "Open on YouTube", bright tomato #ff8a70 for the cook's links, rule #7d6a61 around the
  buttons. All above AA on the theater ground.
- **Layout:** one Short to a screen, snapping. Close at the top left; up and down buttons at
  the top right on a phone (where the swipe does the work) and on the right edge, stacked and
  larger, on a wide screen. Under the video: the cook, the title in two lines at most, then
  "Ways to back them", "Their channel" and "Open on YouTube". Nothing over the video, where
  YouTube's own controls are.
- **Rules:** never autoplays (Kyle, 2026-12-08: tap to play, so the view counts); only the Short
  in view has a player, so one scrolled away stops; no
  progress dots, no hearts or counts copied from other apps.
- **Checked against the defaults:** no pills (0.5rem corners like the search button), no
  overlay gradient, no eyebrow labels, no middle dots.
- **Pull down to close (2026-12-12, Kyle: "when you open a video you should be able to swipe
  down to close it"):** on a touch screen, the video player follows the finger down and closes
  past 90px or on a quick flick; short of that it slides back. In the Shorts viewer swiping
  down goes back a Short, so it closes only on the first Short, and the tapped Short is always
  first (the ones before it in its row come after the rest), so swiping down straight away
  closes it. Drags over YouTube's own frame never reach the page; the viewer also closes when
  Safari stretches the list 90px past its top. Close, Escape and a tap on the dimmed page still
  work. The app does the same (findish-app, `pullDownToClose`).


## Watch: search and more (2026-12-04)

- **Why:** Watch showed about 700 of 16,000 videos and read as small. Ideas taken from Mobbin's
  streaming and video-library screens (Netflix's and Disney+'s large lead title, MasterClass's
  search over themed rows, YouTube's line of topics), kept in this site's clothes.
- **The order:** title; a line under it with no totals (Kyle, 2026-12-12: no counts of videos or Shorts at the top level, only where a number helps, like a search's results or "See all N"); a search box with the topics under
  it as underlined words in a wrapping line (one line that scrolls sideways on a phone; never
  pills); Videos and Shorts; one video large, its picture on the left and its title big on the
  right, with one ink Play button and "More from <cook>"; shelves; "Every cook on Watch" in
  ruled columns with counts.
- **Results:** the same page, its shelves swapped for a heading (the words in quotes, a topic's
  name, "From Maangchi"), the counts, Videos and Shorts as the tabs' underlined words (buttons),
  a grid of the same cards, and one outlined "Show more" button.
- **Checked against the defaults:** no pills, no card borders, no eyebrow labels, no middle dots;
  the one ink button per screen is Play (or Search beside the box).

- **More, rotation and a theme (2026-12-04):** the theme band is the one loud thing among the
  shelves: a 4px tomato rule across the column, "This week: Winter warmers" at step 3, one muted
  line, then its three shelves with smaller (h3) headings. After the drawn shelves, "More
  shelves" (the outlined button) and "Different shelves" (an underlined text button) side by
  side, centred. No eyebrow label over the theme: "This week" is part of the heading.

## Videos closer to recipes, and Creators in the header (2026-12-06)

Kyle: videos should be "more core on the discovery page", they are recipe videos ("not 'watch it get made'"), the video toggle on search should be easier, and the creators page easier to find. He turned down a line of videos on the home page; the home page stays the name, the box and a few links.

- **Browse:** the week's shelves are "This week", recipes and recipe videos together. A video shelf follows the recipe shelf it goes with (new, curries, soups, weeknight, holidays, the creator of the week), drawn by Watch's own `VideoShelf`, and is listed under "On the shelves" with its count. No separate "New on Watch" block under them.
- **Search:** "Recipes 234" and "Videos 35" are two words over the count with a thick tomato rule under the one showing, the header's current-place mark, not pills or a segmented control. They replace the "Show" filter. Under Recipes, one sideways row, "Recipe videos", sits after the fourth recipe at full width (Watch's cards), with "All 35 videos" switching tabs. Videos is the old video list, a page at a time.
- **Header:** Browse, Watch and Creators, on every page; on the search page they sit right of the wordmark once you search, and under the box on the home page.

## The usability pass (2026-12-08)

From the December Mobbin comparison and mock tests. Nothing new to look at, only less in the way:

- One "sides to go with it" per list, in muted ink. The tomato is for doing, and it was reading as part of every recipe.
- "Ingredients" under a recipe: a plain underlined word with a + that becomes −, opening a sentence of names. No chips, no list of bullets; it reads like the "Uses …" line above it.
- The Filters button takes the search field's own 0.35rem corner instead of a pill.
- On a phone, the lines above the first result get tighter (Narrow it, the count), Watch drops its intro and topic line once there are results, and Browse's list of shelves becomes a wrapped run of links.
- Cuisine pages open with the cuisine's own cooks and their plainly-of-the-cuisine dishes; roundups never lead a page.


## Get in touch (2026-12-12)

For anyone with feedback, a wrong result, a dead link, a missing recipe, or a site of their own to take out. It began as "Report a problem" with radio choices and tight gaps (its spacing used `--space-5`, which kp-design doesn't have); Kyle found it cramped and wanted a menu and a catch-all. Now: a plain form in the reading column, nothing bold, each field with a bold label and a hint under it and generous room between them (`--space-8`): a menu of what it's about, the site to take out (only for a removal), what you were looking at set off by the shelves' tomato rule (with a box to leave it out), a message, an optional email, and the ink "Send" button. The menu is a native select with the field's border and a drawn chevron. The links to it are words in the places they're needed: "Send feedback" in the footer, "Report a problem" on the count line, a recipe's ingredients, and the crawler page. On sending, the form gives way to "Thanks, it's in".

## The app page (2026-12-12)

`/app/` is where the iPhone and iPad app lives on the web, ahead of its App Store launch (Kyle, 2026-12-12). Unlisted until the app is out: noindex, not in the sitemap, the footer or the header. `APP.live` in `src/lib/app-page.mjs` is the one switch that adds the App Store badge, Safari's download banner and the listing.

- **Who it's for:** someone who already likes the site and wants it on their phone, or who arrives from a link to the app. They want to see it and know what it does that the site doesn't.
- **The one bold thing:** a tomato band holding the five App Store screens, each phone under its store headline set as real text in white. The phones are cut out of the store's own pictures (`scripts/app-shots.mjs`), so the page and the store say the same thing, and a retaken set is one script away. The band scrolls sideways on narrow screens (focusable, labelled) and sits in one row on a wide one. Deeper tomato in dark mode so it doesn't glow.
- **Everything else is quiet:** the reading column (`prose.css`), the app's icon beside the title, a plain sentence where the badge will go, one list of what the app adds, a short privacy paragraph, a small note that the screens show made-up cooks.
- **Colors:** the site's tokens. Band: tomato #c23b22 (light), #8a2a18 (dark), white text (7.7:1 and higher). Ink, ink-muted, cream and charcoal as everywhere.

```
[Recipe Aha!]                          Browse  Watch  Creators

[icon] Recipe Aha! for iPhone and iPad
       The same search, made for the kitchen…
       Coming soon to the App Store. (badge here when live)

████████████████████ tomato ████████████████████████████████
  Recipes from     One search,   Cook with     Watch      Every recipe
  cooks worth…     every cook    what you have them cook  opens on…
  [phone]          [phone]       [phone]       [phone]    [phone]   → scrolls on a phone
█████████████████████████████████████████████████████████████

What the app adds          (a plain list)
What it keeps              (no account; link to /privacy/#app)
The screens show sample recipes from made-up cooks.
```

Checked against the defaults: no pill buttons (the badge is Apple's own artwork, later), no eyebrow labels, no card grid (the phones stand on the band with nothing around them), one accent.

## Page not found (2026-12-12)

For someone who followed an old link (findish.now and the moved Explore pages leave plenty) or mistyped an address. They came for a recipe, so the page gets them searching again in one tap, and doesn't make a joke of it.

- **The one bold thing:** the empty plate from the wordmark's d, drawn big in tomato (the search page draws it small and muted for a recipe with no photo). Nothing on the plate says "nothing here" without a word.
- **Quiet everywhere else:** the reading column, a plain heading ("This page isn’t here") and one muted line, the creator pages' search row with the tomato Search button, places as ruled lines (name, then what's there), and one line to report a broken link.
- **From the address:** its words wait in the box, with a small line saying so; a page that moved to the Cooking Reference gets a line with the tomato rule on its left, "That page moved.", and a link that says what's there ("Read about mapo tofu"), not the other site's name.

```
[Recipe Aha!]                         Browse  Watch  Creators

( O )   ← big tomato plate
This page isn’t here
The link may be old, or the address may have a typo. The recipes are all still here.
| That page moved. Read about mapo tofu        (only when it did)
Search recipes and videos
[ sri lankan           ] [Search]
We put the words from the address in the box.
Or look around
Browse     This week’s recipes, and every cuisine, course and ingredient.
Watch      Cooking videos from the same cooks.
Creators   Every cook here, and how to back them.
Saved      The recipes you saved on this device.
Did a link on Recipe Aha bring you here? Tell us it’s broken and it’ll get fixed.
```
