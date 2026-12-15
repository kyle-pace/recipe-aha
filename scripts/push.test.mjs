import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { weekByCook, weeklyMessage } from './push/weekly.mjs';
import { handMessage, send } from './push/fcm.mjs';

// The shape of index.json, cut down: sources, recipes (row[0] is the source), fresh, videos.
const index = {
  built: '2026-12-14',
  crawled: '2026-12-14',
  sources: [{ id: 'maangchi', name: 'Maangchi' }, { id: 'woks', name: 'The Woks of Life' }, { id: 'quiet', name: 'Quiet Cook' }],
  recipes: [[0, 'Kimchi'], [0, 'Japchae'], [1, 'Mapo tofu'], [2, 'Old soup']],
  fresh: [0, 1, 2],
  videos: {
    sources: [{ id: 'maangchi-yt', name: 'Maangchi', site: 'maangchi' }, { id: 'kenji-yt', name: 'Kenji', site: '' }],
    rows: [
      [0, 'Kimchi stew', 'a', '2026-12-10'],
      [1, 'Eggs', 'b', '2026-12-12'],
      [1, 'Older', 'c', '2026-11-01'],
    ],
  },
};

test('counts each cook’s new recipes and videos, a channel with a site under its site', () => {
  assert.deepEqual(weekByCook(index), [
    { id: 'maangchi', name: 'Maangchi', recipes: 2, videos: 1 },
    { id: 'kenji-yt', name: 'Kenji', recipes: 0, videos: 1 },
    { id: 'woks', name: 'The Woks of Life', recipes: 1, videos: 0 },
  ]);
});

test('one message to the weekly topic, readable without the phone’s rewrite', () => {
  const m = weeklyMessage(index);
  assert.equal(m.topic, 'weekly');
  assert.equal(m.notification.body, '3 new recipes and 2 new videos this week from 3 cooks.');
  assert.equal(m.data.kind, 'weekly');
  assert.equal(m.data.message_id, 'weekly-2026-12-14');
  assert.equal(m.apns.payload.aps['mutable-content'], 1);
  // FCM data values must all be strings
  for (const v of Object.values(m.data)) assert.equal(typeof v, 'string');
  assert.deepEqual(JSON.parse(m.data.cooks)[0], { id: 'maangchi', name: 'Maangchi', recipes: 2, videos: 1 });
});

test('nothing new means nothing sent', () => {
  assert.equal(weeklyMessage({ ...index, fresh: [], videos: { sources: [], rows: [] } }), null);
});

test('a broken index sends nothing rather than throwing', () => {
  assert.equal(weeklyMessage({}), null);
  assert.equal(weeklyMessage({ crawled: '2026-12-14', fresh: [99, 'x'], recipes: [null], videos: { rows: [null, 'x', [5]] } }), null);
});

test('the cook list stays far under APNs’ 4 KB', () => {
  const many = { ...index, sources: [], recipes: [], fresh: [] };
  for (let i = 0; i < 400; i++) {
    many.sources.push({ id: `cook-${i}`, name: `A Cook With A Long Name Number ${i}` });
    many.recipes.push([i, 'Dish']);
    many.fresh.push(i);
  }
  const m = weeklyMessage(many);
  assert.ok(Buffer.byteLength(JSON.stringify(m)) < 3800);
  assert.match(m.notification.body, /^400 new recipes/);
});

test('a hand-written message checks its kind and what a tap opens', () => {
  const m = handMessage({ kind: 'new-cooks', title: 'New cooks', body: 'Six cooks from West Africa.', open: 'creators', today: new Date('2026-12-13T20:00:00Z') });
  assert.equal(m.topic, 'new-cooks');
  assert.equal(m.data.message_id, '2026-12-13-new-cooks');
  assert.equal(handMessage({ kind: 'news', title: 'T', body: 'B', test: true }).topic, 'test');
  assert.throws(() => handMessage({ kind: 'weekly', title: 'T', body: 'B' }));
  assert.throws(() => handMessage({ kind: 'news', title: '', body: 'B' }));
  assert.throws(() => handMessage({ kind: 'news', title: 'T', body: 'B', open: 'https://example.com' }));
});

test('send refuses a topic the app doesn’t have and reports FCM’s error', async () => {
  await assert.rejects(send({ topic: 'everyone' }, { token: 't', project: 'p' }));
  const fake = async () => ({ ok: false, status: 403, text: async () => 'denied' });
  await assert.rejects(send({ topic: 'test' }, { token: 't', project: 'p', fetchImpl: fake }), /403/);
  const ok = async (url, init) => {
    assert.match(url, /projects\/p\/messages:send$/);
    assert.equal(JSON.parse(init.body).message.topic, 'test');
    return { ok: true, text: async () => '{"name":"projects/p/messages/1"}' };
  };
  assert.equal(await send({ topic: 'test' }, { token: 't', project: 'p', fetchImpl: ok }), 'projects/p/messages/1');
});

// The real index, when a build has made one: the message is well formed.
test('the real index makes a message that fits', { skip: !existsSync('public/index.json') }, () => {
  const real = JSON.parse(readFileSync('public/index.json', 'utf8'));
  const m = weeklyMessage(real);
  if (!m) return;
  assert.ok(Buffer.byteLength(JSON.stringify(m)) < 3800);
  assert.ok(JSON.parse(m.data.cooks).every((c) => c.id && c.name));
});
