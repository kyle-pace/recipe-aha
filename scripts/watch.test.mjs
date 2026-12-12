import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { buildWatch, cleanTitle, notCooking, HIDE, PER_CHANNEL, channelUrl } from './watch.mjs';

test('cooking videos pass; trailers, vlogs, Q&As, podcasts, promos and greetings do not', () => {
  for (const t of ['How to Make Any Thai Curry Like A Pro', 'Restaurant Quality Mapo Tofu!', 'Multipurpose Onion Chutney | Travel Friendly', 'How to Make the Best Greek Tsoureki Easter Bread (all of your questions answered!)', 'The Easiest Noodle Soup You\'ll Ever Make'])
    assert.equal(notCooking(t), '', t);
  const out = {
    "Pati's Mexican Table Season 15: Coahuila - Official Trailer": 'trailer',
    'PanAmericana Season 2 Premiere': 'premiere',
    'PanAmericana S2E3: Arizona (Sneak Peek)': 'preview',
    'Foods of La Frontera Drops in 1 Week!': 'preview',
    'Thailand Vlog: Seafood Feast @ Laem Charoen Seafood': 'vlog',
    'LIVE Q&A - Holiday Cooking Questions!': 'Q&A',
    'Things Bakers Know: the King Arthur Baking Podcast': 'podcast',
    'Just One Cookbook Live Stream': 'livestream',
    '🔴 LIVE Royal Thai Cooking Demo': 'livestream',
    'Our Free 2026 Festive French recipe eBook is here #freebies': 'promo',
    'Happy Father’s Day from Jacques!': 'greeting',
    'Fungal Gourmet: The Reload | Behind the Scenes': 'behind the scenes',
    'Quick chat and channel update': 'channel news',
  };
  for (const [t, why] of Object.entries(out)) assert.equal(notCooking(t), why, t);
});

test('hand lists win over the rules', () => {
  assert.equal(notCooking('The Oldest Winery in The Americas', [...HIDE][0]), 'hidden by hand');
});

test("Shorts lose their hashtags but keep their words", () => {
  assert.equal(cleanTitle('Japanese Kabocha Gratin 🎃 Creamy, Cheesy &amp; Cozy! #shorts'), 'Japanese Kabocha Gratin 🎃 Creamy, Cheesy &amp; Cozy!');
  assert.equal(cleanTitle('The most used herb in French  cuisine #frenchcooking #parsley'), 'The most used herb in French cuisine');
  assert.equal(cleanTitle('#shorts'), '#shorts');
  assert.equal(cleanTitle('Better than Takeout General Tso\'s Chicken!'), "Better than Takeout General Tso's Chicken!");
});

test('watch.json keeps each channel\'s newest cooking uploads, Shorts apart, newest first', () => {
  const rows = {
    a: [
      { id: 'aaaaaaaaaa1', n: 'Mapo Tofu', p: '2026-11-01' },
      { id: 'aaaaaaaaaa2', n: 'Season 2 Official Trailer', p: '2026-11-05' },
      { id: 'aaaaaaaaaa3', n: 'Quick tip #shorts', p: '2026-11-03', sh: 1 },
      { id: 'bad', n: 'broken row' },
      null,
    ],
    b: [{ id: 'bbbbbbbbbb1', n: 'Laab', p: '2026-11-04' }],
  };
  const w = buildWatch([{ id: 'a', name: 'A', creator: 'a-site', cuisine: 'Chinese' }, { id: 'b', name: 'B' }], (id) => rows[id], { built: '2026-12-03' });
  assert.equal(w.version, 1);
  assert.deepEqual(w.channels, [{ id: 'a', name: 'A', creator: 'a-site', cuisine: 'Chinese' }, { id: 'b', name: 'B', creator: 'b' }]);
  assert.deepEqual(w.videos.map((v) => v[2]), ['bbbbbbbbbb1', 'aaaaaaaaaa1']);
  assert.deepEqual(w.shorts, [[0, 'Quick tip', 'aaaaaaaaaa3', '2026-11-03']]);
  assert.deepEqual(w.left, { trailer: 1 });
});

