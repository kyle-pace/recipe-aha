// "New this week": recipes their cook published in the week up to the latest crawl, by the
// date the site itself gives (`p` in data/<id>.json, read by crawler/lib/published.mjs).
// Until 2026-12-08 it was what the crawler first found that week, so a newly added cook's
// whole back catalogue could fill it (about 2,700 recipes on the 2026-12-06 crawl). A recipe
// whose page gives no date is never counted as new: better left out than guessed.
//
//   items: [{ i: position in index.recipes, p: 'YYYY-MM-DD' or '', photo: bool }]
//   crawled: the latest crawl's day, 'YYYY-MM-DD'
// Returns the positions, newest first, then ones with a photo.
export function freshRows(items, crawled) {
  if (!crawled) return [];
  const weekStart = new Date(Date.parse(crawled) - 6 * 864e5).toISOString().slice(0, 10);
  return items
    .filter((x) => x.p && x.p >= weekStart && x.p <= crawled)
    .sort((a, b) => b.p.localeCompare(a.p) || Number(b.photo) - Number(a.photo) || a.i - b.i)
    .map((x) => x.i);
}

// Which sources tell us when their recipes were published, from what the crawler has read
// since it started looking (a recipe it hasn't refetched since has no `p` at all).
// { checked: sources with any recipe read for a date, undated: names of those with none dated }
export function dateCoverage(bySource) {
  const checked = [];
  const undated = [];
  for (const [name, { looked, dated }] of bySource) {
    if (!looked) continue;
    checked.push(name);
    if (!dated) undated.push(name);
  }
  return { checked, undated };
}
