// The contact form ("Get in touch", /contact/; it began as "Report a problem" at /report/):
// turning what the form (or the app) sends into a ticket for Jira Customer Service Management. No network code here, so `npm test` can run it
// (src/report/report.test.mjs). The one file that talks to Jira is src/report/jira.mjs, and
// the endpoint is src/pages/api/report.ts.
//
// What a report may carry, all optional but `kind`:
//   kind     one of KINDS
//   note     what the person wrote, up to MAX_NOTE characters
//   site     for kind "remove": the site or channel to take out (an address or a name)
//   email    an address to write back to, only when they gave one (EMAIL_ALLOWED)
//   search   the search they were looking at, as the page's own address parameters
//   recipe   the recipe key they reported ("woks|/mapo-tofu/"), with its name and link
//   page     the path they were on ("/watch/"), never a full address
//   app      { version, build, device, os } when it comes from the iPhone or iPad app
//   website  a form field people never see; anything in it means a bot filled the form

// Kyle (2026-12-12, after the first test): one catch-all form, not only problems; later that day,
// a plain bug option and choices in the person's own words ("Request to remove my site"). The order is
// the order of the menu. Each kind files as its own request type in Jira when one by the name in
// REQUEST_TYPES exists (src/report/jira.mjs), and always carries its label.
export const KINDS = {
  feedback: 'Share feedback or an idea',
  broken: 'Report a bug or something not working',
  wrong: 'Report a search result that’s wrong',
  missing: 'Suggest a recipe or cook',
  remove: 'Request to remove my site or channel',
  other: 'Something else',
};

// The request type each kind is filed as, by its name in the Recipe Aha! service project. A
// name Jira doesn't have falls back to "Submit a request or incident", so renaming one there
// only moves its requests to the general type, never loses them.
export const REQUEST_TYPES = {
  feedback: 'Share feedback',
  wrong: 'Report a search problem',
  broken: 'Report a bug',
  missing: 'Suggest a recipe or cook',
  remove: 'Ask to be removed',
  other: 'Submit a request or incident',
};

// A label on every request, so a filter or queue can sort them even before the request types
// exist.
export const LABELS = {
  feedback: 'feedback',
  wrong: 'search-result',
  broken: 'broken',
  missing: 'missing',
  remove: 'removal',
  other: 'other',
};

// Kinds that need words: there is nothing to go on otherwise.
export const NEEDS_NOTE = new Set(['feedback', 'other']);

// Kyle's call (2026-12-12): whether a report can carry an email so he can answer it from CSM.
export const EMAIL_ALLOWED = true;

export const MAX_NOTE = 2000;
const MAX_FIELD = 300;

const text = (v, max = MAX_FIELD) =>
  typeof v === 'string'
    ? v
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
        .trim()
        .slice(0, max)
    : '';

// One line, for anything that goes into the summary or a "Label: value" line.
const line = (v, max) => text(v, max).replace(/\s+/g, ' ');

// A plain address: something@something.something, no spaces, at most 254 characters.
export function cleanEmail(v) {
  const e = line(v, 254).toLowerCase();
  return /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/.test(e) ? e : '';
}

