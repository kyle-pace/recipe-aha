#!/usr/bin/env node
// The weekly crawl. For each recipe site in KitchenCatalog's recipe sources
// (vendor/kitchen-catalog/sources.json, read through lib/sources.mjs): check robots.txt,
// read the sitemap, fetch only pages that are new or changed (one at a time,
// a few seconds apart), and keep only what's needed to find a recipe.
// Newsletters (a source with a feed) are read from their RSS feed, one request each,
// and only posts that hold a recipe are kept. Video channels come from the YouTube Data API. Writes data/<id>.json,
// state/<id>.json and data/status.json.
//
//   node crawler/crawl.mjs [--sources woks,sk] [--limit 20] [--budget-minutes 300]
//                          [--delay-ms 4000] [--dry-run] [--no-videos] [--sample 2]

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { robotsForNames } from './lib/robots.mjs';
import { onSite, readSitemaps, samePage, shortSitemap, unlistedPages } from './lib/sitemap.mjs';
import { extractRecipe } from './lib/extract.mjs';
import { needsDate, DATE_REFETCH_LIMIT } from './lib/published.mjs';
import { parseFeed } from './lib/feed.mjs';
import { recipeFromPost } from './lib/post.mjs';
import { inLanguage } from './lib/language.mjs';
import { fetchChannelVideos } from './lib/youtube.mjs';
import { readSources } from './lib/sources.mjs';
import { afterRefusal, afterSuccess } from './lib/refusals.mjs';
import { outageNote } from './lib/outages.mjs';
import { allowedHosts, heldBack, heldBackNote } from '../scripts/photo-hosts.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// RecipeAhaBot since 2026-11-30 (it was FindishBot from 2026-11-16, and RecipeSearchBot before).
// Rules written for an old name still apply: a path has to be allowed for every name.
const BOT = 'RecipeAhaBot';
const OLD_NAMES = ['FindishBot', 'RecipeSearchBot'];
const UA = `Mozilla/5.0 (compatible; ${BOT}/0.1; +https://recipeaha.com/bot/)`;
const MIN_DELAY_MS = 3000;
const REFETCH_WITHOUT_LASTMOD_DAYS = 90;
const DROP_ALERT = 0.9; // alert when a source keeps fewer than 90% of last run's recipes

const args = parseArgs(process.argv.slice(2));
const started = Date.now();
const deadline = started + Number(args['budget-minutes'] || 300) * 60000;
const delayMs = Math.max(MIN_DELAY_MS, Number(args['delay-ms'] || 4000));
const limit = args.limit ? Number(args.limit) : Infinity;
const only = args.sources ? new Set(String(args.sources).split(',')) : null;
const dryRun = Boolean(args['dry-run']);
const today = new Date().toISOString().slice(0, 10);

const sources = readSources();
const previousStatus = await readJson(join(ROOT, 'data/status.json'), { sources: {} });
const status = { run: new Date().toISOString(), options: { limit: args.limit ? limit : null, delayMs }, sources: {}, alerts: [] };

const recipeJobs = (sources.recipes || [])
  .filter((s) => !only || only.has(s.id))
  .map((s) => (s.paused ? Promise.resolve({ id: s.id, name: s.name, result: 'paused', error: s.paused }) : s.feed ? crawlFeed(s) : crawlSite(s)).catch((err) => ({ id: s.id, name: s.name, result: 'error', error: err.message })));
const results = await Promise.all(recipeJobs);
for (const r of results) status.sources[r.id] = r;

if (!args['no-videos']) {
  for (const v of (sources.videos || []).filter((s) => !only || only.has(s.id))) {
    status.sources[v.id] = await crawlVideos(v).catch((err) => ({ id: v.id, name: v.name, result: 'error', error: err.message }));
  }
}

for (const [id, s] of Object.entries(status.sources)) {
  const before = previousStatus.sources?.[id]?.count;
  if (s.result === 'blocked') status.alerts.push(`${id}: blocked (${s.error})`);
  else if (s.result === 'error') {
    // A server that's down for a moment is a note the first time (crawler/lib/outages.mjs).
    const note = outageNote(s, previousStatus.sources?.[id]);
    if (note) s.note = note;
    else status.alerts.push(`${id}: failed (${s.error})`);
  }
  // What it had the run before, so the index build can refuse a sudden drop (scripts/index-floor.mjs).
  if (before != null) s.previous = before;
  if (before > 20 && s.count != null && s.count < before * DROP_ALERT) {
    status.alerts.push(`${id}: recipe count dropped from ${before} to ${s.count}`);
  }
  // Keep counts for sources that didn't run this time.
}
for (const [id, s] of Object.entries(previousStatus.sources || {})) {
  if (!status.sources[id]) status.sources[id] = { ...s, result: 'not run' };
}

