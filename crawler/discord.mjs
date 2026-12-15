// Posts this crawl's report to the #aha Discord channel (crawler/lib/discord.mjs).
// Run by .github/workflows/crawl.yml after every real crawl, whatever happened:
//
//   node crawler/discord.mjs --status <this run's status.json> --alerts <alerts.txt> \
//     --crawl <outcome> --tests <outcome>
//
// Needs DISCORD_WEBHOOK_URL (a GitHub Actions secret); without it, it says so and does nothing.
// It always exits 0: the run's own steps decide whether it's red.
import { readFileSync, existsSync } from 'node:fs';
import { crawlMessage, postToDiscord } from './lib/discord.mjs';

const args = process.argv.slice(2);
const opt = (name, fallback = '') => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback;
};
const read = (path, parse) => {
  try { return path && existsSync(path) ? parse(readFileSync(path, 'utf8')) : undefined; } catch { return undefined; }
};

const status = read(opt('status'), JSON.parse) ?? {};
const alerts = read(opt('alerts'), (t) => t.split('\n').map((l) => l.trim()).filter(Boolean)) ?? [];
const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID } = process.env;
const runUrl = GITHUB_REPOSITORY && GITHUB_RUN_ID ? `${GITHUB_SERVER_URL || 'https://github.com'}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}` : '';

const message = crawlMessage({
  status,
  alerts,
  crawl: opt('crawl', 'success'),
  tests: opt('tests', 'success'),
  title: process.env.RUN_TITLE || 'Crawl',
  runUrl,
});
if (args.includes('--dry-run')) console.log(message);
else await postToDiscord(message);
