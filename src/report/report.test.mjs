// Checks for "Report a problem": what the endpoint accepts and the ticket it writes
// (report.mjs), and how it talks to Jira (jira.mjs) against a pretend Jira.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readReport, summaryFor, descriptionFor, cleanSearch, cleanPage, cleanEmail, MAX_NOTE, KINDS, REQUEST_TYPES, LABELS, searchWords } from './report.mjs';
import { fileRequest, JIRA, forgetTypes } from './jira.mjs';

test('a report from the search page is read and tidied', () => {
  const { report } = readReport({
    kind: 'wrong',
    note: '  Not a dumpling at all\u0007 ',
    search: '?q=vegetarian+dumplings&diet=vegetarian&utm_source=x&evil=1',
    recipe: { key: 'woks|/apple-dumplings/', name: 'Apple Dumplings', link: 'https://thewoksoflife.com/apple-dumplings/', source: 'The Woks of Life' },
    page: '/?q=secret#list=abc',
  });
  assert.equal(report.note, 'Not a dumpling at all');
  assert.equal(report.search, 'q=vegetarian+dumplings&diet=vegetarian');
  assert.equal(report.page, '/');
  assert.equal(report.recipe.name, 'Apple Dumplings');
  assert.equal(report.app, null);
});

test('bad reports are turned away, and the hidden field marks a bot', () => {
  assert.equal(readReport(null).status, 400);
  assert.equal(readReport([]).status, 400);
  assert.equal(readReport({ kind: 'spam' }).status, 400);
  assert.equal(readReport({ kind: 'other' }).status, 400, '"something else" needs words or something attached');
  assert.ok(readReport({ kind: 'other', note: 'The font is tiny' }).report);
  assert.deepEqual(readReport({ kind: 'wrong', website: 'http://spam' }), { bot: true });
});

test('a note is cut at its limit, and links and pages must be safe', () => {
  const { report } = readReport({ kind: 'other', note: 'x'.repeat(5000), recipe: { link: 'javascript:alert(1)' } });
  assert.equal(report.note.length, MAX_NOTE);
  assert.equal(report.recipe.link, '');
  assert.equal(cleanPage('https://evil.example/'), '');
  assert.equal(cleanPage('//evil.example/'), '');
  assert.equal(cleanPage('/watch/shorts/?q=x'), '/watch/shorts/');
  assert.equal(cleanSearch('q=a&nope=b'), 'q=a');
});

test('emails are kept only when they look like one', () => {
  assert.equal(cleanEmail(' Cook@Example.com '), 'cook@example.com');
  assert.equal(cleanEmail('not an email'), '');
  assert.equal(cleanEmail('a@b'), '');
  assert.equal(cleanEmail('a<b>@c.com'), '');
});

test('the summary names what was wrong and where, in one short line', () => {
  const recipe = readReport({ kind: 'wrong', recipe: { name: 'Apple Dumplings' }, search: 'q=dumplings' }).report;
  assert.equal(summaryFor(recipe), 'Wrong result: Apple Dumplings (Website)');
  const search = readReport({ kind: 'missing', search: 'q=mapo+tofu&cuisine=Chinese', app: { version: '1.2' } }).report;
  assert.equal(summaryFor(search), 'Suggestion: “mapo tofu”, cuisine Chinese (App)');
  const long = readReport({ kind: 'other', note: 'word '.repeat(100) }).report;
  assert.ok(summaryFor(long).length <= 120);
  assert.ok(!summaryFor(long).includes('\n'));
});