if (!dryRun) await writeJson(join(ROOT, 'data/status.json'), status);
await report(status);

// ---------------------------------------------------------------------------

async function crawlSite(src) {
  const log = (msg) => console.log(`[${src.id}] ${msg}`);
  const host = new URL(src.site).host.replace(/^www\./, '');
  const out = { id: src.id, name: src.name, result: 'ok', fetched: 0, added: 0, updated: 0, removed: 0, noRecipe: 0, httpErrors: {} };

  // robots.txt: RFC 9309 says 4xx means "no rules", but a 401/403/429 on
  // robots.txt itself almost always means a firewall is turning us away.
  const robotsRes = await get(`${src.site}/robots.txt`).catch((err) => ({ status: 0, error: err.message }));
  if (robotsRes.status === 429) return { ...out, result: 'slowed', note: 'asked us to slow down (HTTP 429) on robots.txt, so nothing was read this run; it is tried again next run.' };
  if ([401, 403].includes(robotsRes.status)) return { ...out, result: 'blocked', error: `HTTP ${robotsRes.status} on robots.txt` };
  if (robotsRes.status === 0 || robotsRes.status >= 500) return { ...out, result: 'error', error: `robots.txt unreachable (${robotsRes.error || 'HTTP ' + robotsRes.status})` };
  const robots = robotsForNames(robotsRes.status === 200 ? robotsRes.text : '', [BOT, ...OLD_NAMES]);
  const sitemapUrl = new URL(src.sitemap, src.site).href;
  if (!robots.allowed('/') && !robots.allowed(sitemapUrl)) return { ...out, result: 'blocked', error: 'robots.txt disallows us' };
  // A site can ask for more time between requests (robots.txt Crawl-delay), and so can
  // the source list (crawl.delay_seconds) for a site that has told us we're too quick (HTTP 429).
  let pause = Math.max(delayMs, (robots.crawlDelay || 0) * 1000, (src.delay_seconds || 0) * 1000);

  const include = src.include ? new RegExp(src.include) : null;
  const entries = await readSitemaps(sitemapUrl, (u, o) => getOk(u, o), { include, log });
  const inSitemap = new Map();
  for (const e of entries) {
    const u = normalize(onSite(e.loc, src.mirror, src.site));
    if (u && sameSite(u, host)) inSitemap.set(u, e.lastmod);
  }
  log(`${inSitemap.size} pages in the sitemap`);
  out.sitemapPages = inSitemap.size;

  const dataPath = join(ROOT, `data/${src.id}.json`);
  const statePath = join(ROOT, `state/${src.id}.json`);
  const recipes = new Map((await readJson(dataPath, [])).map((r) => [r.u, r]));
  const state = await readJson(statePath, {});

  // A sitemap far shorter than what we know is read as broken this run, not as deleted posts.
  const short = shortSitemap({
    listed: inSitemap.size,
    // Recipes already found to be there although the sitemap leaves them out don't make it short.
    known: Object.entries(state).filter(([u, seen]) => !seen.q || inSitemap.has(u)).length,
    shortLastRun: previousStatus.sources?.[src.id]?.result === 'kept',
  });
  if (short) {
    log(short);
    return { ...out, result: 'kept', count: recipes.size, note: short };
  }

  // Pages no longer in the sitemap: forgotten when they held no recipe, and read once more
  // when they did, since a sitemap can leave out a page that is still there (lib/sitemap.mjs).
  const forget = (u) => {
    delete state[u];
    if (recipes.delete(u)) out.removed++;
  };
  for (const [u, seen] of Object.entries(state)) if (seen.q && inSitemap.has(u)) delete seen.q;
  const missing = unlistedPages({
    state,
    listed: inSitemap,
    hasRecipe: (u) => recipes.has(u),
    wanted: (u) => robots.allowed(u) && (!include || include.test(u)),
    daysSince,
  });
  missing.drop.forEach(forget);
  if (missing.check.length) log(`${missing.check.length} recipes the sitemap no longer lists; reading their pages before letting any go`);

  const todo = missing.check.map((u) => ({ u, lastmod: state[u].m, unlisted: true }));
  for (const [u, lastmod] of inSitemap) {
    if (!robots.allowed(u)) continue;
    const seen = state[u];
    if (!seen) todo.push({ u, lastmod });
    else if (lastmod && (!seen.m || lastmod > seen.m)) todo.push({ u, lastmod });
    else if (!lastmod && daysSince(seen.f) > REFETCH_WITHOUT_LASTMOD_DAYS) todo.push({ u, lastmod });
  }
  // Recipes found lately, before the crawler read publish dates, are read once more for theirs
  // (lib/published.mjs), so "New this week" doesn't miss what was published this week.
  const queued = new Set(todo.map((x) => x.u));
  const undated = [];
  for (const [u, recipe] of recipes) {
    const lastmod = inSitemap.get(u);
    if (!queued.has(u) && inSitemap.has(u) && robots.allowed(u) && needsDate(recipe, lastmod, today)) undated.push({ u, lastmod });
  }
  undated.sort((a, b) => String(b.lastmod || '').localeCompare(String(a.lastmod || '')));
  if (undated.length) log(`${undated.length} recent recipes without a publish date; reading up to ${DATE_REFETCH_LIMIT} again`);
  todo.push(...undated.slice(0, DATE_REFETCH_LIMIT));
  todo.sort((a, b) => String(b.lastmod || '').localeCompare(String(a.lastmod || '')));
  out.waiting = todo.length;
  log(`${todo.length} new or changed; fetching ${Math.min(todo.length, limit)}`);

  const refused = {};
  for (const { u, lastmod, unlisted } of todo.slice(0, limit)) {
    if (Date.now() > deadline) {
      log('time budget used up; the rest waits for the next run');
      out.stoppedEarly = true;
      break;
    }
    await sleep(pause);
    let res;
    try {
      res = await get(u);
    } catch (err) {
      out.httpErrors.network = (out.httpErrors.network || 0) + 1;
      continue;
    }
    out.fetched++;
    if (res.status !== 200) {
      out.httpErrors[res.status] = (out.httpErrors[res.status] || 0) + 1;
      if ([401, 403, 429].includes(res.status)) {
        const next = afterRefusal(refused, res.status, pause);
        if (next.stop === 'blocked') {
          out.result = 'blocked';
          out.error = `HTTP ${res.status} three times in a row`;
          break;
        }
        if (next.stop === 'slowed') {
          out.result = 'slowed';
          out.note = `asked us to slow down (HTTP 429) even at one page every ${pause / 1000} seconds, so this run stopped reading it; the rest waits for the next run. If it happens again, give it crawl.delay_seconds in KitchenCatalog.`;
          break;
        }
        if (next.pause !== pause) log(`HTTP 429: slowing to one page every ${next.pause / 1000} seconds`);
        pause = next.pause;
        if (next.wait) await sleep(next.wait);
      }
      if (res.status === 404 || res.status === 410) forget(u);
      continue;
    }
    afterSuccess(refused);
    if (unlisted && !samePage(u, res.url)) {
      forget(u); // the page now leads somewhere else
      continue;
    }
    if (!sameSite(res.url, host)) {
      state[u] = { m: lastmod, r: 0, f: today };
      continue;
    }
    // A site that mixes languages under the same paths (crawl.language): pages in another
    // language are passed over like pages with no recipe (lib/language.mjs).
    const wrongLanguage = src.language && !inLanguage(res.text, src.language);
    if (wrongLanguage) out.otherLanguage = (out.otherLanguage || 0) + 1;
    const recipe = wrongLanguage ? null : extractRecipe(res.text, u, { format: src.format, defaultCuisine: src.default_cuisine, nameSplit: src.name_split, today });
    if (recipe?.img && src.mirror) recipe.img = onSite(recipe.img, src.mirror, src.site);
    state[u] = { m: lastmod, r: recipe ? 1 : 0, f: today };
    if (!recipe) {
      out.noRecipe++;
      if (unlisted) forget(u);
      else recipes.delete(u);
      continue;
    }
    if (unlisted) {
      state[u].q = today; // still there, though the sitemap leaves it out
      out.unlisted = (out.unlisted || 0) + 1;
    }
    if (recipes.has(u)) out.updated++;
    else out.added++;
    // a: the day we first found it, kept across refetches, for "New this week".
    recipe.a = recipes.get(u)?.a || today;
    if (recipe.p) out.dated = (out.dated || 0) + 1;
    recipes.set(u, recipe);
  }

  if (args.sample) {
    const fresh = todo.slice(0, limit).map((x) => recipes.get(x.u)).filter(Boolean).slice(0, Number(args.sample) || 2);
    for (const r of fresh) log(`sample: ${JSON.stringify(r)}`);
  }
  out.count = recipes.size;
  out.waiting = Math.max(0, out.waiting - out.fetched);
  if (out.fetched >= 5 && out.fetched === out.noRecipe) {
    out.note = 'no recipe data found on any fetched page; check the reader or the include pattern';
  }
  if (!dryRun) {
    await writeJson(dataPath, [...recipes.values()].sort((a, b) => a.u.localeCompare(b.u)));
    await writeJson(statePath, Object.fromEntries(Object.entries(state).sort(([a], [b]) => a.localeCompare(b))));
  }
  log(`done: ${out.added} added, ${out.updated} updated, ${out.removed} removed, ${out.noRecipe} without a recipe, ${out.count} total`);
  return out;
}

