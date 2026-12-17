// The contact form at /contact/ (src/pages/contact.astro). It picks the kind from where the
// person came from (a "Report a problem" link remembers "wrong", the crawler page links
// #remove), shows what they were looking at when there is something, sends the message to
// /api/report, and says plainly whether it went.
//
// Events: "Opened Contact Form" (opened_from: footer, welcome, recipe, results, bot, not_found, link;
// message_kind: the kind it opened on), and "Sent Contact Message" (message_kind, opened_from,
// has_email, has_context) or "Failed Contact Message" (reason). Never what was written, the
// email, the site or the search.
import { track } from 'kp-design/analytics';
import { takeReport } from '../lib/report-context.mjs';
import { KINDS, NEEDS_NOTE, searchWords } from '../report/report.mjs';

const form = document.getElementById('contact') as HTMLFormElement;
const status = document.getElementById('contact-status')!;
const done = document.getElementById('contact-done')!;
const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
const kindField = document.getElementById('kind') as HTMLSelectElement;
const note = document.getElementById('note') as HTMLTextAreaElement;
const noteOpt = document.getElementById('note-opt')!;
const noteHint = document.getElementById('note-hint')!;
const removePart = document.getElementById('remove-part')!;
const site = document.getElementById('site') as HTMLInputElement;

type Ctx = { from?: string; kind?: string; search?: string; recipe?: { key: string; name: string; link: string; source: string }; page?: string; problem?: string };
const ctx: Ctx = takeReport() || {};
const hash = location.hash.slice(1);
const start = [ctx.kind, hash].find((k) => k && k in KINDS) || 'feedback';
const from = ctx.from || (hash === 'remove' ? 'bot' : document.referrer.startsWith(location.origin) ? 'footer' : 'link');
kindField.value = start;
form.hidden = false;
track('Opened Contact Form', { opened_from: from, message_kind: start });

// "About: Apple Dumplings, from The Woks of Life, in your search “dumplings”."
const about = document.getElementById('about-this')!;
const what = document.getElementById('about-what')!;
const include = document.getElementById('include') as HTMLInputElement;
const words = ctx.search ? searchWords(ctx.search) : '';
// From the 404 page: the address that wasn't found (src/scripts/not-found.ts).
const missed = ctx.from === 'not_found' && ctx.page ? ctx.page : '';
const hasCtx = !!(ctx.recipe?.name || words || missed);
if (missed) what.textContent = `About: the address ${location.host}${missed}, which wasn’t found.`;
else if (hasCtx) {
  const parts: string[] = [];
  if (ctx.recipe?.name) parts.push(`${ctx.recipe.name}${ctx.recipe.source ? `, from ${ctx.recipe.source}` : ''}`);
  if (words) parts.push(`${ctx.recipe?.name ? 'in your search' : 'Your search'} ${words}`);
  what.textContent = `About: ${parts.join(', ')}.`;
}

// "Not pescatarian?" beside a recipe starts the message, for them to add to.
if (ctx.problem && !note.value) note.value = `${ctx.problem.slice(0, 80)} `;

// Each kind asks for its message a little differently.
const HINTS: Record<string, string> = {
  feedback: 'What you liked, what you’d change, or what you expected to see.',
  wrong: 'What you searched for and what you expected instead.',
  broken: 'What happened, where, and what you expected instead.',
  missing: 'The recipe, cook or site, with a link if you have one.',
  remove: 'Anything we should know, such as other addresses you use.',
  other: 'Whatever’s on your mind.',
};
function showKind() {
  const kind = kindField.value;
  removePart.hidden = kind !== 'remove';
  about.hidden = !hasCtx || kind === 'remove';
  noteOpt.hidden = NEEDS_NOTE.has(kind);
  noteHint.textContent = HINTS[kind] || HINTS.other;
}
showKind();
kindField.addEventListener('change', showKind);

const say = (text: string) => (status.textContent = text);

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const data = new FormData(form);
  const kind = kindField.value;
  const text = note.value.trim();
  const withCtx = !about.hidden && include.checked;
  if (kind === 'remove' && !site.value.trim()) {
    say('Say which site or channel to take out.');
    site.focus();
    return;
  }
  if (NEEDS_NOTE.has(kind) && !text && !withCtx) {
    say('Write a few words in your message.');
    note.focus();
    return;
  }
  const emailField = document.getElementById('email') as HTMLInputElement | null;
  if (emailField && emailField.value.trim() && !emailField.checkValidity()) {
    say('That email doesn’t look right. Fix it, or leave it empty.');
    emailField.focus();
    return;
  }
  const body = {
    kind,
    note: text,
    site: kind === 'remove' ? site.value.trim() : '',
    email: emailField?.value.trim() || '',
    website: String(data.get('website') || ''),
    page: withCtx ? ctx.page || '' : '',
    search: withCtx ? ctx.search || '' : '',
    recipe: withCtx ? ctx.recipe || null : null,
  };
  button.disabled = true;
  say('Sending…');
  let reason = 'network';
  try {
    const res = await fetch('/api/report', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const answer = await res.json().catch(() => ({}));
    if (res.ok && answer.ok) {
      track('Sent Contact Message', { message_kind: kind, opened_from: from, has_email: !!body.email, has_context: withCtx });
      form.hidden = true;
      const line = document.getElementById('done-line')!;
      if (kind === 'remove') line.textContent = 'Your request is in. Your recipes will be out of Recipe Aha within a week.';
      if (body.email) line.textContent += ' If there’s anything to say back, the reply will come to the email you gave.';
      done.hidden = false;
      done.focus();
      return;
    }
    reason = answer.reason || `http_${res.status}`;
    say(answer.error || 'That didn’t send. Try again in a minute.');
  } catch {
    say('That didn’t send. Check your connection and try again.');
  }
  track('Failed Contact Message', { reason });
  button.disabled = false;
});