test('the details carry the note, the context and who to reply to', () => {
  const r = readReport({
    kind: 'broken',
    note: 'Photo is blank',
    email: 'cook@example.com',
    recipe: { key: 'woks|/x/', name: 'X', link: 'https://thewoksoflife.com/x/', source: 'The Woks of Life' },
    search: 'q=x',
    app: { version: '1.2', build: '40', device: 'iPhone16,1', os: 'iOS 26.1' },
  }).report;
  const d = descriptionFor(r, { today: '2026-12-12' });
  assert.match(d, /Photo is blank/);
  assert.match(d, /Link: https:\/\/thewoksoflife\.com\/x\//);
  assert.match(d, /Open it: https:\/\/recipeaha\.com\/\?q=x/);
  assert.match(d, /From: the app 1\.2 \(40\) on iPhone16,1, iOS 26\.1/);
  assert.match(d, /Reply to: cook@example\.com/);
  const quiet = descriptionFor(readReport({ kind: 'other', note: 'hi' }).report, { today: '2026-12-12' });
  assert.match(quiet, /No email given/);
  assert.match(quiet, /From: the website/);
});

// A pretend Jira that records each call and answers from a table.
function pretendJira(answers) {
  const calls = [];
  const fetcher = async (url, init) => {
    const path = url.replace(JIRA.site, '');
    calls.push({ path, method: init.method, body: init.body ? JSON.parse(init.body) : null, headers: init.headers });
    const [status, data] = answers(path, init) ?? [404, {}];
    return new Response(status === 204 ? null : JSON.stringify(data), { status });
  };
  return { calls, fetcher };
}

test('a report with no email is raised by the account, with basic auth', async () => {
  const { calls, fetcher } = pretendJira((p) => (p === '/rest/servicedeskapi/request' ? [201, { issueKey: 'AHA-1' }] : null));
  const res = await fileRequest({ summary: 's', description: 'd' }, { email: 'kyle@example.com', token: 't', fetcher });
  assert.deepEqual(res, { ok: true, key: 'AHA-1' });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].body, { serviceDeskId: '1', requestTypeId: '1', requestFieldValues: { summary: 's', description: 'd' } });
  assert.equal(calls[0].headers.authorization, `Basic ${btoa('kyle@example.com:t')}`);
});

test('with an email, the reporter becomes a customer and the request is raised for them', async () => {
  const { calls, fetcher } = pretendJira((p) => {
    if (p === '/rest/servicedeskapi/customer') return [201, { accountId: 'acc-1' }];
    if (p === '/rest/servicedeskapi/servicedesk/1/customer') return [204, {}];
    if (p === '/rest/servicedeskapi/request') return [201, { issueKey: 'AHA-2' }];
  });
  const res = await fileRequest({ summary: 's', description: 'd', email: 'cook@example.com' }, { email: 'k', token: 't', fetcher });
  assert.equal(res.key, 'AHA-2');
  assert.equal(calls.at(-1).body.raiseOnBehalfOf, 'acc-1');
});

test('a customer who already exists is found instead', async () => {
  const { calls, fetcher } = pretendJira((p) => {
    if (p === '/rest/servicedeskapi/customer') return [400, { errorMessage: 'exists' }];
    if (p.startsWith('/rest/servicedeskapi/servicedesk/1/customer?')) return [200, { values: [{ accountId: 'acc-9', emailAddress: 'Cook@Example.com' }] }];
    if (p === '/rest/servicedeskapi/request') return [201, { issueKey: 'AHA-3' }];
  });
  const res = await fileRequest({ summary: 's', description: 'd', email: 'cook@example.com' }, { email: 'k', token: 't', fetcher });
  assert.equal(res.key, 'AHA-3');
  assert.equal(calls.at(-1).body.raiseOnBehalfOf, 'acc-9');
});

test('if raising it for the customer fails, it is raised by the account instead', async () => {
  const { calls, fetcher } = pretendJira((p, init) => {
    if (p === '/rest/servicedeskapi/customer') return [201, { accountId: 'acc-1' }];
    if (p === '/rest/servicedeskapi/servicedesk/1/customer') return [204, {}];
    if (p === '/rest/servicedeskapi/request') return JSON.parse(init.body).raiseOnBehalfOf ? [400, {}] : [201, { issueKey: 'AHA-4' }];
  });
  const res = await fileRequest({ summary: 's', description: 'd', email: 'cook@example.com' }, { email: 'k', token: 't', fetcher });
  assert.equal(res.key, 'AHA-4');
  assert.equal(calls.at(-1).body.raiseOnBehalfOf, undefined);
});

