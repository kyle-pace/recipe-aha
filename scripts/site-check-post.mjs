// Posts the site check's news to #aha on Discord (.github/workflows/site-check.yml runs it only
// when the news changed: the first failure, or the first pass after one). Reads the check's
// output, whose last line is its result as JSON. Always exits 0: the check decides the run.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { postToDiscord } from '../crawler/lib/discord.mjs';

export function siteMessage(result, { outcome, runUrl = '' }) {
  const run = runUrl ? `\nRun: <${runUrl}>` : '';
  if (outcome !== 'failure') {
    return `**Fixed: recipeaha.com is back to normal.** Build ${String(result?.commit ?? '').slice(0, 7)}, key pages match and search works.${run}`;
  }
  const problems = result?.problems?.length ? result.problems : ['The check failed without saying why; see the run.'];
  return [`**Site problem: recipeaha.com**`, ...problems.map((p) => `- ${p}`)].join('\n').slice(0, 1800) + run;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  let result = null;
  try {
    const lines = readFileSync(process.argv[2], 'utf8').trim().split('\n');
    result = JSON.parse(lines.at(-1));
  } catch { /* the message says to look at the run */ }
  await postToDiscord(siteMessage(result, { outcome: process.env.OUTCOME, runUrl: process.env.RUN_URL }), { username: 'Site monitor' });
}