test("a channel's YouTube address rides along for the Shorts viewer, and nothing else does", () => {
  const w = buildWatch(
    [
      { id: 'a', name: 'A', url: 'https://www.youtube.com/@Thewoksoflife1' },
      { id: 'b', name: 'B', url: 'javascript:alert(1)' },
      { id: 'c', name: 'C', url: 'https://example.com/@c' },
    ],
    () => [],
  );
  assert.deepEqual(w.channels.map((c) => c.url), ['https://www.youtube.com/@Thewoksoflife1', undefined, undefined]);
  assert.equal(channelUrl('https://youtube.com/channel/UC123'), 'https://youtube.com/channel/UC123');
  assert.equal(channelUrl('https://www.youtube.com/@a"onclick=x'), '');
});

test('a channel is capped at its newest few', () => {
  const many = Array.from({ length: 40 }, (_, i) => ({ id: `v${String(i).padStart(10, '0')}`, n: `Dish ${i}`, p: `2026-01-${String((i % 28) + 1).padStart(2, '0')}` }));
  const w = buildWatch([{ id: 'a', name: 'A' }], () => many);
  assert.equal(w.videos.length, PER_CHANNEL.videos);
});

test('on the real data, Watch leaves out a small share and keeps every channel', { skip: !existsSync('data/htk-yt.json') }, () => {
  const ids = ['htk-yt', 'patijinich-yt', 'kingarthur-yt'];
  const w = buildWatch(ids.map((id) => ({ id, name: id })), (id) => JSON.parse(readFileSync(`data/${id}.json`, 'utf8')));
  for (let ci = 0; ci < ids.length; ci++) assert.ok(w.videos.some((v) => v[0] === ci), ids[ci]);
  for (const v of w.videos) assert.equal(notCooking(v[1], v[2]), '');
});

import { buildCatalog, videoCuisine, specialistCuisine } from './watch.mjs';
import { cuisineInTitle } from './cuisine.mjs';
import { TOPICS, THEMES, inTopic, topicsOf, inSeason, plain, themeFor, weekOf } from '../src/lib/watch-topics.mjs';

test('the full list keeps every cooking video and Short once, newest first, and skips bad rows', () => {
  const rows = {
    a: [
      { id: 'aaaaaaaaaaa', n: 'Old Mapo Tofu', p: '2024-01-01' },
      { id: 'bbbbbbbbbbb', n: 'New Dumplings #shorts', p: '2026-12-01', sh: 1 },
      { id: 'ccccccccccc', n: 'Official Trailer', p: '2026-11-30' },
      { id: 'short', n: 'Bad id', p: '2026-11-30' },
      null,
      { id: 'ddddddddddd', p: '2026-11-30' },
    ],
    b: [{ id: 'aaaaaaaaaaa', n: 'Old Mapo Tofu again', p: '2025-01-01' }],
  };
  const c = buildCatalog([{ id: 'a', name: 'A', creator: 'a-site', cuisine: 'Chinese' }, { id: 'b', name: 'B' }], (id) => rows[id], { built: '2026-12-03' });
  assert.deepEqual(c.rows, [
    [0, 'New Dumplings', 'bbbbbbbbbbb', '2026-12-01', 1, 0],
    [0, 'Old Mapo Tofu', 'aaaaaaaaaaa', '2024-01-01', 0, 0],
  ]);
  assert.deepEqual(c.cuisines, ['Chinese']);
  assert.deepEqual(c.left, { trailer: 1 });
  assert.equal(c.channels[1].creator, 'b');
});

test('topics match whole words, with their exceptions', () => {
  assert.ok(inTopic('dumplings', 'Our Secrets for JUICY Pork Dumplings!'));
  assert.ok(inTopic('noodles', 'Phở Bò at Home'), 'accents off');
  assert.ok(!inTopic('pastry', 'A piece of cake'), '"pie" is not "piece"');
  assert.ok(!inTopic('pastry', 'Classic Shepherd’s Pie'));
  assert.ok(!inTopic('eggs', 'Miso Eggplant'));
  assert.ok(!inTopic('cakes', 'Fluffy Japanese Pancakes'));
  assert.ok(inTopic('breakfast', 'Fluffy Japanese Pancakes'));
  assert.ok(!inTopic('nope', 'anything'));
  assert.deepEqual(topicsOf('Shrimp Wonton Soup'), ['dumplings', 'soup', 'seafood']);
  assert.equal(plain('Crème Brûlée’s'), "creme brulee's");
  assert.ok(new Set(TOPICS.map((t) => t.id)).size === TOPICS.length, 'ids are unique');
});

