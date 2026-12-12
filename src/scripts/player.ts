// The video player and the shelves' buttons, on every page with videos (src/components/
// VideoShelf.astro, and the search page's video rows). A video opens in YouTube's privacy-
// enhanced player (youtube-nocookie.com) in a dialog over the page; it doesn't start by
// itself, because YouTube doesn't count an autoplayed embed as a view, and the views are the
// creator's. Without this script every card is a plain link to the video on YouTube.
//
// Shorts open full screen in the Shorts viewer instead (src/scripts/shorts-viewer.ts,
// 2026-12-08), where a swipe brings the next one. It replaced the dialog's "Next Short" and
// "Previous" (2026-12-03).
//
// On a touch screen, pulling the player down closes it (pull-close.ts, 2026-12-12).
//
// Events (nothing typed):
//   Opened Video             video_kind (video, short), source, opened_from (shuffle for
//                            Shuffle Shorts), position (in its shelf), shelf
//   Started Shorts Shuffle   opened_from: the page the Shuffle Shorts button was on
//   Opened Video On YouTube  video_kind, source (the player's own "Watch on YouTube")
//   Opened Creator Page      source, opened_from: player
//   Opened Watch             opened_from: the page a shelf's "More on Watch" was on (cuisine, creator, browse)
import { track } from 'kp-design/analytics';
import { openViewer, shuffleShorts, type Short } from './shorts-viewer';
import { pullToClose } from './pull-close';

type Clip = { id: string; title: string; name: string; source: string; page: string; short: boolean };

let dialog: HTMLDialogElement | null = null;
let last: HTMLElement | null = null;
let current: Clip | null = null;

const hrefOf = (c: Clip) => (c.short ? `https://www.youtube.com/shorts/${c.id}` : `https://www.youtube.com/watch?v=${c.id}`);

function build(): HTMLDialogElement {
  const d = document.createElement('dialog');
  d.className = 'player';
  d.setAttribute('aria-labelledby', 'player-title');
  d.innerHTML = `<div class="frame"></div>
    <h2 id="player-title"></h2>
    <p class="who"></p>
    <div class="acts">
      <a class="yt" href="#">Watch on YouTube</a>
      <a class="back" href="#"></a>
      <button type="button" class="close">Close</button>
    </div>`;
  d.querySelector('.close')!.addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => {
    if (e.target === d) d.close(); // a tap on the dimmed page
  });
  d.addEventListener('close', () => {
    d.querySelector('.frame')!.replaceChildren(); // stops the video
    if (last?.isConnected) last.focus();
  });
  d.querySelector('.yt')!.addEventListener('click', () => track('Opened Video On YouTube', { video_kind: current?.short ? 'short' : 'video', source: current?.source || '' }));
  d.querySelector('.back')!.addEventListener('click', () => track('Opened Creator Page', { source: current?.source || '', opened_from: 'player' }));
  pullToClose(d, { canStart: () => d.scrollTop <= 0, move: d, close: () => d.close() });
  document.body.append(d);
  return d;
}

/** Puts one video in the player. */
function show(c: Clip) {
  dialog ||= build();
  current = c;
  const frame = document.createElement('iframe');
  frame.src = `https://www.youtube-nocookie.com/embed/${c.id}?rel=0&playsinline=1`;
  frame.title = `${c.title}, on YouTube`;
  frame.allow = 'encrypted-media; picture-in-picture; fullscreen; web-share';
  frame.allowFullscreen = true;
  // YouTube's player needs to know which site it's on (it refuses to play with no referrer).
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  dialog.classList.toggle('tall', c.short);
  dialog.querySelector('.frame')!.replaceChildren(frame);
  dialog.querySelector('#player-title')!.textContent = c.title;
  dialog.querySelector('.who')!.textContent = c.name;
  dialog.querySelector<HTMLAnchorElement>('.yt')!.href = hrefOf(c);
  const back = dialog.querySelector<HTMLAnchorElement>('.back')!;
  back.hidden = !c.page;
  if (c.page) {
    back.href = c.page;
    back.textContent = `Ways to back ${c.name}`;
  }
}

function fromCard(a: HTMLAnchorElement): Clip | null {
  const d = a.dataset;
  if (!/^[\w-]{11}$/.test(d.video || '')) return null;
  return {
    id: d.video!,
    title: a.querySelector('.vt')?.textContent?.trim() || a.textContent?.trim() || 'Video',
    name: d.creatorName || '',
    source: d.source || '',
    page: d.page || '',
    short: d.kind === 'short',
  };
}

