// The Shorts viewer (2026-12-08, Kyle: "a full screen swipable thing for the shorts to make
// that a bit more engaging"). Tapping a Short anywhere (a shelf, Watch's results, Shuffle
// Shorts) opens it full screen, one Short to a screen; swipe up for the next and down for the
// one before, or use the arrow keys or the buttons. It starts with the Shorts from the row
// that was tapped, in order, then carries on with Shorts from every cook in random order
// (/watch.json), so it never runs out.
//
// Creators first: every Short says whose it is, links to their page here ("Ways to back"),
// to their channel on YouTube, and to the Short itself on YouTube.
//
// Pull down on the first Short to close (2026-12-12, Kyle: "you should be able to swipe down to
// close it"). Swiping down on any later Short still goes back one; on the first there's
// nothing before it, so the same swipe closes the viewer (pull-close.ts). The viewer opens on
// the Short that was tapped, so a swipe down right after opening one closes it.
//
// It never starts a video by itself (the standing rule since 2026-12-03: YouTube doesn't
// count an autoplayed embed as a view, and the views are the cook's). The Short in view gets
// YouTube's privacy-enhanced player with its own play button; the ones out of view are only
// their thumbnail, so a Short that's scrolled away stops. Whether a swipe should start the
// next one is Kyle's call (asked 2026-12-08); `AUTOPLAY` below is the one switch.
//
// Events (nothing typed):
//   Opened Video            video_kind: short, source, opened_from (the first Short: where it
//                           was tapped; every one after: viewer), position (how far in),
//                           step_by (swipe, button, key) after the first
//   Opened Creator Page     source, opened_from: viewer
//   Opened Creator Channel  source, opened_from: viewer
//   Opened Video On YouTube video_kind: short, source
//   Closed Shorts Viewer    shorts_seen (how many Shorts were in view), opened_from
import { track } from 'kp-design/analytics';
import { overPull, pullToClose } from './pull-close';

export type Short = { id: string; title: string; name: string; source: string; page: string; channel?: string };

/** Off: the Short in view waits for a tap on YouTube's play button (see the note above). */
const AUTOPLAY = false;
/** Fetch more Shorts once the one in view is this close to the end. */
const MORE_AT = 3;

let dialog: HTMLDialogElement | null = null;
let list: Short[] = [];
let active = -1;
let seenCount = 0;
let openedFrom = '';
let lastFocus: HTMLElement | null = null;
let pendingStep: 'swipe' | 'button' | 'key' = 'swipe';
let observer: IntersectionObserver | null = null;
let loadingMore = false;
let reported = new Set<string>();
let startAt = 0;

// Every Short on the site, in random order, and each cook's channel, from /watch.json.
let deckLoading: Promise<{ deck: Short[]; channels: Map<string, string> }> | null = null;

function shuffle<T>(xs: T[]): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}

const okId = (id: unknown) => /^[\w-]{11}$/.test(String(id));
const okChannel = (u: unknown) => (typeof u === 'string' && /^https:\/\/(www\.)?youtube\.com\/[\w@./-]+$/.test(u) ? u : '');

