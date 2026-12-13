// How the built search page behaves in a real browser (Playwright): the things `node --test`
// can't see from the pure pieces. It runs with `npm test` when the site has been built
// since the page last changed (`npm run build` first) and a browser is installed; otherwise
// each check is skipped, so the weekly crawl's `npm test` (no build, no browser) is unaffected.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist/client');
const built = join(dist, 'index.html');
const sources = ['src/scripts/search.ts', 'src/scripts/index-load.ts', 'src/lib/quick.mjs', 'src/pages/index.astro', 'src/lib/page-state.mjs', 'src/lib/search-core.mjs'];
const fresh = existsSync(built) && sources.every((f) => statSync(join(root, f)).mtimeMs <= statSync(built).mtimeMs);

let browser = null;
let origin = '';
let server = null;
let why = fresh ? '' : 'the site has not been built since the page changed (npm run build)';

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

before(async () => {
  if (why) return;
  try {
    const { chromium, webkit } = await import('playwright');
    browser = await (process.env.PAGE_BROWSER === 'webkit' ? webkit : chromium).launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}).catch(() => webkit.launch());
  } catch (e) {
    why = `no browser to run it in (${String(e.message).split('\n')[0]})`;
    return;
  }
  server = createServer((req, res) => {
    let file = join(dist, decodeURIComponent(req.url.split('?')[0]));
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!file.startsWith(dist) || !existsSync(file)) return void res.writeHead(404).end('Not found');
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  origin = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  await browser?.close();
  server?.close();
});

/** Opens a path of the built site at a phone's or a desktop's size. Nothing off this computer is fetched. */
async function open(path, { width = 390, height = 844, textScale = 1, init } = {}) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  if (init) await page.addInitScript(init);
  if (textScale !== 1) await page.addInitScript((f) => document.addEventListener('DOMContentLoaded', () => (document.documentElement.style.fontSize = `${f * 100}%`)), textScale);
  await page.goto(origin + path);
  await page.waitForSelector('#app[data-state="ready"]');
  return page;
}
const check = (name, fn) =>
  test(name, async (t) => {
    if (why) return t.skip(why);
    await fn();
  });
const searchFor = async (page, text) => {
  await page.fill('#q', text);
  await page.press('#q', 'Enter');
  await page.waitForTimeout(250);
};

check('the plain search for what was typed is the first suggestion, and the first the down arrow reaches', async () => {
  const page = await open('/');
  await page.click('#q');
  await page.keyboard.type('pizza', { delay: 30 });
  await page.waitForSelector('#q-list [role="option"]');
  const first = page.locator('#q-list [role="option"]').first();
  assert.equal(await first.getAttribute('data-kind'), 'all');
  assert.match(await first.textContent(), /^Search for “pizza”/);
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator('#q-list [aria-selected="true"]').getAttribute('data-kind'), 'all');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(() => new URLSearchParams(location.search).get('q')), 'pizza');
  await page.context().close();
});

check('phone: "Clear filters" in the sheet unchecks what was picked, and it can be picked again', async () => {
  const page = await open('/');
  await searchFor(page, 'curry');
  await page.click('#filters-open');
  await page.waitForSelector('#filter-sheet[open]');
  for (const unfold = page.locator('#filter-sheet .unfold'); await unfold.count(); ) await unfold.first().click();
  await page.locator('#filter-sheet input[name="cuisine"][value="Thai"]').check();
  await page.locator('#filter-sheet input[name="site"]').nth(0).check();
  await page.locator('#filter-sheet input[name="site"]').nth(1).check();
  const picked = () => page.evaluate(() => [...document.querySelectorAll('#filter-sheet input:checked')].filter((i) => i.value && i.value !== '0').map((i) => i.name));
  assert.deepEqual(await picked(), ['cuisine', 'site', 'site']);
  await page.click('#sheet-clear');
  assert.deepEqual(await picked(), []);
  await page.locator('#filter-sheet input[name="cuisine"][value="Thai"]').check();
  assert.equal(await page.evaluate(() => new URLSearchParams(location.search).get('cuisine')), 'Thai');
  // Back with the sheet open: it closes with the search it belonged to.
  assert.equal(await page.evaluate(() => document.getElementById('filter-sheet').open), true);
  await page.goBack();
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(() => location.pathname + location.search), '/');
  assert.equal(await page.evaluate(() => document.getElementById('filter-sheet').open), false);
  await page.context().close();
});

check('phone: a cuisine, a creator and a diet show once, as tags; the line under "Filters" lists the rest', async () => {
  const page = await open('/?q=tofu&cuisine=Chinese&site=woks&diet=vegetarian&time=30');
  const tags = await page.evaluate(() => [...document.querySelectorAll('#with-chips button')].map((b) => b.textContent.replace('×', '').trim()));
  assert.deepEqual(tags, ['Remove from The Woks of Life', 'Remove Chinese cuisine', 'Remove vegetarian']);
  const line = await page.evaluate(() => document.getElementById('set-line').textContent);
  assert.match(line, /30 minutes or less/);
  assert.doesNotMatch(line, /Chinese|Woks|vegetarian/);
  assert.equal(await page.evaluate(() => document.getElementById('filters-label').textContent), 'Filters, 1 set');
  await page.context().close();
});