test('failures come back as short reasons', async () => {
  const denied = pretendJira(() => [401, {}]);
  assert.deepEqual(await fileRequest({ summary: 's', description: 'd' }, { email: 'k', token: 't', fetcher: denied.fetcher }), { ok: false, reason: 'http_401' });
  const down = async () => {
    throw new TypeError('fetch failed');
  };
  assert.deepEqual(await fileRequest({ summary: 's', description: 'd' }, { email: 'k', token: 't', fetcher: down }), { ok: false, reason: 'network' });
});

test('every kind has a request type and a label, and feedback and removals need their words', () => {
  for (const k of Object.keys(KINDS)) {
    assert.ok(REQUEST_TYPES[k], k);
    assert.match(LABELS[k], /^[a-z-]+$/, k);
  }
  assert.equal(readReport({ kind: 'feedback' }).status, 400);
  assert.ok(readReport({ kind: 'feedback', note: 'Love the Shorts' }).report);
  assert.equal(readReport({ kind: 'remove', note: 'please' }).status, 400, 'a removal must say what to remove');
  const gone = readReport({ kind: 'remove', site: ' https://mycooking.example/ ' }).report;
  assert.equal(gone.site, 'https://mycooking.example/');
  assert.equal(summaryFor(gone), 'Removal request: https://mycooking.example/ (Website)');
  assert.match(descriptionFor(gone, { today: '2026-12-12' }), /Take out: https:\/\/mycooking\.example\//);
  assert.equal(readReport({ kind: 'feedback', note: 'x', site: 'nope' }).report.site, '', 'only a removal carries a site');
});

test('a kind is filed as its own request type when Jira has one, and gets its label', async () => {
  forgetTypes();
  const { calls, fetcher } = pretendJira((p) => {
    if (p.startsWith('/rest/servicedeskapi/servicedesk/1/requesttype')) return [200, { values: [{ id: '1', name: 'Submit a request or incident' }, { id: '7', name: 'Share feedback' }] }];
    if (p === '/rest/servicedeskapi/request') return [201, { issueKey: 'AHA-5' }];
    if (p === '/rest/api/3/issue/AHA-5') return [204, {}];
  });
  const res = await fileRequest({ summary: 's', description: 'd', requestType: 'Share feedback', label: 'feedback' }, { email: 'k', token: 't', fetcher });
  assert.equal(res.key, 'AHA-5');
  assert.equal(calls.find((c) => c.path === '/rest/servicedeskapi/request').body.requestTypeId, '7');
  const labelled = calls.find((c) => c.path === '/rest/api/3/issue/AHA-5');
  assert.deepEqual(labelled.body, { update: { labels: [{ add: 'feedback' }] } });
  // Read once, then remembered.
  await fileRequest({ summary: 's', description: 'd', requestType: 'Ask to be removed', label: 'removal' }, { email: 'k', token: 't', fetcher });
  assert.equal(calls.filter((c) => c.path.includes('requesttype')).length, 1);
  assert.equal(calls.filter((c) => c.path === '/rest/servicedeskapi/request').at(-1).body.requestTypeId, '1', 'a type Jira lacks falls back to the general one');
});

test('a label that will not stick, or types that will not load, never stop a request', async () => {
  forgetTypes();
  const { fetcher } = pretendJira((p) => {
    if (p.startsWith('/rest/servicedeskapi/servicedesk/1/requesttype')) return [500, {}];
    if (p === '/rest/servicedeskapi/request') return [201, { issueKey: 'AHA-6' }];
    if (p.startsWith('/rest/api/3/issue/')) return [403, {}];
  });
  const res = await fileRequest({ summary: 's', description: 'd', requestType: 'Share feedback', label: 'feedback' }, { email: 'k', token: 't', fetcher });
  assert.deepEqual(res, { ok: true, key: 'AHA-6' });
});

test('a search reads as words, ids included: "without dairy, ground pork"', () => {
  assert.equal(searchWords('q=curry&without=any-dairy,ground-pork&diet=pescatarian'), '“curry”, without dairy, ground pork, diet pescatarian');
});
