// Makes the app page's screens (/app/, src/pages/app.astro) from the App Store screenshots.
//
// The store screenshots are made in the app's repo (kyle-pace/recipe-aha-app,
// design/store/marketing/iphone-6.3/): a headline over a framed iPhone on a tomato, cream or
// charcoal ground. The page sets the headlines as real text, so this cuts each picture down to
// the phone alone: it finds the edges of the frame, crops to them, rounds the corners like the
// frame's (so the ground around the phone goes) and saves a 600 px wide WebP
// in public/app/shots/, plus public/app/shots/shots.json with each file's size.
//
// When the store screenshots are taken again, run it again and commit the result:
//   node scripts/app-shots.mjs [folder]
// The folder defaults to ../recipe-aha-app/design/store/marketing/iphone-6.3 (or ../findish-app/…).
// The files it expects, and the headline and description that go with each, are in
// src/lib/app-page.mjs (SHOTS). A shot missing from the folder stops the script, copying nothing.
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { SHOTS, SHOT_WIDTH } from '../src/lib/app-page.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tail = 'design/store/marketing/iphone-6.3';
const from =
  process.argv[2] ?? [join(root, '../recipe-aha-app', tail), join(root, '../findish-app', tail)].find((p) => existsSync(p));
if (!from || !existsSync(from)) {
  console.error(`No screenshots folder. Pass one, or clone kyle-pace/recipe-aha-app next to this repo (${tail}).`);
  process.exit(1);
}
const missing = SHOTS.filter((s) => !existsSync(join(from, `${s.id}.png`)));
if (missing.length) {
  console.error(`Missing in ${from}: ${missing.map((s) => `${s.id}.png`).join(', ')}`);
  process.exit(1);
}

const out = join(root, 'public/app/shots');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// The frame's outer corner, as a share of the phone's width (an iPhone 16's, as Apple's frames draw it).
const CORNER = 0.175;
const INSET = 3;
// A grey pixel: the frame (the headline is white or ink, the ground tomato, cream or charcoal).
const grey = (d, i) => Math.abs(d[i] - d[i + 1]) < 6 && Math.abs(d[i + 1] - d[i + 2]) < 6 && d[i] > 90 && d[i] < 200;

const sizes = {};
for (const shot of SHOTS) {
  const { data, info } = await sharp(join(from, `${shot.id}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const at = (x, y) => (y * w + x) * 4;

  // The frame's edges: the outermost rows and columns with a long run of grey (the metal band) across
  // the middle of the picture. The headline is white or ink, the ground tomato, cream or charcoal.
  const greyRun = (line) => {
    let run = 0;
    let best = 0;
    for (const i of line) {
      run = grey(data, i) ? run + 1 : 0;
      if (run > best) best = run;
    }
    return best;
  };
  const row = (y) => Array.from({ length: Math.round(w * 0.4) }, (_, k) => at(Math.round(w * 0.3) + k, y));
  const col = (x) => Array.from({ length: Math.round(h * 0.4) }, (_, k) => at(x, Math.round(h * 0.4) + k));
  const find = (from, to, test) => {
    for (let v = from; from < to ? v < to : v > to; v += from < to ? 1 : -1) if (test(v)) return v;
    throw new Error(`${shot.id}: couldn't find the edge of the phone`);
  };
  const top = find(Math.round(h * 0.05), Math.round(h * 0.4), (y) => greyRun(row(y)) > w * 0.2);
  const bottom = find(h - 1, Math.round(h * 0.6), (y) => greyRun(row(y)) > w * 0.2);
  const left = find(0, Math.round(w * 0.3), (x) => greyRun(col(x)) > h * 0.2);
  const right = find(w - 1, Math.round(w * 0.7), (x) => greyRun(col(x)) > h * 0.2);
  const pw = right - left + 1;
  const ph = bottom - top + 1;

  // Keep the phone, rounded like its frame, and let the ground go.
  // Drawn INSET pixels inside the frame's edge, so no line of the ground's color is left around it.
  const r = Math.round(pw * CORNER);
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}"><rect x="${INSET}" y="${INSET}" width="${pw - 2 * INSET}" height="${ph - 2 * INSET}" rx="${r}" ry="${r}"/></svg>`,
  );
  const file = `${shot.id}.webp`;
  const phone = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left, top, width: pw, height: ph })
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
  const img = await sharp(phone)
    .resize({ width: SHOT_WIDTH })
    .webp({ quality: 80, alphaQuality: 90 })
    .toBuffer({ resolveWithObject: true });
  writeFileSync(join(out, file), img.data);
  sizes[shot.id] = { file, width: img.info.width, height: img.info.height };
  console.log(`${file}: ${img.info.width} x ${img.info.height}, ${Math.round(img.data.length / 1024)} KB`);
}
writeFileSync(join(out, 'shots.json'), JSON.stringify({ from: tail, made: new Date().toISOString().slice(0, 10), shots: sizes }, null, 2) + '\n');
