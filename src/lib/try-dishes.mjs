// The home page's dish ideas. Four are drawn at random on every visit, so a refresh brings new
// ones. Dishes are specific (not "salad" or "soup"), from many cuisines and courses; one only
// shows when it finds at least TRY_MIN recipes, so an idea never lands on a thin page.
// The page (src/pages/index.astro) filters by TRY_MIN at build time and draws the four in an
// inline script before the first paint, so the line is there before the index arrives
// (usability pass, 2026-12-08: the home page was blank under the box until then).
export const TRY = [
  'mapo tofu', 'pad thai', 'dumplings', 'green curry', 'fried rice', 'scones', 'ramen', 'noodle soup',
  'meatballs', 'pancakes', 'cheesecake', 'udon', 'teriyaki', 'katsu', 'tacos', 'tom yum', 'chow mein',
  'miso soup', 'mochi', 'bao', 'kimchi', 'lasagna', 'congee', 'risotto', 'brownies', 'lo mein',
  'spring rolls', 'satay', 'pho', 'granola', 'massaman', 'roast chicken', 'banana bread', 'galette',
  'larb', 'focaccia', 'dal', 'shakshuka', 'carbonara', 'enchiladas', 'chili', 'stir fry', 'cookies',
];
export const TRY_SHOWN = 4;
export const TRY_MIN = 5;