check('what was typed is in no attribute, and in no text analytics can read', async () => {
  const typed = ['zzyzx', 'qwertish', 'blorple'];
  // Every attribute value, and every piece of text outside data-amp-mask. A link's address
  // is left out: kp-design cuts every address down to its path before anything is sent.
  const leaks = (page) =>
    page.evaluate((typed) => {
      const has = (s) => typed.some((w) => String(s).toLowerCase().includes(w));
      const found = [];
      for (const el of document.querySelectorAll('body *')) {
        if (el.id === 'q') continue; // the box itself is an input, which analytics never reads
        for (const a of el.attributes) if (a.name !== 'href' && has(a.value)) found.push(`${a.name} on <${el.tagName.toLowerCase()} id="${el.id}">`);
      }
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = walker.nextNode()); ) {
        const parent = n.parentElement;
        if (parent && !parent.closest('script, style, [data-amp-mask]') && has(n.textContent)) found.push(`text in #${parent.closest('[id]')?.id}`);
      }
      if (has(document.title)) found.push('the title');
      return found;
    }, typed);
  for (const size of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const page = await open('/', size);
    await searchFor(page, 'noodles no zzyzx'); // a word left out by name becomes a tag
    assert.equal(await page.locator('#with-chips button').count(), 1);
    assert.deepEqual(await leaks(page), []);
    await searchFor(page, 'qwertish blorple noodles'); // words nothing has, said back in the count line
    assert.deepEqual(await leaks(page), []);
    await searchFor(page, 'qwertish blorple'); // nothing found: what to try instead names the words
    assert.equal(await page.evaluate(() => document.getElementById('empty').hidden), false);
    assert.deepEqual(await leaks(page), []);
    await page.fill('#q', 'zzyzx tof'); // suggestions
    await page.waitForTimeout(250);
    assert.deepEqual(await leaks(page), []);
    await page.goto(`${origin}/`); // recent searches under the empty box
    await page.waitForSelector('#app[data-state="ready"]');
    await page.click('#q');
    await page.waitForSelector('#q-kept:not([hidden]) [data-forget="0"]');
    assert.deepEqual(await leaks(page), []);
    // The × beside a recent search is still named for it, through the link's own text.
    const name = await page.evaluate(() => document.querySelector('[data-forget="0"]').getAttribute('aria-labelledby').split(' ').map((id) => document.getElementById(id).textContent).join(' '));
    assert.match(name, /^Remove from recent searches: .*zzyzx/);
    // A search that found nothing was not kept.
    assert.ok(!(await page.evaluate(() => localStorage.getItem('recipe-aha-recent-searches'))).includes('qwertish+blorple"'));
    await page.context().close();
  }
});

check('a double tap on a tag’s × takes off one tag, and says which', async () => {
  const page = await open('/?q=noodles&not=zzyzx,blorple');
  assert.equal(await page.locator('#with-chips button').count(), 2);
  await page.locator('#with-chips button').first().dblclick({ delay: 30 });
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#with-chips button').count(), 1);
  assert.equal(await page.evaluate(() => location.search), '?q=noodles&not=blorple');
  assert.match(await page.evaluate(() => document.getElementById('status').textContent), /^Removed no zzyzx\./);
  await page.context().close();
});

check('Save says so when the browser will not keep anything, and the saved view counts what is left', async () => {
  const refused = await open('/?q=mapo+tofu', { init: () => (Storage.prototype.setItem = () => { throw new Error('QuotaExceededError'); }) });
  await refused.locator('button[data-save]').first().click();
  const state = await refused.evaluate(() => ({ pressed: document.querySelector('button[data-save]').getAttribute('aria-pressed'), word: document.querySelector('button[data-save] .save-word').textContent, said: document.getElementById('announce').textContent }));
  assert.equal(state.pressed, 'false');
  assert.equal(state.word, 'Couldn’t save');
  assert.match(state.said, /Couldn’t save it/);
  await refused.context().close();

  const page = await open('/?q=mapo+tofu');
  for (let i = 0; i < 3; i++) await page.locator('button[data-save]').nth(i).click();
  await page.goto(`${origin}/?saved=1`);
  await page.waitForSelector('#app[data-state="ready"]');
  assert.match(await page.evaluate(() => document.getElementById('status').textContent), /^3 saved recipes/);
  await page.locator('button[data-save]').first().click();
  assert.match(await page.evaluate(() => document.getElementById('status').textContent), /^2 saved recipes, kept on this device\./);
  await page.context().close();
});