export function loadDeck() {
  deckLoading ||= fetch('/watch.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((w: any) => {
      const chans: any[] = Array.isArray(w?.channels) ? w.channels : [];
      const channels = new Map<string, string>();
      for (const ch of chans) if (ch && okChannel(ch.url)) channels.set(String(ch.creator || ch.id), ch.url);
      const rows: any[] = Array.isArray(w?.shorts) ? w.shorts : [];
      const deck = shuffle(
        rows
          .filter((r) => Array.isArray(r) && chans[r[0]] && okId(r[2]))
          .map((r): Short => {
            const ch = chans[r[0]];
            const source = String(ch.creator || ch.id);
            return { id: String(r[2]), title: String(r[1]), name: String(ch.name), source, page: `/creators/${source.replace(/-yt$/, '')}/`, channel: okChannel(ch.url) };
          }),
      );
      return { deck, channels };
    })
    .catch(() => {
      deckLoading = null; // try again next time
      return { deck: [] as Short[], channels: new Map<string, string>() };
    });
  return deckLoading;
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function build(): HTMLDialogElement {
  const d = document.createElement('dialog');
  d.className = 'reel';
  d.setAttribute('aria-labelledby', 'reel-h');
  d.innerHTML = `<h2 id="reel-h" class="visually-hidden">Shorts</h2>
    <button type="button" class="reel-close">Close</button>
    <ol class="reel-track" role="list" tabindex="-1"></ol>
    <div class="reel-steps">
      <button type="button" class="reel-prev" aria-keyshortcuts="ArrowUp"><span aria-hidden="true">↑</span><span class="visually-hidden">Previous Short</span></button>
      <button type="button" class="reel-next" aria-keyshortcuts="ArrowDown"><span aria-hidden="true">↓</span><span class="visually-hidden">Next Short</span></button>
    </div>
    <p class="reel-said visually-hidden" role="status" aria-live="polite"></p>`;
  const track_ = d.querySelector<HTMLOListElement>('.reel-track')!;
  d.querySelector('.reel-close')!.addEventListener('click', () => d.close());
  d.querySelector('.reel-next')!.addEventListener('click', () => go(active + 1, 'button'));
  d.querySelector('.reel-prev')!.addEventListener('click', () => go(active - 1, 'button'));
  d.addEventListener('keydown', (e) => {
    // Inside the video the keys are YouTube's player's, which this page can't see into.
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'j') go(active + 1, 'key', e);
    else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'k') go(active - 1, 'key', e);
  });
  d.addEventListener('close', () => {
    observer?.disconnect();
    track_.replaceChildren(); // stops the video
    document.documentElement.classList.remove('reel-open');
    track('Closed Shorts Viewer', { shorts_seen: seenCount, opened_from: openedFrom });
    if (lastFocus?.isConnected) lastFocus.focus();
  });
  d.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-kind]');
    if (!a) return;
    const s = list[Number(a.closest<HTMLElement>('.reel-slide')?.dataset.i)];
    if (!s) return;
    if (a.dataset.kind === 'page') track('Opened Creator Page', { source: s.source, opened_from: 'viewer' });
    else if (a.dataset.kind === 'channel') track('Opened Creator Channel', { source: s.source, opened_from: 'viewer' });
    else if (a.dataset.kind === 'yt') track('Opened Video On YouTube', { video_kind: 'short', source: s.source });
  });
  const atStart = () => active <= 0 && track_.scrollTop <= 0;
  pullToClose(d, { canStart: atStart, move: track_, close: () => d.close() });
  // A drag over the video itself isn't seen here (YouTube's frame), but Safari stretches the
  // list past its top when it's pulled down on the first Short.
  track_.addEventListener('scroll', () => {
    if (d.open && active <= 0 && overPull(track_)) d.close();
  }, { passive: true });
  document.body.append(d);
  return d;
}

/** A link in a Short's credit line, with words for screen readers that say whose it is. */
function link(kind: 'page' | 'channel' | 'yt', href: string, words: string, hidden: string): HTMLAnchorElement {
  const a = document.createElement('a');
  a.href = href;
  a.dataset.kind = kind;
  a.textContent = words;
  const sp = document.createElement('span');
  sp.className = 'visually-hidden';
  sp.textContent = hidden;
  a.append(sp);
  return a;
}

function slide(s: Short, i: number): HTMLLIElement {
  const li = document.createElement('li');
  li.className = 'reel-slide';
  li.dataset.i = String(i);
  li.setAttribute('aria-labelledby', `reel-t-${i}`);
  li.innerHTML = `<div class="reel-frame"><img alt="" width="480" height="360" decoding="async" referrerpolicy="no-referrer"></div>
    <div class="reel-info">
      <p class="reel-who"></p>
      <h3 class="reel-title" id="reel-t-${i}"></h3>
      <p class="reel-links"></p>
    </div>`;
  // Text goes in as text, never as markup: titles come from YouTube.
  const img = li.querySelector<HTMLImageElement>('img')!;
  img.loading = Math.abs(i - startAt) <= 1 ? 'eager' : 'lazy';
  img.src = `https://i.ytimg.com/vi/${s.id}/hqdefault.jpg`;
  li.querySelector('.reel-title')!.textContent = s.title;
  li.querySelector('.reel-who')!.textContent = s.name;
  const links = li.querySelector('.reel-links')!;
  if (s.page) links.append(link('page', s.page, 'Ways to back them', `: ${s.name}`));
  if (s.channel) links.append(link('channel', s.channel, 'Their channel', `: ${s.name}, on YouTube`));
  links.append(link('yt', `https://www.youtube.com/shorts/${s.id}`, 'Open on YouTube', ': this Short'));
  return li;
}

