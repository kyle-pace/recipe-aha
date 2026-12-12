// The 404 page's help (src/pages/404.astro): the words in the address go in the search box,
// and a page that moved gets a link to where it went (src/lib/not-found.mjs).
//
// Event: "Used Not Found Page" (`action`: search, moved, browse, watch, creators, saved,
// report; `path_kind`: explore, creators, cuisine, course, with, watch, browse, other;
// `had_words`: whether the box was filled from the address). Never the address or the words.
import { track } from 'kp-design/analytics';
import { movedTo, wordsIn, pathKind } from '../lib/not-found.mjs';
import { rememberReport } from '../lib/report-context.mjs';

const path = location.pathname;
const kind = pathKind(path);

const moved = movedTo(path);
if (moved) {
  const link = document.getElementById('moved-link') as HTMLAnchorElement;
  link.href = moved.href;
  link.textContent = moved.text;
  document.getElementById('moved')!.hidden = false;
}

const box = document.getElementById('nf-q') as HTMLInputElement;
const words = moved ? '' : wordsIn(path);
if (words && !box.value) {
  box.value = words;
  document.getElementById('nf-from')!.hidden = false;
}

const form = document.querySelector<HTMLFormElement>('.nf-search')!;
form.addEventListener('submit', (e) => {
  // An empty box goes to the search page's home rather than "/?q=".
  if (!box.value.trim()) {
    e.preventDefault();
    location.href = '/';
  }
  track('Used Not Found Page', { action: 'search', path_kind: kind, had_words: !!words });
});

for (const a of document.querySelectorAll<HTMLAnchorElement>('.not-found a[data-nf]')) {
  a.addEventListener('click', () => {
    if (a.dataset.nf === 'report') rememberReport({ from: 'not_found', kind: 'broken', page: path.slice(0, 200) });
    track('Used Not Found Page', { action: a.dataset.nf, path_kind: kind, had_words: !!words });
  });
}