check('links and typed lists: a creator page’s search is read as a sentence, a pasted list adds one step, ?time=7 is a time the page offers', async () => {
  const from = await open('/?site=woks&q=quick+vegetarian+dinner');
  assert.equal(await from.evaluate(() => location.search), '?site=woks&time=30&diet=vegetarian');
  await from.context().close();

  const page = await open('/');
  const start = await page.evaluate(() => history.length);
  await page.fill('#q', 'tofu, ginger');
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => history.length), start, 'nothing is added to history while the list is still being typed');
  await page.press('#q', 'Enter');
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(() => history.length), start + 1);
  assert.equal(await page.evaluate(() => new URLSearchParams(location.search).get('with')), 'tofu,ginger');
  await page.goBack();
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(() => location.pathname + location.search), '/');
  await page.context().close();

  const odd = await open('/?q=chicken&time=7');
  assert.match(await odd.evaluate(() => document.getElementById('set-line').textContent), /15 minutes or less/);
  await odd.context().close();
});

check('Surprise me is a die in the box on the home page, named for screen readers, and gone in results', async () => {
  const phone = await open('/');
  const dice = phone.locator('#box #lucky');
  assert.equal(await dice.isVisible(), true);
  assert.equal(await phone.getByRole('button', { name: 'Surprise me' }).count(), 1);
  // On a phone the die shows alone: its words are there but clipped.
  assert.ok((await phone.locator('.dice-words').boundingBox()).width <= 1);
  await dice.click();
  await phone.waitForTimeout(250);
  assert.match(await phone.evaluate(() => location.search), /pick=/);
  assert.equal(await dice.isVisible(), false);
  await phone.context().close();
  const wide = await open('/', { width: 1280, height: 800 });
  assert.ok((await wide.locator('.dice-words').boundingBox()).width > 40);
  assert.deepEqual(await wide.locator('.home-actions a:visible').allTextContents(), ['Browse', 'Watch', 'Creators', 'Cooking Reference']);
  await wide.context().close();
});

check('nothing found: a word the index knows is not respelt, and all the filters can come off at once', async () => {
  // A course nothing tofu can be in 5 minutes (it was dessert until a 5-minute tofu dessert was
  // crawled, 2026-11-26).
  const page = await open('/?q=mapo+tofu&time=5&course=bread');
  const fixes = await page.evaluate(() => document.getElementById('fixes').textContent);
  assert.doesNotMatch(fixes, /mayo/);
  assert.match(fixes, /without the filters \(\d+ recipes\)/);
  await page.locator('#fixes button', { hasText: 'without the filters' }).click();
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(() => location.search), '?q=mapo+tofu');
  const diet = await open('/?q=beef+rendang&diet=vegetarian&show=recipes');
  const said = await diet.evaluate(() => document.getElementById('fixes').textContent);
  assert.match(said, /any diet \(\d+ recipes?\)/);
  assert.doesNotMatch(said, /leaving nothing out/);
  await page.context().close();
  await diet.context().close();
});

check('very large text on a small phone: only "Show" stays at the bottom of the sheet, and suggestions do not push the page sideways', async () => {
  const page = await open('/?q=mapo+tofu&cuisine=Chinese&time=30', { width: 320, height: 560, textScale: 2 });
  await page.click('#filters-open');
  await page.waitForSelector('#filter-sheet[open]');
  const foot = await page.evaluate(() => ({ foot: getComputedStyle(document.querySelector('.sheet-foot')).display, clear: getComputedStyle(document.getElementById('sheet-clear')).position, show: getComputedStyle(document.getElementById('sheet-show')).position }));
  assert.deepEqual(foot, { foot: 'contents', clear: 'static', show: 'sticky' });
  await page.click('#sheet-show');
  await page.fill('#q', 'mapo');
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  await page.keyboard.press('Escape');
  const sides = page.locator('.row .sides button').first();
  if (await sides.count()) assert.equal(await sides.evaluate((b) => getComputedStyle(b).textAlign), 'left');
  await page.context().close();
});

check('desktop: a filter menu opened with the keyboard takes focus, and gives it back on Escape', async () => {
  const page = await open('/?q=kimchi', { width: 1280, height: 900 });
  await page.focus('#f-cuisine-btn');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => `${document.activeElement.tagName} ${document.activeElement.getAttribute('name')} ${!!document.activeElement.closest('.pop')}`), 'INPUT cuisine true');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'f-cuisine-btn');
  await page.context().close();
});

check('"See all" on a Discover shelf holds the search to that shelf, as a tag that comes off', async () => {
  const shelves = JSON.parse(readFileSync(join(dist, 'discover/keys.json'), 'utf8')).shelves;
  const curries = shelves.find((s) => s.id === 'curries') || shelves[0];
  const page = await open(`/?collection=${curries.id}`, { width: 1280, height: 900 });
  const status = await page.evaluate(() => document.getElementById('status').textContent);
  assert.match(status, new RegExp(`${curries.keys.length.toLocaleString('en-US')} recipes? on Discover`));
  const tags = await page.evaluate(() => [...document.querySelectorAll('#with-chips button')].map((b) => b.textContent.replace('×', '').trim()));
  assert.equal(tags.length, 1);
  // Words narrow inside the shelf, and the address keeps the shelf.
  await searchFor(page, 'chicken');
  assert.equal(await page.evaluate(() => new URLSearchParams(location.search).get('collection')), curries.id);
  const keys = await page.evaluate(() => [...document.querySelectorAll('#results h3 a, #results h4 a')].map((a) => a.dataset.key).filter(Boolean));
  assert.ok(keys.length && keys.every((k) => curries.keys.includes(k)), 'a result from off the shelf');
  // Taking the tag off searches everything.
  await page.click('#with-chips button');
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(() => new URLSearchParams(location.search).get('collection')), null);
  await page.context().close();
});