// Only a path on this site ("/watch/shorts/"), never a full address or another site's.
export function cleanPage(v) {
  const p = line(v, 200);
  if (!p.startsWith('/') || p.startsWith('//')) return '';
  return p.split(/[?#]/)[0];
}

// The search as address parameters, only the ones the search page uses.
const SEARCH_KEYS = ['q', 'with', 'without', 'not', 'site', 'cuisine', 'course', 'time', 'diet', 'sort', 'show', 'new', 'saved', 'collection', 'pick'];
export function cleanSearch(v) {
  const params = new URLSearchParams(line(v, 600).replace(/^\?/, ''));
  const kept = new URLSearchParams();
  for (const k of SEARCH_KEYS) {
    const value = params.get(k);
    if (value) kept.set(k, value.slice(0, 200));
  }
  return kept.toString();
}

const cleanLink = (v) => {
  const u = line(v, 500);
  try {
    const url = new URL(u);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : '';
  } catch {
    return '';
  }
};

/**
 * Check and tidy what was sent. Returns { report } or { error, status }.
 * `{ bot: true }` comes back for the hidden field: the endpoint answers it as if it had
 * worked, so a bot learns nothing, and sends nothing on.
 */
export function readReport(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { status: 400, error: 'Send JSON: {"kind": "wrong", "note": "..."}' };
  if (text(body.website)) return { bot: true };
  const kind = line(body.kind, 20);
  const site = line(body.site, 300);
  if (!Object.hasOwn(KINDS, kind)) return { status: 400, error: `kind must be one of: ${Object.keys(KINDS).join(', ')}` };
  const note = text(body.note, MAX_NOTE);
  const recipe = body.recipe && typeof body.recipe === 'object' ? body.recipe : {};
  const app = body.app && typeof body.app === 'object' ? body.app : null;
  const report = {
    kind,
    note,
    site: kind === 'remove' ? site : '',
    email: EMAIL_ALLOWED ? cleanEmail(body.email) : '',
    search: cleanSearch(body.search),
    recipe: { key: line(recipe.key, 300), name: line(recipe.name, 200), link: cleanLink(recipe.link), source: line(recipe.source, 100) },
    page: cleanPage(body.page),
    app: app ? { version: line(app.version, 20), build: line(app.build, 20), device: line(app.device, 60), os: line(app.os, 40) } : null,
  };
  // Feedback or "something else" with nothing said and nothing attached tells Kyle nothing.
  if (NEEDS_NOTE.has(kind) && !note && !report.recipe.key && !report.search) return { status: 400, error: 'Write a few words in your message.' };
  // A removal has to say what to remove.
  if (kind === 'remove' && !report.site) return { status: 400, error: 'Say which site or channel to take out.' };
  return { report };
}

/** How the search reads to a person: "mapo tofu, with tofu, cuisine Chinese". */
export function searchWords(search) {
  const p = new URLSearchParams(search);
  const parts = [];
  if (p.get('q')) parts.push(`“${p.get('q')}”`);
  for (const [k, label] of [
    ['with', 'with'],
    ['without', 'without'],
    ['site', 'from'],
    ['cuisine', 'cuisine'],
    ['course', 'course'],
    ['diet', 'diet'],
    ['time', 'under minutes:'],
    ['collection', 'shelf'],
  ]) {
    // Ids read as words: "without any-dairy,ground-pork" is "without dairy, ground pork".
    const v = (k === 'with' || k === 'without') && p.get(k) ? p.get(k).split(',').map((id) => id.replace(/^any-/, '').replace(/-/g, ' ')).join(', ') : p.get(k);
    if (v) parts.push(`${label} ${v}`);
  }
  if (p.get('saved')) parts.push('saved recipes');
  if (p.get('new')) parts.push('new this week');
  return parts.join(', ');
}

const SHORT = { feedback: 'Feedback', wrong: 'Wrong result', broken: 'Bug', missing: 'Suggestion', remove: 'Removal request', other: 'Message' };

/** The ticket's summary, one line, at most 120 characters. */
export function summaryFor(r) {
  const what = r.site || r.recipe.name || (r.search && searchWords(r.search)) || r.note.split('\n')[0] || r.page || KINDS[r.kind];
  const where = r.app ? 'App' : 'Website';
  const s = `${SHORT[r.kind]}: ${line(what, 200)} (${where})`;
  return s.length > 120 ? `${s.slice(0, 117)}…` : s;
}

/**
 * The ticket's details, as plain text (Jira shows it as written). Everything a person sent is
 * set apart, so it reads as their words, and the context the page or app added follows.
 */
export function descriptionFor(r, { site = 'https://recipeaha.com', today = new Date().toISOString().slice(0, 10) } = {}) {
  const out = [`Kind: ${KINDS[r.kind]}`, ''];
  if (r.site) out.push(`Take out: ${r.site}`, 'They asked to be removed: set the source to link-only or take it out of KitchenCatalog within a week (the About page promises it).', '');
  out.push('What they wrote:', r.note ? r.note : '(nothing)', '');
  if (r.recipe.key || r.recipe.name) {
    out.push(`Recipe: ${r.recipe.name || r.recipe.key}`);
    if (r.recipe.source) out.push(`From: ${r.recipe.source}`);
    if (r.recipe.link) out.push(`Link: ${r.recipe.link}`);
    if (r.recipe.key) out.push(`Key: ${r.recipe.key}`);
    out.push('');
  }
  if (r.search) out.push(`Search: ${searchWords(r.search) || r.search}`, `Open it: ${site}/?${r.search}`, '');
  if (r.page) out.push(`Page: ${site}${r.page}`);
  if (r.app) {
    const a = r.app;
    out.push(`From: the app${a.version ? ` ${a.version}${a.build ? ` (${a.build})` : ''}` : ''}${a.device ? ` on ${a.device}` : ''}${a.os ? `, ${a.os}` : ''}`);
  } else out.push('From: the website');
  out.push(`Sent: ${today}`);
  out.push(r.email ? `Reply to: ${r.email}` : 'No email given, so there is no one to reply to.');
  return out.join('\n');
}
