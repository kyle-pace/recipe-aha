// Pull down to close (Kyle, 2026-12-12: "when you open a video you should be able to swipe
// down to close it"). Used by the video player (player.ts) and the Shorts viewer
// (shorts-viewer.ts) on touch screens. A drag that starts downward, while `canStart()` says
// yes, moves `move` with the finger; let go past `CLOSE_AT` pixels (or with a quick flick) and
// `close()` runs, otherwise it slides back. A drag that starts sideways or upward is left to
// the page, so scrolling and the Shorts swipe work as before.
//
// Touches on YouTube's player never reach this page (it is another site's frame), so the drag
// has to start on the title, the buttons or the space around the video. The Shorts viewer also
// watches for the stretch past the top that Safari shows when a drag over the video pulls the
// list down (`overPull`).
//
// No event: closing already sends "Closed Shorts Viewer", and how it closed isn't a question
// the numbers need to answer yet.

const CLOSE_AT = 90;
/** Pixels per millisecond: a flick this fast closes even when it's short. */
const FLICK = 0.6;

type Options = {
  /** Whether a downward drag that starts now should close (the list is at its top, say). */
  canStart: () => boolean;
  /** What moves with the finger. */
  move: HTMLElement;
  close: () => void;
};

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function pullToClose(box: HTMLElement, { canStart, move, close }: Options) {
  let state: 'off' | 'maybe' | 'pull' = 'off';
  let x0 = 0;
  let y0 = 0;
  let t0 = 0;
  let dy = 0;

  const settle = () => {
    move.style.transition = still() ? '' : 'transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1)';
    move.style.transform = '';
    delete box.dataset.pulling;
  };

  box.addEventListener(
    'touchstart',
    (e) => {
      state = e.touches.length === 1 && canStart() ? 'maybe' : 'off';
      if (state === 'off') return;
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      t0 = e.timeStamp;
      dy = 0;
    },
    { passive: true },
  );

  box.addEventListener(
    'touchmove',
    (e) => {
      if (state === 'off' || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - x0;
      dy = e.touches[0].clientY - y0;
      if (state === 'maybe') {
        if (dy > 10 && dy > Math.abs(dx) * 1.2) {
          state = 'pull';
          move.style.transition = 'none';
          box.dataset.pulling = '';
        } else if (Math.abs(dx) > 10 || dy < -10) {
          state = 'off';
          return;
        } else return;
      }
      e.preventDefault(); // the page doesn't scroll while it's being pulled
      move.style.transform = `translateY(${Math.max(0, dy)}px)`;
    },
    { passive: false },
  );

  const end = (e: TouchEvent) => {
    if (state !== 'pull') {
      state = 'off';
      return;
    }
    state = 'off';
    const fast = dy > 30 && dy / Math.max(1, e.timeStamp - t0) > FLICK;
    if (e.type === 'touchend' && (dy > CLOSE_AT || fast)) {
      close();
      move.style.transition = '';
      move.style.transform = '';
      delete box.dataset.pulling;
    } else settle();
  };
  box.addEventListener('touchend', end);
  box.addEventListener('touchcancel', end);
}

/** For a list that Safari stretches past its top: true once it's pulled far enough to close. */
export const overPull = (list: HTMLElement) => list.scrollTop < -CLOSE_AT;