check('a shelf\'s "See all" link is laid out as results, with its tag, before the recipes arrive (no flash of the home page)', async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  // The recipes never arrive, so this is what the first paint looks like.
  await page.route((url) => url.hostname !== '127.0.0.1' || url.pathname.startsWith('/i/') || url.pathname === '/index.json', (route) => route.abort());
  await page.goto(origin + '/?collection=curries');
  assert.equal(await page.evaluate(() => document.getElementById('page').dataset.mode), 'results');
  assert.match(await page.evaluate(() => document.getElementById('with-chips').textContent), /easy curries/);
  await context.close();
});

check('a search that is exactly one dish, or one ingredient, with a page on the Cooking Reference gets one line to it', async () => {
  const page = await open('/');
  // The links arrive after the recipes and videos, when the browser is idle
  const links = JSON.parse(readFileSync(join(dist, 'explore/links.json'), 'utf8'));
  assert.ok(links.dishes['dish/bibimbap'], 'the built list has bibimbap');
  await page.waitForResponse((r) => r.url().endsWith('/explore/links.json'), { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(300);
  await searchFor(page, 'bibimbap');
  const note = page.locator('#note a[data-explore-note="dish"]');
  assert.equal(await note.getAttribute('href'), 'https://cookreference.com/dishes/bibimbap/');
  assert.match(await note.innerText(), /^About Bibimbap$/);
  // One more word and it is no longer exactly that dish
  await searchFor(page, 'easy weeknight bibimbap bowls');
  assert.equal(await page.locator('#note:visible a[data-explore-note]').count(), 0);
  // A filter beside the dish: not just the dish any more
  await page.goto(`${origin}/?q=bibimbap&time=30`);
  await page.waitForSelector('#app[data-state="ready"]');
  await page.waitForTimeout(1200);
  assert.equal(await page.locator('#note:visible a[data-explore-note]').count(), 0);
  // One ingredient tag with a page on the Cooking Reference
  const [id, ing] = Object.entries(links.ingredients)[0];
  await page.goto(`${origin}/?with=${id}`);
  await page.waitForSelector('#app[data-state="ready"]');
  await page.waitForResponse((r) => r.url().endsWith('/explore/links.json'), { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(300);
  await page.evaluate(() => window.dispatchEvent(new PopStateEvent('popstate', { state: history.state })));
  await page.waitForTimeout(300);
  const one = page.locator('#note a[data-explore-note="ingredient"]');
  assert.equal(await one.getAttribute('href'), ing.page);
  await page.context().close();
});

// Watch (2026-12-03): a card opens YouTube's privacy-enhanced player in a dialog, which
// doesn't start by itself (an autoplayed embed isn't counted as a view for the cook) and
// stops when closed. Shorts never land on the Videos shelves.
check('Watch opens a video in the privacy-enhanced player, never autoplaying, and keeps Shorts to their own shelf', async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  await page.goto(origin + '/watch/');
  await page.waitForSelector('[data-shelf="new"] li:not([data-dupe]) .vcard');
  const watch = JSON.parse(readFileSync(join(root, 'public/watch.json'), 'utf8'));
  const shortIds = new Set(watch.shorts.map((r) => r[2]));
  for (const card of await page.locator('.vshelf:not([data-shelf="shorts"]) .vcard[data-kind="video"]').all()) assert.ok(!shortIds.has(await card.getAttribute('data-video')));
  assert.ok((await page.locator('[data-shelf="shorts"] .vcard[data-kind="short"]').count()) > 0);
  // The first card that shows (one the large video at the top already has is skipped).
  const first = page.locator('[data-shelf="new"] li:not([data-dupe]) .vcard').first();
  const id = await first.getAttribute('data-video');
  await first.click();
  const frame = page.locator('dialog.player[open] iframe');
  assert.equal(await frame.getAttribute('src'), `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`);
  assert.ok(!/autoplay/.test(await frame.getAttribute('src')));
  assert.equal(await page.evaluate(() => document.activeElement?.className), 'close');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  assert.equal(await page.locator('dialog.player iframe').count(), 0);
  assert.equal(await page.evaluate(() => document.activeElement?.dataset?.video), id);
  await page.context().close();
});

// The Shorts viewer (2026-12-08): a Short opens full screen, one to a screen; swiping or the
// arrow keys bring the next, only the one in view has YouTube's player, it never autoplays
// (Kyle kept the rule the same day), and every Short credits its cook with their page and
// channel.
check('A Short opens the full-screen viewer, steps to the next without autoplaying, and credits the cook', async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  await page.goto(origin + '/watch/shorts/');
  const cards = page.locator('[data-shelf="shorts-new"] .vcard[data-kind="short"]');
  const ids = await cards.evaluateAll((as) => as.map((a) => a.dataset.video));
  await cards.nth(1).click();
  const reel = page.locator('dialog.reel[open]');
  await reel.waitFor();
  const box = await reel.boundingBox();
  assert.ok(box.width >= 389 && box.height >= 843, 'full screen');
  const frames = () => page.locator('dialog.reel iframe').evaluateAll((fs) => fs.map((f) => f.getAttribute('src')));
  assert.deepEqual(await frames(), [`https://www.youtube-nocookie.com/embed/${ids[1]}?rel=0&playsinline=1`]);
  const slide = page.locator('.reel-slide[data-i="1"]');
  assert.ok((await slide.locator('.reel-who').textContent()).length > 0);
  assert.match(await slide.locator('a[data-kind="page"]').getAttribute('href'), /^\/creators\/[\w-]+\/$/);
  await page.waitForSelector('.reel-slide[data-i="1"] a[data-kind="channel"]');
  assert.match(await slide.locator('a[data-kind="channel"]').getAttribute('href'), /^https:\/\/(www\.)?youtube\.com\//);
  assert.equal(await page.evaluate(() => document.activeElement?.className), 'reel-close');
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction((id) => [...document.querySelectorAll('dialog.reel iframe')].some((f) => f.src.includes(id)), ids[2]);
  const after = await frames();
  assert.equal(after.length, 1, 'only the Short in view has a player');
  assert.ok(!after.some((s) => /autoplay/.test(s)));
  await page.keyboard.press('ArrowUp');
  await page.waitForFunction((id) => [...document.querySelectorAll('dialog.reel iframe')].some((f) => f.src.includes(id)), ids[1]);
  await page.keyboard.press('Escape');
  // The close event empties the track; wait for it rather than a fixed 100 ms (flaky, 2026-12-11)
  await page.waitForFunction(() => !document.querySelector('dialog.reel iframe'), null, { timeout: 2000 }).catch(() => {});
  assert.equal(await page.locator('dialog.reel iframe').count(), 0);
  assert.equal(await page.evaluate(() => document.activeElement?.dataset?.video), ids[1]);
  await page.context().close();
});

// Watch's search (2026-12-03): typing searches every video on the device, the words typed
// never land in an attribute or unmasked text, a topic link redraws in place, and Back goes
// back to the shelves.
check('Watch search finds videos as you type, keeps typed words out of attributes, and Back returns to the shelves', async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  await page.goto(origin + '/watch/');
  await page.waitForSelector('[data-shelf="new"] li:not([data-dupe]) .vcard');
  const typed = 'zqxdumplingzz';
  await page.fill('#w-q', 'dumplings');
  await page.press('#w-q', 'Enter');
  await page.waitForSelector('#w-results .vgrid .vcard');
  assert.equal(await page.evaluate(() => document.querySelector('[data-page="watch"]').dataset.mode), 'results');
  assert.ok(/dumpling/i.test(await page.locator('#w-results .vgrid .vt').first().textContent()));
  assert.ok(await page.locator('#w-results').evaluate((el) => el.hasAttribute('data-amp-mask')));
  await page.fill('#w-q', typed);
  await page.waitForTimeout(600);
  const inAttrs = await page.evaluate((t) => [...document.querySelectorAll('*')].some((el) => el.id !== 'w-q' && [...el.attributes].some((a) => a.value.includes(t))), typed);
  assert.ok(!inAttrs, 'typed words are in an attribute');
  assert.ok(!(await page.locator('#w-results .w-none').isHidden()));
  await page.locator('.w-topics a[data-list-id="noodles"]').click();
  await page.waitForSelector('#w-results .vgrid .vcard');
  assert.equal(new URL(page.url()).search, '?topic=noodles');
  assert.equal(await page.locator('#w-results-h').textContent(), 'Noodles');
  await page.goBack();
  await page.goBack();
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => document.querySelector('[data-page="watch"]').dataset.mode), 'shelves');
  await page.context().close();
});

