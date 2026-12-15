// "New from your cooks": the weekly push to the app (Kyle, 2026-12-13). One message to every
// phone that turned it on (FCM topic `weekly`), carrying every cook who posted this week. The
// app's notification extension (recipe-aha-app, App/Notifications) rewrites it on the phone to
// name only the cooks that person starred, so which cooks someone starred never leaves the phone.
// When none of theirs posted, the phone shows the text written here, about the week as a whole.
//
// Reads the live index (what the app will load when the push is tapped):
//   recipes: index.fresh (published in the week up to the latest crawl, scripts/fresh.mjs)
//   videos:  index.videos.rows published in that same week
// A cook is a site's id, or a channel's own id when it has no site (as the app's Favorites).

/** The week's new things per cook: [{ id, name, recipes, videos }], most first. */
export function weekByCook(index) {
  const crawled = index.crawled || index.built;
  if (!crawled) return [];
  const weekStart = new Date(Date.parse(crawled) - 6 * 864e5).toISOString().slice(0, 10);
  const cooks = new Map();
  const add = (id, name, key) => {
    if (!id) return;
    const c = cooks.get(id) || { id, name, recipes: 0, videos: 0 };
    c[key]++;
    cooks.set(id, c);
  };
  for (const pos of index.fresh || []) {
    const row = index.recipes?.[pos];
    const src = Array.isArray(row) ? index.sources?.[row[0]] : null;
    if (src) add(src.id, src.name, 'recipes');
  }
  const channels = index.videos?.sources || [];
  for (const row of index.videos?.rows || []) {
    if (!Array.isArray(row)) continue;
    const ch = channels[row[0]];
    const date = String(row[3] || '').slice(0, 10);
    if (!ch || !date || date < weekStart || date > crawled) continue;
    const site = ch.site ? index.sources?.find((s) => s.id === ch.site) : null;
    add(site ? site.id : ch.id, site ? site.name : ch.name, 'videos');
  }
  return [...cooks.values()].sort((a, b) => b.recipes + b.videos - (a.recipes + a.videos) || a.name.localeCompare(b.name));
}

const plural = (n, word) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;

// APNs allows 4 KB for the whole payload; keep the cook list well under it.
const MAX_COOKS_BYTES = 2800;

/** The FCM message, or null when there's nothing new this week. */
export function weeklyMessage(index, { topic = 'weekly' } = {}) {
  const cooks = weekByCook(index);
  if (!cooks.length) return null;
  const recipes = cooks.reduce((n, c) => n + c.recipes, 0);
  const videos = cooks.reduce((n, c) => n + c.videos, 0);
  const what = [recipes && plural(recipes, 'new recipe'), videos && plural(videos, 'new video')].filter(Boolean).join(' and ');
  // Read on its own by anyone none of whose starred cooks posted.
  const body = `${what} this week from ${plural(cooks.length, 'cook')}.`;
  const list = [];
  for (const c of cooks) {
    const entry = { id: c.id, name: c.name, ...(c.recipes ? { recipes: c.recipes } : {}), ...(c.videos ? { videos: c.videos } : {}) };
    if (JSON.stringify([...list, entry]).length > MAX_COOKS_BYTES) break;
    list.push(entry);
  }
  const week = index.crawled || index.built;
  return {
    topic,
    notification: { title: 'New this week', body },
    data: { kind: 'weekly', message_id: `weekly-${week}`, open: 'new', cooks: JSON.stringify(list) },
    // mutable-content lets the app's extension rewrite it; the collapse id keeps a resend from
    // showing twice.
    apns: {
      headers: { 'apns-collapse-id': `weekly-${week}` },
      payload: { aps: { sound: 'default', 'mutable-content': 1, 'thread-id': 'weekly' } },
    },
  };
}