// A newsletter or blog read through its RSS feed: one request per run for the newest
// posts. Post pages are never fetched. Each post is kept only if it holds a recipe
// (lib/post.mjs), and what we keep is the same as for a recipe site. A feed only
// lists recent posts, so recipes stay after their post leaves the feed.
async function crawlFeed(src) {
  const log = (msg) => console.log(`[${src.id}] ${msg}`);
  const out = { id: src.id, name: src.name, result: 'ok', fetched: 0, added: 0, updated: 0, removed: 0, noRecipe: 0, httpErrors: {} };
  const feedUrl = new URL(src.feed, src.site).href;

  const robotsRes = await get(`${src.site}/robots.txt`).catch((err) => ({ status: 0, error: err.message }));
  if (robotsRes.status === 429) return { ...out, result: 'slowed', note: 'asked us to slow down (HTTP 429) on robots.txt, so nothing was read this run; it is tried again next run.' };
  if ([401, 403].includes(robotsRes.status)) return { ...out, result: 'blocked', error: `HTTP ${robotsRes.status} on robots.txt` };
  if (robotsRes.status === 0 || robotsRes.status >= 500) return { ...out, result: 'error', error: `robots.txt unreachable (${robotsRes.error || 'HTTP ' + robotsRes.status})` };
  const robots = robotsForNames(robotsRes.status === 200 ? robotsRes.text : '', [BOT, ...OLD_NAMES]);
  if (!robots.allowed(feedUrl)) return { ...out, result: 'blocked', error: 'robots.txt disallows the feed' };

  await sleep(Math.max(delayMs, (robots.crawlDelay || 0) * 1000));
  const res = await get(feedUrl);
  out.fetched = 1;
  if (res.status === 429) return { ...out, result: 'slowed', note: 'asked us to slow down (HTTP 429) on the feed, so nothing was read this run; it is tried again next run.' };
  if ([401, 403].includes(res.status)) return { ...out, result: 'blocked', error: `HTTP ${res.status} on the feed` };
  if (res.status !== 200) return { ...out, result: 'error', error: `HTTP ${res.status} on the feed` };
  const posts = parseFeed(res.text).filter((p) => sameSite(p.link, new URL(src.site).host.replace(/^www\./, '')));
  out.feedPosts = posts.length;

  const dataPath = join(ROOT, `data/${src.id}.json`);
  const statePath = join(ROOT, `state/${src.id}.json`);
  const recipes = new Map((await readJson(dataPath, [])).map((r) => [r.u, r]));
  const state = await readJson(statePath, {});
  const fresh = [];
  for (const post of posts) {
    const recipe = recipeFromPost(post, { defaultCuisine: src.default_cuisine });
    state[post.link] = { m: post.date, r: recipe ? 1 : 0, f: today };
    if (!recipe) {
      out.noRecipe++;
      if (recipes.delete(post.link)) out.removed++; // the post was edited and the recipe is gone
      continue;
    }
    if (recipes.has(post.link)) out.updated++;
    else out.added++;
    recipe.a = recipes.get(post.link)?.a || today;
    // p: the feed's own date for the post (pubDate), for "New this week".
    recipe.p = post.date || '';
    if (recipe.p) out.dated = (out.dated || 0) + 1;
    recipes.set(post.link, recipe);
    fresh.push(recipe);
  }
  if (args.sample) for (const r of fresh.slice(0, Number(args.sample) || 2)) log(`sample: ${JSON.stringify(r)}`);
  out.count = recipes.size;
  out.waiting = 0;
  if (!dryRun) {
    await writeJson(dataPath, [...recipes.values()].sort((a, b) => a.u.localeCompare(b.u)));
    await writeJson(statePath, Object.fromEntries(Object.entries(state).sort(([a], [b]) => a.localeCompare(b))));
  }
  log(`done: ${posts.length} posts in the feed, ${out.added} new recipes, ${out.updated} updated, ${out.noRecipe} posts without a recipe, ${out.count} total`);
  return out;
}