// More shelves and a fresh draw (2026-12-04): More brings shelves in from the pool, Different
// draws again, and no video shows twice among the shelves on screen.
check('Watch: "More shelves" adds shelves, "Different shelves" draws again, and no video shows twice', async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  await page.goto(origin + '/watch/');
  await page.waitForSelector('[data-shelf="new"] li:not([data-dupe]) .vcard');
  const state = () =>
    page.evaluate(() => {
      const shelves = [...document.querySelectorAll('.w-shelves .vshelf')].filter((s) => !s.closest('.pool'));
      const ids = [...document.querySelectorAll('.w-shelves .vshelf li:not([data-dupe]) .vcard')].filter((a) => !a.closest('.pool')).map((a) => a.dataset.video);
      return { names: shelves.map((s) => s.dataset.shelf), dupes: ids.length - new Set(ids).size };
    });
  const before = await state();
  assert.equal(before.dupes, 0);
  await page.click('[data-more-shelves]');
  const more = await state();
  assert.equal(more.names.length, before.names.length + 4);
  assert.equal(more.dupes, 0);
  await page.click('[data-again]');
  const again = await state();
  assert.equal(again.names.length, before.names.length);
  assert.equal(again.dupes, 0);
  assert.equal(new Set(again.names).size, again.names.length, 'a shelf shows once');
  await page.context().close();
});

