// The report form at /report/ (src/pages/report.astro). It shows what the person was looking
// at (the search or recipe a "Report a problem" link remembered), sends the report to
// /api/report, and says plainly whether it went.
//
// Events: "Opened Report Form" (opened_from: footer, recipe, results, link) and "Sent Problem
// Report" (report_kind, opened_from, has_email, has_context) or "Failed Problem Report"
// (reason). Never what was written, the email or the search.
import { track } from 'kp-design/analytics';
import { takeReport } from '../lib/report-context.mjs';
import { searchWords } from '../report/report.mjs';

const form = document.getElementById('report') as HTMLFormElement;
const status = document.getElementById('report-status')!;
const done = document.getElementById('report-done')!;
const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!;

type Ctx = { from?: string; search?: string; recipe?: { key: string; name: string; link: string; source: string }; page?: string };
const ctx: Ctx = takeReport() || {};
const from = ctx.from || (document.referrer.startsWith(location.origin) ? 'footer' : 'link');
form.hidden = false;
track('Opened Report Form', { opened_from: from });

// "About: Apple Dumplings, from The Woks of Life, in your search “dumplings”."
const about = document.getElementById('about-this')!;
const what = document.getElementById('about-what')!;
const include = document.getElementById('include') as HTMLInputElement;
const words = ctx.search ? searchWords(ctx.search) : '';
if (ctx.recipe?.name || words) {
  const parts: string[] = [];
  if (ctx.recipe?.name) parts.push(`${ctx.recipe.name}${ctx.recipe.source ? `, from ${ctx.recipe.source}` : ''}`);
  if (words) parts.push(`${ctx.recipe?.name ? 'in your search' : 'Your search'} ${words}`);
  what.textContent = `About: ${parts.join(', ')}.`;
  about.hidden = false;
}

const say = (text: string) => (status.textContent = text);

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const data = new FormData(form);
  const kind = String(data.get('kind') || '');
  const note = String(data.get('note') || '').trim();
  const withCtx = !about.hidden && include.checked;
  if (kind === 'other' && !note && !withCtx) {
    say('Say what went wrong in “Tell us more”.');
    (document.getElementById('note') as HTMLTextAreaElement).focus();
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
    note,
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
      track('Sent Problem Report', { report_kind: kind, opened_from: from, has_email: !!body.email, has_context: withCtx });
      form.hidden = true;
      if (body.email) document.getElementById('done-line')!.textContent = 'Your report was sent. If there’s anything to say back, the reply will come to the email you gave.';
      done.hidden = false;
      done.focus();
      return;
    }
    reason = answer.reason || `http_${res.status}`;
    say(answer.error || 'That didn’t send. Try again in a minute.');
  } catch {
    say('That didn’t send. Check your connection and try again.');
  }
  track('Failed Problem Report', { reason });
  button.disabled = false;
});
