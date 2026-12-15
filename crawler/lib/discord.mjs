// The crawl's report for the #aha channel in Kyle's Discord server, sent through the
// channel's webhook by crawler/discord.mjs at the end of every real crawl (not a push's
// smoke test). Problems get a list; a clean run gets one line.

// Discord caps a message at 2000 characters.
const LIMIT = 1900;
const MAX_LINES = 15;

const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

// `status` is this run's data/status.json, `alerts` this run's own problems (the same lines the
// "Report problems" step prints), `crawl` and `tests` the GitHub step outcomes
// (success, failure, cancelled, skipped), `title` the run's name and `runUrl` its page.
export function crawlMessage({ status = {}, alerts = [], crawl = 'success', tests = 'success', title = 'Crawl', runUrl = '' }) {
  // A crawl that didn't finish never wrote this run's status, so what's on disk is the last run's.
  if (crawl !== 'success') { status = {}; alerts = []; }
  const ran = Object.values(status.sources || {}).filter((s) => s && s.result && s.result !== 'not run' && s.result !== 'paused');
  const added = ran.reduce((n, s) => n + (Number(s.added) || 0), 0);
  const notes = ran.filter((s) => s.note).map((s) => `${s.id}: ${s.note}`);
  const problems = [...alerts];
  if (crawl !== 'success') problems.unshift(crawl === 'cancelled' ? 'The crawl was cancelled before it finished.' : 'The crawl stopped with an error before it finished.');
  if (tests === 'failure') problems.push('The search tests failed on the new data. Look at the failing check before changing it.');

  const what = title.replace(/^Crawl:\s*/, '');
  const head = problems.length
    ? `**${title}: ${plural(problems.length, 'problem')}**`
    : `${title}: ${plural(added, 'new recipe')} from ${plural(ran.length, 'source')}, no problems.`;
  const lines = [head];
  if (problems.length) {
    lines.push(...problems.slice(0, MAX_LINES).map((p) => `- ${p}`));
    if (problems.length > MAX_LINES) lines.push(`- and ${problems.length - MAX_LINES} more`);
    lines.push(`${plural(added, 'new recipe')} from ${plural(ran.length, 'source')}${what && what !== 'all sites' ? ` (${what})` : ''}.`);
  }
  if (notes.length) lines.push(`Notes: ${notes.slice(0, 5).join('; ')}${notes.length > 5 ? `; and ${notes.length - 5} more` : ''}`);
  if (runUrl) lines.push(`Run: <${runUrl}>`);
  const text = lines.join('\n');
  return text.length > LIMIT ? `${text.slice(0, LIMIT - 1)}…` : text;
}

// Posts one message. Returns true when Discord took it, false otherwise; never throws, so a
// Discord outage can't turn a good crawl red.
export async function postToDiscord(content, { url = process.env.DISCORD_WEBHOOK_URL, fetchImpl = fetch, username = 'Crawler' } = {}) {
  if (!url) {
    console.log('Discord skipped (no DISCORD_WEBHOOK_URL).');
    return false;
  }
  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      // No pings, and no link previews (error messages carry sites' addresses). 4 = SUPPRESS_EMBEDS.
      body: JSON.stringify({ username, content, allowed_mentions: { parse: [] }, flags: 4 }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      console.error(`Discord post failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
      return false;
    }
    console.log(`Posted to Discord: ${content.split('\n')[0]}`);
    return true;
  } catch (e) {
    console.error(`Discord post failed: ${e.message ?? e}`);
    return false;
  }
}