// 2026-12-06: Recipes and Videos are tabs over the count (the Show filter is gone); with
// recipes, a row of recipe videos sits after the fourth; the header has Creators.
check('search: Recipes and Videos tabs with counts, a row of recipe videos, and Creators in the header', async () => {
  const page = await open('/?q=chicken+curry', { width: 1280, height: 900 });
  const tabs = await page.evaluate(() => [...document.querySelectorAll('[data-kind-tab]')].map((b) => [b.textContent.replace(/\s+/g, ' ').trim(), b.getAttribute('aria-pressed')]));
  assert.match(tabs[0][0], /^Recipes \d/);
  assert.match(tabs[1][0], /^Videos \d/);
  assert.deepEqual(tabs.map((t) => t[1]), ['true', 'false']);
  assert.equal(await page.locator('#f-show-btn').count(), 0, 'the Show filter is gone');
  // The row comes after the fourth recipe, and its cards open the player.
  const after = await page.evaluate(() => [...document.querySelectorAll('#results > li')].findIndex((li) => li.classList.contains('vrow-item')));
  assert.equal(after, 4);
  assert.ok((await page.locator('.vrow .vcard').count()) > 0);
  assert.equal(await page.locator('#videos').isVisible(), false);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.top-nav a')].map((a) => a.textContent)), ['Browse', 'Watch', 'Creators']);
  await page.click('[data-kind-tab="videos"]');
  assert.match(await page.evaluate(() => location.search), /show=videos/);
  assert.equal(await page.locator('#results > li').count(), 0);
  assert.ok((await page.locator('#video-results li').count()) > 0);
  await page.goBack();
  await page.waitForFunction(() => !location.search.includes('show='));
  assert.ok((await page.locator('.vrow').count()) === 1);
  await page.context().close();
});

check('Browse has recipe video shelves among its recipe shelves, and Creators in the header', async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  await page.goto(origin + '/explore/');
  const order = await page.evaluate(() => [...document.querySelectorAll('#shelves .shelf-of, #shelves .shelf-videos')].map((s) => s.id));
  assert.ok(order.includes('v-new'), 'new recipe videos');
  // Right after the new recipes, or first when too few were published this week for that shelf.
  if (order.includes('new')) assert.equal(order[order.indexOf('new') + 1], 'v-new', 'right after the new recipes');
  else assert.equal(order[0], 'v-new', 'first, with no new recipes this week');
  assert.ok(await page.locator('a[href="#v-new"]').count(), 'listed under "On the shelves"');
  assert.equal(await page.locator('.site-head a[data-head="creators"]').count(), 1);
  await context.close();
});

// 2026-12-08, the usability pass: the dish ideas are there before the recipes load, the sides
// line shows once, a row's ingredients open in place, the ingredient count leads with "both",
// and an empty search offers three other sites (and a button for the rest), no Share.
check('usability pass: ideas before load, one sides line, ingredients in place, a short empty state', async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  // Hold the recipes back: the ideas line is already drawn.
  await page.route('**/i/recipes.*', () => {});
  await page.goto(origin + '/');
  assert.equal(await page.locator('#try [data-try]').count(), 4);
  await context.close();

  const p = await open('/?q=chicken');
  assert.ok((await p.locator('#results .sides').count()) <= 1, 'at most one sides line');
  const ings = p.locator('#results details.ings').first();
  assert.equal(await ings.locator('p').first().isVisible(), false);
  await ings.locator('summary').click();
  assert.match(await ings.locator('p').first().textContent(), /plus pantry basics\. Amounts and steps are on /);
  // "Something wrong with this recipe?" opens the contact form on a wrong result, with the
  // recipe and the search carried in sessionStorage: the link itself is a bare /contact/.
  const reportLink = ings.locator('.ings-report a');
  assert.equal(await reportLink.getAttribute('href'), '/contact/');
  await reportLink.click();
  await p.waitForSelector('#contact:not([hidden])');
  assert.equal(await p.locator('#kind').inputValue(), 'wrong');
  assert.match(await p.locator('#about-what').textContent(), /in your search “chicken”\.$/);

  await p.goto(origin + '/?with=tofu,ginger');
  await p.waitForSelector('#app[data-state="ready"]');
  assert.match(await p.locator('#status').textContent(), /^\d[\d,]* recipes use both, of [\d,]+ that use at least one\./);

  await p.goto(origin + '/?q=xyzzy+plugh');
  await p.waitForSelector('#app[data-state="ready"]');
  assert.equal(await p.locator('#share').isVisible(), false, 'nothing to share');
  assert.equal(await p.locator('#also a').count(), 3);
  await p.click('#also [data-also-more]');
  assert.ok((await p.locator('#also a').count()) > 3);
  await p.context().close();
});