/** Puts YouTube's player in the Short in view, and takes it out of every other one. */
function setActive(i: number) {
  if (!dialog || i === active || !list[i]) return;
  const from = pendingStep;
  pendingStep = 'swipe';
  active = i;
  for (const li of dialog.querySelectorAll<HTMLLIElement>('.reel-slide')) {
    const n = Number(li.dataset.i);
    const frame = li.querySelector('.reel-frame')!;
    const has = frame.querySelector('iframe');
    if (n === i && !has) {
      const s = list[n];
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${s.id}?rel=0&playsinline=1${AUTOPLAY ? '&autoplay=1' : ''}`;
      f.title = `${s.title}, on YouTube`;
      f.allow = 'encrypted-media; picture-in-picture; fullscreen; web-share';
      f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.append(f);
    } else if (n !== i && has) has.remove();
    if (Math.abs(n - i) <= 1) li.querySelector('img')!.loading = 'eager';
    // Tab stays on the Short in view; the others are reached by swiping or the buttons.
    li.inert = n !== i;
  }
  const s = list[i];
  dialog.querySelector<HTMLButtonElement>('.reel-prev')!.disabled = i === 0;
  dialog.querySelector('.reel-said')!.textContent = `${s.title}, from ${s.name}.`;
  if (!reported.has(`${i}:${s.id}`)) {
    reported.add(`${i}:${s.id}`);
    seenCount++;
    if (i !== startAt) track('Opened Video', { video_kind: 'short', source: s.source, opened_from: 'viewer', position: i + 1, step_by: from });
  }
  if (i >= list.length - MORE_AT) more();
}

/** More Shorts from every cook, once the end is near. */
async function more() {
  if (loadingMore || !dialog) return;
  loadingMore = true;
  const { deck } = await loadDeck();
  loadingMore = false;
  if (!dialog?.open) return;
  const have = new Set(list.map((s) => s.id));
  let add = deck.filter((s) => !have.has(s.id)).slice(0, 10);
  if (!add.length && deck.length) add = shuffle(deck.slice()).slice(0, 10); // a second time round
  const ol = dialog.querySelector('.reel-track')!;
  for (const s of add) {
    list.push(s);
    const li = slide(s, list.length - 1);
    li.inert = true;
    ol.append(li);
    observer?.observe(li);
  }
}

function go(i: number, by: 'button' | 'key', e?: Event) {
  e?.preventDefault();
  if (!dialog || i < 0) return;
  const li = dialog.querySelector<HTMLElement>(`.reel-slide[data-i="${i}"]`);
  if (!li) {
    more();
    return;
  }
  pendingStep = by;
  li.scrollIntoView({ block: 'start', behavior: reduced() ? 'instant' : 'smooth' });
}

/**
 * Opens the viewer on `shorts[start]`. `from` is where it was opened, for events; `focus` is
 * where focus goes back to when it closes.
 */
export async function openViewer(shorts: Short[], start: number, from: string, focus: HTMLElement | null) {
  dialog ||= build();
  if (dialog.open) dialog.close();
  lastFocus = focus;
  openedFrom = from;
  list = shorts.filter((s) => okId(s.id));
  startAt = Math.max(0, Math.min(start, list.length - 1));
  active = -1;
  seenCount = 0;
  reported = new Set();
  pendingStep = 'swipe';
  const ol = dialog.querySelector<HTMLOListElement>('.reel-track')!;
  // Channels for Shorts from a shelf come from /watch.json; the slides are drawn at once and
  // the links added when it lands.
  ol.replaceChildren(...list.map((s, i) => slide(s, i)));
  document.documentElement.classList.add('reel-open');
  dialog.showModal();
  observer?.disconnect();
  observer = new IntersectionObserver(
    (entries) => {
      for (const en of entries) if (en.isIntersecting && en.intersectionRatio >= 0.6) setActive(Number((en.target as HTMLElement).dataset.i));
    },
    { root: ol, threshold: [0.6] },
  );
  ol.querySelector<HTMLElement>(`.reel-slide[data-i="${startAt}"]`)?.scrollIntoView({ block: 'start', behavior: 'instant' });
  setActive(startAt);
  for (const li of ol.children) observer.observe(li);
  dialog.querySelector<HTMLElement>('.reel-close')!.focus();
  const { channels } = await loadDeck();
  if (!dialog.open) return;
  list.forEach((s, i) => {
    if (s.channel || !channels.get(s.source)) return;
    s.channel = channels.get(s.source);
    const old = ol.querySelector<HTMLElement>(`.reel-slide[data-i="${i}"]`);
    if (!old) return;
    const links = old.querySelector('.reel-links')!;
    const a = link('channel', s.channel!, 'Their channel', `: ${s.name}, on YouTube`);
    links.insertBefore(a, links.querySelector('[data-kind="yt"]'));
  });
}

/** "Shuffle Shorts": the viewer on Shorts from every cook in random order. */
export async function shuffleShorts(from: string, focus: HTMLElement | null): Promise<boolean> {
  const { deck } = await loadDeck();
  if (!deck.length) return false;
  const first = shuffle(deck.slice()).slice(0, 12);
  track('Opened Video', { video_kind: 'short', source: first[0].source, opened_from: from, position: 1 });
  await openViewer(first, 0, from, focus);
  return true;
}