async function crawlVideos(src) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return { id: src.id, name: src.name, result: 'skipped', error: 'no YOUTUBE_API_KEY secret yet' };
  const videos = await fetchChannelVideos(src.channel, key);
  if (!dryRun) await writeJson(join(ROOT, `data/${src.id}.json`), videos);
  console.log(`[${src.id}] ${videos.length} public videos`);
  return { id: src.id, name: src.name, result: 'ok', count: videos.length };
}

// ---- HTTP

async function get(url, { binary = false } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' },
        redirect: 'follow',
        signal: AbortSignal.timeout(30000),
      });
      if (res.status >= 500 && attempt === 0) {
        await sleep(10000);
        continue;
      }
      const body = binary ? Buffer.from(await res.arrayBuffer()) : await res.text();
      return { status: res.status, url: res.url, text: body };
    } catch (err) {
      if (attempt === 0) {
        await sleep(10000);
        continue;
      }
      throw err;
    }
  }
}

async function getOk(url, opts) {
  await sleep(delayMs);
  const res = await get(url, opts);
  if (res.status !== 200) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text;
}

// ---- Helpers

function normalize(u) {
  try {
    const x = new URL(u);
    x.hash = '';
    return x.href;
  } catch {
    return null;
  }
}

function sameSite(u, host) {
  try {
    return new URL(u).host.replace(/^www\./, '') === host;
  } catch {
    return false;
  }
}