// 2026-12-10: on a slow link the results don't wait for the photos file. A row with a photo
// holds its place, the photo goes in when the file lands, and the order is the same as when
// the file was already in. Without the file, those rows get the empty plate.
check('results come before the photos file, and the photos go in where their places were held', async () => {
  const keys = (page) => page.locator('#results .row [data-key]').evaluateAll((as) => as.map((a) => a.dataset.key));
  const settled = await open('/?q=tofu');
  const want = await keys(settled);
  await settled.context().close();

  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  let release;
  const held = new Promise((done) => (release = done));
  await page.route('**/i/photos.*', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto(origin + '/?q=tofu');
  await page.waitForSelector('#app[data-state="ready"]');
  await page.waitForSelector('#results .row');
  assert.deepEqual(await keys(page), want, 'the same order without the photos');
  const waiting = await page.locator('#results .photo-wait').count();
  assert.ok(waiting > 0, 'places held for photos');
  release();
  await page.waitForFunction(() => !document.querySelector('#results .photo-wait'));
  // Every held place took its photo (photos from other sites can't load here, so they become the plate).
  assert.equal(await page.locator('#results .photo-wait').count(), 0, 'the photos went in');
  assert.deepEqual(await keys(page), want, 'nothing was drawn again');
  await context.close();

  const gone = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await gone.newPage();
  await p.route((url) => url.hostname !== '127.0.0.1' || url.pathname.startsWith('/i/photos.'), (route) => route.abort());
  await p.goto(origin + '/?q=tofu');
  await p.waitForSelector('#app[data-state="ready"]');
  await p.waitForFunction(() => document.querySelector('#results .row') && !document.querySelector('#results .photo-wait'));
  assert.equal(await p.locator('#results .row img').count(), 0);
  assert.deepEqual(await keys(p), want, 'the same order without the file');
  await gone.close();
});

// A common link (a dish, a cuisine, a creator) shows its first page from the build's
// ready-made file before the whole index is in (src/lib/quick.mjs), and the whole index then
// draws the same recipes in the same places, with the same photos and the same count.
check('a common link shows its first page before the index, and the index draws the same page', async () => {
  const look = (page) =>
    page.evaluate(() => ({
      keys: [...document.querySelectorAll('#results .row [data-key]')].map((a) => a.dataset.key),
      count: document.querySelector('#status strong')?.textContent,
      tab: document.getElementById('tab-recipes-n')?.textContent,
    }));
  for (const link of ['/?q=mapo+tofu', '/?cuisine=Korean']) {
    const settled = await open(link);
    const want = await look(settled);
    await settled.context().close();

    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
    const hold = async (pattern) => {
      let release;
      const held = new Promise((done) => (release = done));
      await page.route(pattern, async (route) => {
        await held;
        await route.continue();
      });
      return release;
    };
    // The recipes come late, and the photos later still.
    const recipesIn = await hold('**/i/recipes.*');
    const photosIn = await hold('**/i/photos.*');
    await page.goto(origin + link);
    await page.waitForSelector('#app[data-preview] #results .row');
    const first = await look(page);
    assert.deepEqual(first.keys, want.keys.slice(0, first.keys.length), `${link}: the same recipes first`);
    assert.equal(first.keys.length, Math.min(24, want.keys.length));
    assert.equal(first.count, want.count, `${link}: the whole count`);
    assert.equal(first.tab, want.tab);
    assert.ok(await page.locator('#more').isHidden(), 'no "Show more" until the index is in');
    // Buttons wait for the index; nothing breaks when one is pressed.
    await page.locator('#results button.save').first().click();
    recipesIn();
    await page.waitForSelector('#app[data-state="ready"]');
    assert.equal(await page.evaluate(() => 'preview' in document.getElementById('app').dataset), false);
    const after = await look(page);
    assert.deepEqual(after.keys, want.keys, `${link}: the index draws the same page`);
    // The first page's photos stay put: no place is held for them, though the photos file isn't in.
    const waiting = await page.locator('#results li').evaluateAll((lis) => lis.slice(0, 24).filter((li) => li.querySelector('.photo-wait')).length);
    assert.equal(waiting, 0, `${link}: the same photos`);
    assert.equal(after.count, want.count);
    photosIn();
    await context.close();
  }
});

// 2026-12-11: on a slow first visit the recipes take seconds to arrive. A search made before
// then goes to the server (/api/search, which this static server doesn't have, so it is
// answered here), its answer is drawn as plain cards marked provisional, and the page's own
// search replaces them completely once the recipes are in.
const EARLY = {
  total: 2,
  recipes: [
    { name: 'Server Early Card One', url: 'https://example.com/one/', from: 'The Woks of Life', source: 'woks', key: 'woks:/one/', minutes: 30, cuisine: 'Chinese', image: 'https://example.com/one.jpg' },
    { name: 'Server Early Card Two', url: 'https://example.com/two/', from: 'Hot Thai Kitchen', source: 'htk', key: 'htk:/two/', minutes: null, cuisine: '', image: null },
  ],
};
/** A phone whose recipes wait until `release()`, and whose /api/search answers with `answer` (null: it fails). */
async function slowFirstVisit(answer = EARLY) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  // The early card's photo loads (one that fails gives way to the empty plate).
  await page.route('https://example.com/one.jpg', (route) => route.fulfill({ status: 200, contentType: 'image/png', body: readFileSync(join(dist, 'favicon-v5-96.png')) }));
  let release;
  const held = new Promise((done) => (release = done));
  await page.route('**/i/recipes.*', async (route) => {
    await held;
    await route.continue().catch(() => {});
  });
  const asked = [];
  await page.route('**/api/search**', (route) => {
    const r = route.request();
    asked.push({ method: r.method(), url: r.url(), body: r.postData() });
    return answer ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answer) }) : route.fulfill({ status: 500, body: '' });
  });
  return { context, page, asked, release: () => release() };
}

