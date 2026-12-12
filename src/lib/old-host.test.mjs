// findish.now forwards to recipeaha.com, except what older apps and assistants call.
import test from 'node:test';
import assert from 'node:assert/strict';
import { forwardFor } from './old-host.mjs';

const old = (pathname, more = {}) => forwardFor({ host: 'findish.now', pathname, ...more });

test('pages on the old address forward for good, keeping the path and the search', () => {
  assert.deepEqual(old('/'), { status: 301, location: 'https://recipeaha.com/' });
  assert.deepEqual(old('/with/tofu/', { search: '?x=1' }), { status: 301, location: 'https://recipeaha.com/with/tofu/?x=1' });
  assert.deepEqual(old('/', { search: '?q=mapo+tofu' }), { status: 301, location: 'https://recipeaha.com/?q=mapo+tofu' });
  assert.equal(forwardFor({ host: 'WWW.findish.now', pathname: '/about/' })?.location, 'https://recipeaha.com/about/');
  assert.equal(old('/sitemap.xml')?.status, 301);
  assert.equal(old('/robots.txt')?.status, 301);
});

test('the new address, and any other host, is answered here', () => {
  for (const host of ['recipeaha.com', 'www.recipeaha.com', 'localhost', 'findish.now.example.com', '']) {
    assert.equal(forwardFor({ host, pathname: '/' }), null, host);
  }
});

test('what assistants and older apps call is answered in place', () => {
  for (const p of ['/mcp', '/api/with', '/api/chat', '/api/search', '/index.json', '/discover.json', '/discover/keys.json', '/i/recipes.abc.json', '/explore/app/data/web/daily.json', '/explore/links.json']) {
    assert.equal(old(p), null, p);
    assert.equal(old(p, { method: 'POST' }), null, p);
  }
  // Near misses are pages like any other.
  assert.equal(old('/mcp/')?.status, 301);
  assert.equal(old('/apiary/')?.status, 301);
});

test('another method keeps its body with a 308', () => {
  assert.deepEqual(old('/recipe-search/mcp', { method: 'POST' }), { status: 308, location: 'https://recipeaha.com/recipe-search/mcp' });
});

test("Google's verification check sees the old home page itself", () => {
  assert.equal(old('/', { userAgent: 'Mozilla/5.0 (compatible; Google-Site-Verification/1.0)' }), null);
  assert.equal(old('/', { userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' })?.status, 301);
});
