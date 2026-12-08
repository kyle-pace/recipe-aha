// Watch's search and "See all" (added 2026-12-03, Kyle: Watch should feel as big as it is,
// "and we should have search as well"). On /watch/, an address with q, topic, cook, cuisine or
// all shows a grid of every video that fits instead of the shelves; the inline script at the
// top of the page switches the layout before it paints, so nothing moves.
//
//   ?q=dumplings          every word in the title, or the cook's name ("maangchi")
//   ?topic=noodles        a topic from src/lib/watch-topics.mjs
//   ?cook=<creator id>    one cook's videos
//   ?cuisine=Korean       videos whose title names it, and those of cooks who mostly cook it
//   ?all=1                everything, newest first
//   &kind=short           start on Shorts instead of videos
//
// The list is public/i/watch.<hash>.json (scripts/watch.mjs buildCatalog), about 700 KB
// compressed, fetched only when it's needed (a search, a "See all", or the box getting focus)
// and then cached for good. Everything happens on the device: what's typed is never sent
// anywhere, never written into an attribute, and the results block is masked from
// autocapture (data-amp-mask).
//
// Events (nothing typed):
//   Searched Videos     result_count, short_count (sent on Enter, not as you type)
//   Opened Video List   list_kind (topic, cook, cuisine, all), list_id (the topic's id, the
//                       creator's id, the cuisine's name, or "all"), opened_from (topics,
//                       shelf, cooks, results), result_count, short_count
//   Changed Filter      filter_name: video_kind, filter_value: video or short
//   Opened More Shelves shelf_count (shelves showing after), left_count (still in the pool)
//   Shuffled Shelves    shelf_count
//   Opened Video        opened_from: watch_search (src/scripts/player.ts)
import { track } from 'kp-design/analytics';
import { TOPICS, inTopic, plain } from '../lib/watch-topics.mjs';

type Row = [number, string, string, string, number, number?];
type Channel = { id: string; name: string; creator: string; cuisine?: string };
type Video = { id: string; title: string; t: string; ch: Channel; date: string; short: boolean; cuisine: string };
type Want = { q: string; topic: string; cook: string; cuisine: string; all: boolean; kind: 'video' | 'short' };

const PAGE = 48;
const page = document.querySelector<HTMLElement>('[data-page="watch"]');
const box = document.querySelector<HTMLInputElement>('#w-q');
const out = document.querySelector<HTMLElement>('#w-results');
const file = page?.dataset.all || '';

let rows: Video[] | null = null;
let loading: Promise<Video[]> | null = null;
let shown = PAGE;
let kind: 'video' | 'short' = 'video';
let lastWant = '';

const slug = (id: string) => id.replace(/-yt$/, '');
const pageOf = (ch: Channel) => `/creators/${slug(ch.creator || ch.id)}/`;

function load(): Promise<Video[]> {
  loading ||= fetch(file)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((w: any) => {
      const chans: Channel[] = Array.isArray(w?.channels) ? w.channels : [];
      const list: Row[] = Array.isArray(w?.rows) ? w.rows : [];
      const cuisines: string[] = Array.isArray(w?.cuisines) ? w.cuisines : [];
      const vids: Video[] = [];
      for (const r of list) {
        // One bad row is skipped, not fatal.
        if (!Array.isArray(r) || !chans[r[0]] || !/^[\w-]{11}$/.test(String(r[2])) || typeof r[1] !== 'string') continue;
        vids.push({ id: r[2], title: r[1], t: plain(r[1]), ch: chans[r[0]], date: String(r[3] || ''), short: !!r[4], cuisine: typeof r[5] === 'number' ? cuisines[r[5]] || '' : '' });
      }
      return (rows = vids);
    })
    .catch(() => {
      loading = null;
      return [] as Video[];
    });
  return loading;
}