check('first visit: a search before the recipes load is answered by the server, then replaced by the page’s own', async () => {
  const { context, page, asked, release } = await slowFirstVisit();
  await page.goto(origin + '/');
  // Enter on an empty box sends nothing.
  await page.press('#q', 'Enter');
  await page.waitForTimeout(200);
  assert.equal(asked.length, 0);
  await page.fill('#q', 'mapo tofu');
  await page.press('#q', 'Enter');
  await page.waitForSelector('#results[data-provisional] .row');
  assert.equal(await page.evaluate(() => document.getElementById('app').dataset.state), 'loading');
  // Only the words, in the body of a POST, never in the address.
  assert.deepEqual(asked.map((a) => [a.method, new URL(a.url).search, JSON.parse(a.body)]), [['POST', '', { q: 'mapo tofu' }]]);
  assert.equal(await page.locator('#status').textContent(), '2 recipes.');
  const first = page.locator('#results .row').first();
  assert.equal(await first.locator('h3 a').getAttribute('href'), 'https://example.com/one/');
  assert.match(await first.locator('.meta').textContent(), /^30 minutes, Chinese, from The Woks of Life\.$/);
  assert.equal(await first.locator('.photo img').getAttribute('src'), 'https://example.com/one.jpg');
  assert.equal(await page.locator('#results .row').nth(1).locator('.no-photo').count(), 1);
  // Not dimmed like a list that is waiting.
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('results')).opacity), '1');

  release();
  await page.waitForSelector('#app[data-state="ready"]');
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(() => document.getElementById('results').hasAttribute('data-provisional')), false);
  assert.equal(await page.locator('#results').getByText('Server Early Card').count(), 0);
  assert.ok((await page.locator('#results .row').count()) > 0, 'the page’s own results');
  assert.match(await page.locator('#status').textContent(), /\d+ recipes/);
  assert.equal(await page.evaluate(() => new URLSearchParams(location.search).get('q')), 'mapo tofu');
  // Searches from here on stay in the browser.
  await searchFor(page, 'pad thai');
  assert.equal(asked.length, 1);
  await context.close();
});

check('first visit: a link to a search is answered early too, and a failed answer changes nothing', async () => {
  // "tofu" has no ready-made first page (scripts/quick-results.mjs), so the server answers it.
  const one = await slowFirstVisit();
  await one.page.goto(origin + '/?q=tofu');
  await one.page.waitForSelector('#results[data-provisional] .row');
  assert.deepEqual(one.asked.map((a) => JSON.parse(a.body)), [{ q: 'tofu' }]);
  one.release();
  await one.page.waitForSelector('#app[data-state="ready"]');
  await one.page.waitForTimeout(250);
  assert.equal(await one.page.locator('#results').getByText('Server Early Card').count(), 0);
  assert.ok((await one.page.locator('#results .row').count()) > 0);
  await one.context.close();

  // "mapo tofu" has a ready-made first page: it wins, and the server's answer never draws over it.
  const quick = await slowFirstVisit();
  await quick.page.goto(origin + '/?q=mapo+tofu');
  await quick.page.waitForSelector('#app[data-preview] #results .row');
  await quick.page.waitForTimeout(500);
  assert.equal(await quick.page.locator('#results').getByText('Server Early Card').count(), 0);
  assert.equal(await quick.page.evaluate(() => document.getElementById('results').hasAttribute('data-provisional')), false);
  quick.release();
  await quick.page.waitForSelector('#app[data-state="ready"]');
  await quick.context.close();

  const two = await slowFirstVisit(null);
  await two.page.goto(origin + '/');
  await two.page.fill('#q', 'mapo tofu');
  await two.page.press('#q', 'Enter');
  await two.page.waitForTimeout(500);
  assert.equal(two.asked.length, 1);
  assert.equal(await two.page.locator('#status').textContent(), 'Loading the recipes…');
  assert.equal(await two.page.locator('#results .row').count(), 0);
  two.release();
  await two.page.waitForSelector('#app[data-state="ready"]');
  await two.page.waitForTimeout(250);
  assert.ok((await two.page.locator('#results .row').count()) > 0);
  await two.context.close();
});
