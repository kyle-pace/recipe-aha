// The app page's screens and its switch (src/lib/app-page.mjs, src/pages/app.astro).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { APP, SHOTS, SHOT_WIDTH, appStoreUrl } from './app-page.mjs';

const pub = new URL('../../public/app/', import.meta.url);

test('every screen in SHOTS has its picture, and no picture is over the 200 KB budget', () => {
  const made = JSON.parse(readFileSync(new URL('shots/shots.json', pub), 'utf8')).shots;
  for (const s of SHOTS) {
    assert.ok(made[s.id], `${s.id} isn't in shots.json: run node scripts/app-shots.mjs`);
    const file = new URL(`shots/${made[s.id].file}`, pub);
    assert.ok(existsSync(file), `${made[s.id].file} is missing`);
    assert.ok(statSync(file).size < 200 * 1024, `${made[s.id].file} is over 200 KB`);
    assert.equal(made[s.id].width, SHOT_WIDTH);
    assert.ok(s.headline && s.alt, `${s.id} needs a headline and alt text`);
  }
});

test('the App Store badge is in place before the page goes live', () => {
  if (APP.live) assert.ok(existsSync(new URL('app-store-badge.svg', pub)), "public/app/app-store-badge.svg: add Apple's badge before turning APP.live on");
  assert.match(APP.storeId, /^\d+$/);
  assert.equal(appStoreUrl('123'), 'https://apps.apple.com/app/id123');
});
