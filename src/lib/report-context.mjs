// What a "Report a problem" link carries to the contact form (/contact/): the kind to start on
// and the search or recipe the person was
// looking at. It rides in sessionStorage (this tab only, gone when it closes), written at the
// moment of the click, so the words of a search never go into a link's address or an
// attribute, where analytics could see them (AGENTS.md, "Autocapture never carries typed words").
// Read once by the report page (src/scripts/contact.ts) and then removed.

export const REPORT_KEY = 'recipe-aha-report';

/** Keep what the report is about. `ctx`: { from, kind?, search?, recipe?: {key,name,link,source}, page?, problem? } */
export function rememberReport(ctx, storage = globalThis.sessionStorage) {
  try {
    storage.setItem(REPORT_KEY, JSON.stringify({ ...ctx, at: Date.now() }));
  } catch {}
}

/** Take it back, once, if it's from the last half hour. */
export function takeReport(storage = globalThis.sessionStorage, now = Date.now()) {
  try {
    const raw = storage.getItem(REPORT_KEY);
    storage.removeItem(REPORT_KEY);
    const ctx = raw ? JSON.parse(raw) : null;
    if (!ctx || typeof ctx !== 'object' || now - Number(ctx.at) > 30 * 60 * 1000) return null;
    return ctx;
  } catch {
    return null;
  }
}