function wantFrom(params: URLSearchParams): Want | null {
  const w: Want = {
    q: (params.get('q') || '').slice(0, 120).trim(),
    topic: params.get('topic') || '',
    cook: params.get('cook') || '',
    cuisine: params.get('cuisine') || '',
    all: params.get('all') === '1',
    kind: params.get('kind') === 'short' ? 'short' : 'video',
  };
  if (w.topic && !TOPICS.some((t) => t.id === w.topic)) w.topic = '';
  return w.q || w.topic || w.cook || w.cuisine || w.all ? w : null;
}

/** Words to look for: plain, split on anything that isn't a letter or number. */
const termsOf = (q: string) => plain(q).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** A title's words, plain, with a plural's "s" off as well, so "dumpling" finds "dumplings". */
function hasWord(t: string, w: string, last: boolean): boolean {
  const words = t.split(/[^\p{L}\p{N}]+/u);
  return words.some((x) => x === w || x === `${w}s` || x === `${w}es` || (w.endsWith('s') && x === w.slice(0, -1)) || (last && w.length >= 3 && x.startsWith(w)));
}

// How many titles each word is in, worked out once per list. A word from a cook's name only
// stands for the cook when few titles use it: "maangchi" or "kenji" does, but "thai" doesn't,
// so "pad thai" no longer finds Hot Thai Kitchen's pad see ew (usability pass, 2026-12-08:
// Watch said 53 for "pad thai" where the search's Videos tab said 49).
const RARE_IN_TITLES = 30;
let titleWords: { list: Video[]; n: Map<string, number> } | null = null;
function titleCount(list: Video[], w: string): number {
  if (titleWords?.list !== list) {
    const n = new Map<string, number>();
    for (const v of list) for (const x of new Set(v.t.split(/[^\p{L}\p{N}]+/u))) n.set(x, (n.get(x) || 0) + 1);
    titleWords = { list, n };
  }
  return titleWords.n.get(w) || 0;
}

/** Whether the words name this cook: every word of the name typed, or one that few titles use. */
function namesCook(terms: string[], name: string[], list: Video[]): boolean {
  const said = (x: string) => terms.some((w) => x === w || (w.length >= 3 && x.startsWith(w)));
  const own = name.filter((x) => !['the', 'of', 'and', 'a', 'with'].includes(x));
  return own.every(said) || own.some((x) => said(x) && titleCount(list, x) < RARE_IN_TITLES);
}

