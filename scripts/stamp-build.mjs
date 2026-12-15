// Writes dist/client/build.json at the end of every build: which commit this is, and the size
// and SHA-256 of the key pages, so .github/workflows/site-check.yml can tell whether the live
// site is serving this build, and serving it whole (scripts/site-check.mjs).
//
// Why: on 2026-12-13 Seattle Grocery Deals' host served its homepage as an empty file after a
// green deploy, and nothing noticed for about 90 minutes. This site deploys through Cloudflare
// Workers Builds instead, outside GitHub Actions, so the build itself leaves the fingerprint.
//
// The commit comes from Workers Builds (WORKERS_CI_COMMIT_SHA), else from git.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Each is a file in dist/client/. Kept to pages and small files, so the hourly check is light.
export const KEY_PAGES = [
  { path: '/', file: 'index.html' },
  { path: '/about/', file: 'about/index.html' },
  { path: '/browse/', file: 'browse/index.html' },
  { path: '/explore/', file: 'explore/index.html' },
  { path: '/creators/', file: 'creators/index.html' },
  { path: '/index-files.json', file: 'index-files.json' },
];

export const fingerprint = (buf) => ({
  bytes: buf.byteLength,
  sha256: createHash('sha256').update(buf).digest('hex'),
});

function commit() {
  if (process.env.WORKERS_CI_COMMIT_SHA) return process.env.WORKERS_CI_COMMIT_SHA;
  try { return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; }
}

export function makeStamp(clientDir, { pages = KEY_PAGES, sha = commit(), now = new Date() } = {}) {
  const files = {};
  for (const p of pages) {
    const at = join(clientDir, p.file);
    // A page that's gone from the build is left out, not a build failure; the check says so.
    if (existsSync(at)) files[p.path] = fingerprint(readFileSync(at));
  }
  return { commit: sha, built: now.toISOString(), files };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const dir = process.argv[2] || 'dist/client';
  const stamp = makeStamp(dir);
  writeFileSync(join(dir, 'build.json'), JSON.stringify(stamp, null, 2) + '\n');
  console.log(`build.json: ${stamp.commit.slice(0, 7) || 'no commit'}, ${Object.keys(stamp.files).length} key pages`);
}
