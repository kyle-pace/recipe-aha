// Some sites put their own name at the end of each recipe's name in their recipe data
// ("Sfenj - Moroccan Donuts — My Moroccan Food", Squarespace's page title copied in). The
// site is already shown beside every result, so it comes off here, at build time, which
// also fixes rows crawled before this (2026-12-06).
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function withoutSiteName(name, site) {
  if (!name || !site) return name;
  const cut = name.replace(new RegExp(`\\s+[|–—-]\\s+${escape(site)}\\s*$`, 'i'), '').trim();
  return cut || name;
}