function find(want: Want, list: Video[]): Video[] {
  if (want.topic) return list.filter((v) => inTopic(want.topic, v.title));
  if (want.cook) return list.filter((v) => (v.ch.creator || v.ch.id) === want.cook);
  // A video's own cuisine (scripts/watch.mjs videoCuisine), not where its cook lives.
  if (want.cuisine) return list.filter((v) => v.cuisine === want.cuisine);
  if (want.all) return list;
  const terms = termsOf(want.q);
  if (!terms.length) return [];
  const phrase = terms.join(' ');
  const scored: [number, Video][] = [];
  for (const v of list) {
    // Each word in the title, or in the cook's name: "maangchi kimchi" is Maangchi's kimchi.
    const name = plain(v.ch.name).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const cook = namesCook(terms, name, list);
    let inTitle = 0;
    let ok = true;
    for (let i = 0; i < terms.length && ok; i++) {
      const w = terms[i];
      if (hasWord(v.t, w, i === terms.length - 1)) inTitle++;
      else if (!cook || !name.some((x) => x === w || (w.length >= 3 && x.startsWith(w)))) ok = false;
    }
    if (!ok) continue;
    scored.push([inTitle * 2 + (v.t.includes(phrase) ? 2 : 0) + (v.t.startsWith(terms[0]) ? 1 : 0), v]);
  }
  // Best match first, then newest (the list is newest first, and the sort keeps that order).
  return scored.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

const nameOfTopic = (id: string) => TOPICS.find((t) => t.id === id)?.name || id;
const count = (n: number, one: string, many: string) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

function headingFor(want: Want, list: Video[]): string {
  if (want.topic) return nameOfTopic(want.topic);
  if (want.cook) return list[0] ? `From ${list[0].ch.name}` : 'From this cook';
  if (want.cuisine) return `${want.cuisine} cooking`;
  if (want.all) return 'Every video';
  return `“${want.q}”`;
}

function card(v: Video, pos: number): HTMLLIElement {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.className = 'vcard';
  a.href = v.short ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`;
  a.dataset.video = v.id;
  a.dataset.kind = v.short ? 'short' : 'video';
  a.dataset.source = v.ch.creator || v.ch.id;
  a.dataset.creatorName = v.ch.name;
  a.dataset.page = pageOf(v.ch);
  a.dataset.pos = String(pos);
  const img = document.createElement('img');
  img.src = `https://i.ytimg.com/vi/${v.id}/${v.short ? 'hqdefault' : 'mqdefault'}.jpg`;
  img.alt = '';
  img.width = v.short ? 480 : 320;
  img.height = v.short ? 360 : 180;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  const t = document.createElement('span');
  t.className = 'vt';
  t.textContent = v.title;
  const m = document.createElement('span');
  m.className = 'vm';
  m.textContent = `${v.ch.name}${v.date ? `, ${dateWords(v.date)}` : ''}`;
  a.append(img, t, m);
  li.append(a);
  return li;
}

function dateWords(d: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  const date = new Date(`${d}T12:00:00Z`);
  const md = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return d.slice(0, 4) === String(new Date().getUTCFullYear()) ? md : `${md}, ${d.slice(0, 4)}`;
}

/** Shelves or results, from the address. Returns what was found, for the events. */
async function render(params = new URLSearchParams(location.search), focus = false) {
  if (!page || !out) return null;
  const want = wantFrom(params);
  if (!want) {
    page.dataset.mode = 'shelves';
    out.hidden = true;
    return null;
  }
  page.dataset.mode = 'results';
  out.hidden = false;
  const key = JSON.stringify({ ...want, kind: undefined });
  if (key !== lastWant) {
    shown = PAGE;
    kind = want.kind;
    lastWant = key;
  }
  const h = out.querySelector<HTMLElement>('#w-results-h')!;
  const said = out.querySelector<HTMLElement>('.w-said')!;
  if (!rows) said.textContent = 'Loading the videos…';
  const list = await load();
  if (!rows) {
    said.textContent = 'The videos didn’t load this time. Refresh the page to try again.';
    return null;
  }
  const found = find(want, list);
  const videos = found.filter((v) => !v.short);
  const shorts = found.filter((v) => v.short);
  if (kind === 'video' && !videos.length && shorts.length) kind = 'short';
  if (kind === 'short' && !shorts.length && videos.length) kind = 'video';
  const now = kind === 'short' ? shorts : videos;

  h.textContent = headingFor(want, found);
  said.textContent = found.length
    ? `${count(videos.length, 'video', 'videos')} and ${count(shorts.length, 'Short', 'Shorts')}.`
    : want.q
      ? 'No videos have that in their title. Try a shorter word, or one of the topics.'
      : 'No videos here. Try one of the topics.';
  for (const b of out.querySelectorAll<HTMLButtonElement>('[data-kind-pick]')) {
    const k = b.dataset.kindPick as 'video' | 'short';
    b.setAttribute('aria-pressed', String(k === kind));
    b.querySelector('span')!.textContent = (k === 'short' ? shorts : videos).length.toLocaleString('en-US');
    b.hidden = !found.length;
  }
  const grid = out.querySelector<HTMLOListElement>('.vgrid')!;
  grid.classList.toggle('tall', kind === 'short');
  grid.replaceChildren(...now.slice(0, shown).map((v, i) => card(v, i + 1)));
  const more = out.querySelector<HTMLButtonElement>('.w-more')!;
  more.hidden = now.length <= shown;
  more.textContent = `Show more (${(now.length - shown).toLocaleString('en-US')} left)`;
  out.querySelector<HTMLElement>('.w-none')!.hidden = !!found.length;
  if (focus) h.focus({ preventScroll: false });
  return { want, videos: videos.length, shorts: shorts.length };
}

function go(params: URLSearchParams, push: boolean) {
  const url = params.toString() ? `/watch/?${params}` : '/watch/';
  if (push) history.pushState({ watch: 1 }, '', url);
  else history.replaceState({ watch: 1 }, '', url);
}

const listKind = (w: Want) => (w.topic ? 'topic' : w.cook ? 'cook' : w.cuisine ? 'cuisine' : 'all');
const listId = (w: Want) => w.topic || w.cook || w.cuisine || 'all';

/**
 * "More shelves" and "Different shelves" (2026-12-04, Kyle: more carousels, "and having a
 * way to rotate them out"). The page carries every shelf; the ones not showing wait in the
 * hidden pool. More brings four in at random; Different puts every drawn shelf back and
 * draws again, the way the inline script did before the page painted.
 */
/** A video shows once: a later shelf skips one an earlier shelf has (as the page's inline script does). */
function dedupe() {
  const seen = new Set<string>();
  for (const a of page!.querySelectorAll<HTMLElement>('.w-feat:not([hidden]) .vcard, .w-shelves .vshelf .vcard')) {
    if (a.closest('.pool')) continue;
    a.closest('li')?.toggleAttribute('data-dupe', seen.has(a.dataset.video || ''));
    seen.add(a.dataset.video || '');
  }
}

function initShelfControls() {
  const slots = page?.querySelector<HTMLElement>('.w-slots');
  const pool = page?.querySelector<HTMLElement>('.pool');
  const more = page?.querySelector<HTMLButtonElement>('[data-more-shelves]');
  const again = page?.querySelector<HTMLButtonElement>('[data-again]');
  const said = page?.querySelector<HTMLElement>('[data-shelves-said]');
  if (!slots || !pool || !more || !again) return;
  const shuffle = <T,>(a: T[]) => a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
  const inPool = () => [...pool.querySelectorAll<HTMLElement>(':scope > [data-pool]')];
  const showing = () => slots.querySelectorAll('.vshelf').length;
  const update = () => {
    const left = inPool().length;
    more.hidden = left === 0;
  };
  update();
  more.addEventListener('click', () => {
    const add = shuffle(inPool()).slice(0, 4);
    for (const s of add) {
      const holder = document.createElement('div');
      holder.className = 'slot';
      holder.dataset.extra = '';
      holder.append(s);
      slots.append(holder);
    }
    update();
    dedupe();
    add[0]?.querySelector<HTMLElement>('h2, h3')?.setAttribute('tabindex', '-1');
    add[0]?.querySelector<HTMLElement>('h2, h3')?.focus();
    if (said) said.textContent = `${add.length} more shelves.`;
    track('Opened More Shelves', { shelf_count: showing(), left_count: inPool().length });
  });
  again.addEventListener('click', () => {
    for (const extra of slots.querySelectorAll<HTMLElement>('[data-extra]')) {
      const s = extra.querySelector('[data-pool]');
      if (s) pool.append(s);
      extra.remove();
    }
    for (const kind of ['topic', 'cuisine', 'creator']) {
      const places = [...slots.querySelectorAll<HTMLElement>(`.slot[data-slot="${kind}"]`)];
      for (const p of places) for (const s of p.querySelectorAll('[data-pool]')) pool.append(s);
      const pick = shuffle(inPool().filter((s) => s.dataset.pool === kind)).slice(0, places.length);
      places.forEach((p, i) => pick[i] && p.append(pick[i]));
    }
    update();
    dedupe();
    slots.scrollIntoView({ block: 'start' });
    const first = slots.querySelector<HTMLElement>('.vshelf h2');
    first?.setAttribute('tabindex', '-1');
    first?.focus({ preventScroll: true });
    if (said) said.textContent = 'Different shelves.';
    track('Shuffled Shelves', { shelf_count: showing() });
  });
}

export function initWatchSearch() {
  if (!page || !out) return;
  initShelfControls();
  const start = wantFrom(new URLSearchParams(location.search));
  if (box && start?.q) box.value = start.q;
  // Arriving on a list (a "See all", a topic, a cook): say which, once it has loaded.
  render().then((r) => {
    if (!r || r.want.q) return;
    const from = sessionStorage.getItem('watch-list-from') || 'link';
    sessionStorage.removeItem('watch-list-from');
    track('Opened Video List', { list_kind: listKind(r.want), list_id: listId(r.want), opened_from: from, result_count: r.videos, short_count: r.shorts });
  });

  // Fetch the list the moment someone looks like they'll search, so the first answer is quick.
  box?.addEventListener('focus', () => void load(), { once: true });

  // As you type: the results follow, and the address with them (replaced, not a new step).
  let timer = 0;
  box?.addEventListener('input', () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      const q = box.value.trim();
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (q && kind === 'short') params.set('kind', 'short');
      go(params, false);
      render(params);
    }, 220);
  });
  box?.closest('form')?.addEventListener('submit', async (e) => {
    if (!box.value.trim()) return;
    e.preventDefault();
    const params = new URLSearchParams({ q: box.value.trim() });
    const hidden = box.form?.querySelector<HTMLInputElement>('input[name="kind"]');
    if (hidden?.value === 'short' || kind === 'short') params.set('kind', 'short');
    if (location.pathname !== '/watch/') {
      location.href = `/watch/?${params}`; // the Shorts page sends its search here
      return;
    }
    go(params, true);
    const r = await render(params, true);
    if (r) track('Searched Videos', { result_count: r.videos, short_count: r.shorts });
  });

  out.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-kind-pick]');
    if (b) {
      kind = b.dataset.kindPick as 'video' | 'short';
      shown = PAGE;
      const params = new URLSearchParams(location.search);
      if (kind === 'short') params.set('kind', 'short');
      else params.delete('kind');
      go(params, false);
      render(params);
      track('Changed Filter', { filter_name: 'video_kind', filter_value: kind });
      return;
    }
    if ((e.target as HTMLElement).closest('.w-more')) {
      const grid = out.querySelector('.vgrid')!;
      const first = grid.children.length;
      shown += PAGE;
      render().then(() => grid.children[first]?.querySelector<HTMLElement>('a')?.focus());
      return;
    }
    const clear = (e.target as HTMLElement).closest<HTMLAnchorElement>('.w-clear');
    if (clear && !(e as MouseEvent).metaKey && !(e as MouseEvent).ctrlKey) {
      e.preventDefault();
      if (box) box.value = '';
      go(new URLSearchParams(), true);
      render();
      box?.focus();
    }
  });

  // Topics, "See all" and the list of cooks: on this page they redraw in place; from another
  // page they're plain links. Either way, say where the list was opened from.
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-list-kind]');
    if (!a || (e as MouseEvent).metaKey || (e as MouseEvent).ctrlKey || (e as MouseEvent).shiftKey) return;
    const from = a.closest('.w-topics') ? 'topics' : a.closest('.w-cooks') ? 'cooks' : a.closest('#w-results') ? 'results' : 'shelf';
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname) {
      sessionStorage.setItem('watch-list-from', from);
      return;
    }
    e.preventDefault();
    if (box) box.value = '';
    go(url.searchParams, true);
    render(url.searchParams, true).then((r) => {
      if (r) track('Opened Video List', { list_kind: listKind(r.want), list_id: listId(r.want), opened_from: from, result_count: r.videos, short_count: r.shorts });
    });
    scrollTo({ top: 0 });
  });

  addEventListener('popstate', () => {
    const w = wantFrom(new URLSearchParams(location.search));
    if (box) box.value = w?.q || '';
    lastWant = '';
    render();
  });
}