export function openVideo(a: HTMLAnchorElement, from: string) {
  const c = fromCard(a);
  if (!c) return false;
  last = a;
  const shelf = a.closest<HTMLElement>('[data-shelf]')?.dataset.shelf;
  track('Opened Video', { video_kind: c.short ? 'short' : 'video', source: c.source, opened_from: from, position: Number(a.dataset.pos || 0), ...(shelf ? { shelf } : {}) });
  if (c.short) {
    // The Shorts in the same row or grid that are showing: the viewer starts with this one,
    // goes on to the ones after it, then the ones before it. The tapped Short is always first,
    // so a swipe down on it closes the viewer, as in the app (2026-12-12).
    const row = a.closest('ol, ul');
    const cards = row ? [...row.querySelectorAll<HTMLAnchorElement>('a.vcard[data-kind="short"]')].filter((x) => !x.closest('[hidden], [data-dupe]') || x === a) : [a];
    const at = Math.max(0, cards.indexOf(a));
    const shorts = [...cards.slice(at), ...cards.slice(0, at)].map(fromCard).filter((x): x is Clip => !!x).map(({ short, ...s }): Short => s);
    openViewer(shorts, 0, from, a);
    return true;
  }
  show(c);
  dialog!.showModal();
  dialog!.querySelector<HTMLElement>('.close')!.focus();
  return true;
}

/** "Shuffle Shorts": the viewer on Shorts from every cook, in random order. */
async function startShuffle(button: HTMLElement) {
  if (!(await shuffleShorts('shuffle', button))) {
    location.href = (button as HTMLAnchorElement).href || '/watch/shorts/'; // no list: just go to the page
    return;
  }
  track('Started Shorts Shuffle', { opened_from: button.dataset.shuffle || 'page' });
}

/** Wire every shelf on the page: cards open the player, Back and Forward scroll the row. */
export function initShelves() {
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || (e as MouseEvent).button || (e as MouseEvent).metaKey || (e as MouseEvent).ctrlKey || (e as MouseEvent).shiftKey) return;
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a.vcard');
    if (a) {
      const from = a.closest<HTMLElement>('[data-from]')?.dataset.from || 'page';
      if (openVideo(a, from)) e.preventDefault();
      return;
    }
    const s = (e.target as HTMLElement).closest<HTMLElement>('[data-shuffle]');
    if (s) {
      e.preventDefault();
      startShuffle(s);
      return;
    }
    const w = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-watch-link]');
    if (w) {
      track('Opened Watch', { opened_from: w.dataset.watchLink });
      return;
    }
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.vnav');
    if (b) {
      const t = b.closest('.vshelf')?.querySelector<HTMLElement>('.vtrack');
      if (t) t.scrollBy({ left: t.clientWidth * 0.85 * Number(b.dataset.dir), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  });
  // Show the buttons only where a row is wider than the screen.
  const fit = () => {
    for (const s of document.querySelectorAll<HTMLElement>('.vshelf')) {
      const t = s.querySelector<HTMLElement>('.vtrack');
      const over = !!t && t.scrollWidth > t.clientWidth + 4;
      for (const b of s.querySelectorAll<HTMLButtonElement>('.vnav')) b.hidden = !over;
    }
  };
  fit();
  addEventListener('resize', fit, { passive: true });
  // A thumbnail YouTube doesn't have comes back as its small grey stand-in (120 by 90, with a
  // 404 the browser still draws): the video has gone private or been removed since the weekly
  // crawl, so its card is left out.
  const check = (img: HTMLImageElement) => {
    if (!img.closest('.vcard') || !img.complete || img.naturalWidth !== 120 || img.naturalHeight !== 90) return;
    // The large picture at the top of Watch asks for the bigger thumbnail, which not every
    // video has: fall back to the standard one before giving up on the video.
    if (/\/sddefault\.jpg$/.test(img.src)) img.src = img.src.replace('/sddefault.jpg', '/hqdefault.jpg');
    else {
      const holder = img.closest<HTMLElement>('li, [data-feat]');
      if (holder) holder.hidden = true;
    }
  };
  document.addEventListener('load', (e) => (e.target as HTMLElement).tagName === 'IMG' && check(e.target as HTMLImageElement), true);
  for (const img of document.querySelectorAll<HTMLImageElement>('.vcard img')) check(img);
}