function daysSince(date) {
  return date ? (Date.now() - Date.parse(date)) / 86400000 : Infinity;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function readJson(path, fallback) {
  if (!existsSync(path)) return fallback;
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch {
    return fallback;
  }
}

async function writeJson(path, value) {
  await mkdir(dirname(path), { recursive: true });
  // One record per line keeps Git diffs readable.
  let text;
  if (Array.isArray(value)) text = '[\n' + value.map((v) => JSON.stringify(v)).join(',\n') + '\n]\n';
  else if (path.includes('/state/')) {
    text = '{\n' + Object.entries(value).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n';
  } else text = JSON.stringify(value, null, 1) + '\n';
  await writeFile(path, text);
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next != null && !next.startsWith('--')) {
      out[key] = next;
      i++;
    } else out[key] = true;
  }
  return out;
}

// A note when sites that ran now have photos on a host the site can't load from yet.
async function photoNote(s) {
  const allowed = allowedHosts();
  const imgs = [];
  for (const id of Object.keys(s.sources)) {
    const path = join(ROOT, `data/${id}.json`);
    if (!existsSync(path)) continue;
    const rows = JSON.parse(await readFile(path, 'utf8'));
    if (Array.isArray(rows)) for (const r of rows) if (r && r.img) imgs.push(r.img);
  }
  const note = heldBackNote(heldBack(imgs, allowed));
  return note ? [`- ${note}`] : [];
}

async function report(s) {
  const rows = Object.values(s.sources).map((x) =>
    `| ${x.name || x.id} | ${x.result}${x.error ? ` (${x.error})` : ''} | ${x.count ?? ''} | ${x.fetched ?? ''} | ${x.added ?? ''} | ${x.noRecipe ?? ''} | ${x.waiting ?? ''} | ${Object.entries(x.httpErrors || {}).map(([k, v]) => `${k}×${v}`).join(' ')} |`,
  );
  const md = [
    `## Crawl ${s.run.slice(0, 16).replace('T', ' ')} UTC${dryRun ? ' (dry run)' : ''}`,
    '',
    '| Source | Result | Recipes | Fetched | Added | No recipe | Still waiting | HTTP errors |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
    ...rows,
    '',
    s.alerts.length ? `**Alerts:**\n${s.alerts.map((a) => `- ${a}`).join('\n')}` : 'No alerts.',
    ...Object.values(s.sources).filter((x) => x.note).map((x) => `- ${x.id}: ${x.note}`),
    ...(await photoNote(s)),
    '',
  ].join('\n');
  console.log('\n' + md);
  if (process.env.GITHUB_STEP_SUMMARY) await writeFile(process.env.GITHUB_STEP_SUMMARY, md, { flag: 'a' });
}