test('a seasonal topic shows only in its months', () => {
  const holiday = TOPICS.find((t) => t.id === 'holiday');
  assert.ok(inSeason(holiday, '2026-12-03'));
  assert.ok(!inSeason(holiday, '2026-07-03'));
  assert.ok(inSeason(TOPICS[0], '2026-07-03'));
});

test('a very long title is checked quickly against every topic', () => {
  const long = 'a '.repeat(5000) + '!'.repeat(5000);
  const t0 = performance.now();
  topicsOf(long);
  assert.ok(performance.now() - t0 < 200);
});

test("a video's cuisine is the one its title names, else its channel's only for a specialist cook", () => {
  assert.equal(cuisineInTitle('How to Make Korean Fried Chicken at Home'), 'Korean');
  assert.equal(cuisineInTitle('Stir-Fried Chinese Broccoli'), '', 'an ingredient, not a cuisine');
  assert.equal(cuisineInTitle('The Best Pad Thai'), 'Thai');
  assert.equal(cuisineInTitle('Bibimbap for One'), 'Korean');
  assert.equal(videoCuisine('Smoked Brisket Tacos', ''), '', 'no cuisine named, no specialist channel');
  assert.equal(videoCuisine('Chocolate Zucchini Cake - Hot Thai Kitchen!', 'Thai', 'Hot Thai Kitchen'), 'Thai', 'the channel, not its signature');
  assert.equal(videoCuisine('Filipino Chicken Adobo - Hot Thai Kitchen!', 'Thai', 'Hot Thai Kitchen'), 'Filipino');
  // Where a cook lives isn't what they cook (Kyle, 2026-12-04: Matty Matheson isn't "Canadian").
  assert.equal(specialistCuisine('Canadian'), '');
  assert.equal(specialistCuisine('American', new Map([['American', 900]])), 'American', 'a site that labels nearly everything American is');
  assert.equal(specialistCuisine('Korean'), 'Korean');
  assert.equal(specialistCuisine('Chinese', new Map([['Chinese', 61], ['American', 11], ['', 400]])), 'Chinese');
  assert.equal(specialistCuisine('Indian', new Map([['Indian', 56], ['South Indian', 21], ['American', 23]])), 'Indian', 'a kind counts for its parent');
  assert.equal(specialistCuisine('Mediterranean', new Map([['Mediterranean', 32], ['American', 24], ['Italian', 44]])), '');
});

test('rice noodles are not rice, but a title that also says rice on its own is', () => {
  assert.ok(!inTopic('rice', 'Beef Rice Noodles'));
  assert.ok(!inTopic('rice', 'Spicy Rice Cakes (Tteokbokki)'));
  assert.ok(inTopic('rice', 'Rice Cooker Lazy Chicken Curry & Rice'));
  assert.ok(!inTopic('seafood', 'Fish Sauce Wings'));
  assert.ok(!inTopic('curry', 'moong dal chakli recipe'));
});

test('one theme a week, from the ones in season, each with real topics', () => {
  const ids = new Set(TOPICS.map((t) => t.id));
  for (const th of THEMES) for (const id of th.topics) assert.ok(ids.has(id), `${th.id}: ${id}`);
  assert.equal(weekOf('2026-12-04'), 49);
  assert.equal(weekOf('2027-01-01'), 53);
  const dec = themeFor('2026-12-04');
  assert.ok(dec && inSeason(dec, '2026-12-04'));
  assert.equal(themeFor('2026-12-05').id, dec.id, 'the same all week');
  assert.ok(themeFor('2026-07-10').id !== 'holiday-baking');
});

test('videos can name more cuisines than recipes do (2026-12-11)', () => {
  assert.equal(videoCuisine('Moroccan Chicken Tagine'), 'Moroccan');
  assert.equal(videoCuisine('Easy Persian Jeweled Rice'), 'Persian');
  assert.equal(videoCuisine('Pickled Persian Cucumbers'), '', 'an ingredient, not a cuisine');
  assert.equal(cuisineInTitle('Moroccan Chicken Tagine'), '', 'recipes keep the shorter list');
});
