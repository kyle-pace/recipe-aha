// Topics on Watch (added 2026-12-03, Kyle: Watch "feels like there's not much content when in
// reality there is"): kinds of dish and kinds of cooking, found in video titles. Each is a
// shelf on /watch/ (src/lib/watch.ts, at build time) and a "See all" at /watch/?topic=<id>
// (src/scripts/watch-search.ts, in the browser), so both read this one list.
//
// A title matches when one of `words` is in it as a whole word (accents off, any case). A guess from titles, like everything else on Watch: a video called "Sunday
// Dinner" says nothing, and is only found by its cook or by search. Keep the list to things
// people cook; add `season` (months, 1 to 12) for a topic that only shows part of the year.
// `not` lists phrases taken out of the title before matching ("rice noodles" isn't Rice), so a
// title that also says the word on its own still counts.

/** @type {{ id: string, name: string, words: string[], not?: string[], season?: number[] }[]} */
// The first LINE of these (in this order, the ones in season) are the words under Watch's
// search box; every one is a shelf and a list.
export const TOPICS = [
  { id: 'dumplings', name: 'Dumplings', words: ['dumpling', 'dumplings', 'gyoza', 'wonton', 'wontons', 'momo', 'momos', 'mandu', 'pierogi', 'potsticker', 'potstickers', 'xiao long bao', 'jiaozi', 'siu mai', 'shumai', 'har gow'] },
  { id: 'noodles', name: 'Noodles', words: ['noodle', 'noodles', 'ramen', 'udon', 'soba', 'lo mein', 'chow mein', 'pho', 'pad thai', 'pad see ew', 'japchae', 'pancit', 'laksa', 'dan dan', 'yakisoba', 'naengmyeon', 'chow fun'] },
  { id: 'curry', name: 'Curries', words: ['curry', 'curries', 'masala', 'korma', 'vindaloo', 'dal fry', 'dal tadka', 'dal makhani', 'tadka dal', 'sambar', 'rendang', 'kare', 'gulai', 'kuzhambu', 'kurma'] },
  { id: 'soup', name: 'Soups and stews', words: ['soup', 'soups', 'stew', 'stews', 'chowder', 'jjigae', 'sinigang', 'tom yum', 'tom kha', 'pozole', 'gumbo', 'bisque', 'congee', 'jook', 'avgolemono'] },
  { id: 'rice', name: 'Rice', words: ['rice', 'biryani', 'pilaf', 'pulao', 'risotto', 'paella', 'onigiri', 'donburi', 'bibimbap', 'arroz', 'jollof', 'kimbap', 'gimbap', 'sushi'], not: ['rice noodle', 'rice noodles', 'rice cake', 'rice cakes', 'rice paper', 'rice vinegar', 'rice flour', 'rice wine', 'rice krispie', 'rice krispies', 'rice cooker'] },
  { id: 'stir-fry', name: 'Stir-fries', words: ['stir fry', 'stir fried', 'stir-fry', 'stir-fried', 'stirfry', 'wok'] },
  { id: 'bread', name: 'Bread', words: ['bread', 'breads', 'loaf', 'focaccia', 'sourdough', 'buns', 'naan', 'paratha', 'bagel', 'bagels', 'brioche', 'challah', 'pita', 'tortillas', 'flatbread', 'milk bread', 'pandesal', 'tsoureki'], not: ['bread pudding', 'breadcrumbs', 'spring rolls', 'egg rolls', 'cinnamon rolls'] },
  { id: 'cakes', name: 'Cakes', words: ['cake', 'cakes', 'cupcake', 'cupcakes', 'cheesecake', 'chiffon', 'pound cake', 'bundt'], not: ['pancake', 'pancakes', 'rice cake', 'rice cakes', 'fish cake', 'fish cakes', 'crab cakes'] },
  { id: 'cookies', name: 'Cookies and bars', words: ['cookie', 'cookies', 'brownie', 'brownies', 'blondies', 'biscotti', 'shortbread', 'bars', 'macarons', 'snickerdoodles'] },
  { id: 'pastry', name: 'Pies and pastry', words: ['pie', 'pies', 'tart', 'tarts', 'pastry', 'pastries', 'croissant', 'croissants', 'galette', 'puff pastry', 'danish', 'baklava', 'strudel', 'turnovers', 'empanada', 'empanadas', 'spanakopita'], not: ['shepherd’s pie', "shepherd's pie", 'cottage pie', 'pot pie'] },
  { id: 'desserts', name: 'Desserts', words: ['dessert', 'desserts', 'ice cream', 'pudding', 'mochi', 'custard', 'flan', 'halo halo', 'panna cotta', 'tiramisu', 'mousse', 'sorbet', 'leche flan', 'bingsu', 'daifuku', 'kheer', 'halwa'] },
  { id: 'grill', name: 'Grilling and barbecue', words: ['grill', 'grilled', 'grilling', 'bbq', 'barbecue', 'barbeque', 'kebab', 'kebabs', 'skewers', 'yakitori', 'satay', 'souvlaki', 'galbi', 'kalbi', 'inihaw', 'tandoori', 'smoked', 'smoker'] },
  { id: 'seafood', name: 'Fish and seafood', words: ['fish', 'shrimp', 'prawn', 'prawns', 'salmon', 'crab', 'squid', 'calamari', 'clams', 'mussels', 'scallops', 'seafood', 'tuna', 'cod', 'octopus', 'lobster', 'sardines', 'mackerel', 'halibut', 'tilapia', 'snapper', 'sea bass'], not: ['fish sauce'] },
  { id: 'tofu', name: 'Tofu', words: ['tofu', 'tempeh', 'yuba'] },
  { id: 'eggs', name: 'Eggs', words: ['egg', 'eggs', 'omelette', 'omelet', 'frittata', 'tamagoyaki', 'shakshuka', 'quiche', 'gyeran'], not: ['eggplant', 'eggplants', 'egg rolls', 'egg roll'] },
  { id: 'breakfast', name: 'Breakfast', words: ['breakfast', 'brunch', 'pancake', 'pancakes', 'waffle', 'waffles', 'french toast', 'granola', 'oatmeal', 'porridge', 'crepes', 'crêpes'] },
  { id: 'street-food', name: 'Street food', words: ['street food', 'street style', 'tteokbokki', 'takoyaki', 'okonomiyaki', 'tacos', 'pani puri', 'chaat', 'vada pav', 'banh mi', 'arepas'] },
  { id: 'pickles', name: 'Pickles and ferments', words: ['kimchi', 'pickle', 'pickles', 'pickled', 'ferment', 'fermented', 'fermenting', 'kombucha', 'sauerkraut', 'achar', 'tsukemono'] },
  { id: 'sauces', name: 'Sauces and dressings', words: ['sauce recipe', 'sauces', 'dressing', 'dressings', 'chutney', 'salsa', 'pesto', 'chili oil', 'chili crisp', 'vinaigrette', 'aioli', 'tzatziki', 'hummus', 'dip'] },
  { id: 'basics', name: 'Skills and basics', words: ['knife', 'knife skills', 'how to cut', 'how to chop', 'how to slice', 'how to dice', 'basics', 'beginner', 'beginners', 'technique', 'techniques', 'tips', 'mistakes', 'explained', 'guide', 'the science', 'everything you need to know'] },
  { id: 'chicken', name: 'Chicken', words: ['chicken', 'wings', 'drumsticks', 'karaage', 'tinola'], not: ['chicken stock', 'chicken broth', 'chicken bouillon', 'chicken powder'] },
  { id: 'beef', name: 'Beef', words: ['beef', 'steak', 'steaks', 'brisket', 'bulgogi', 'short ribs', 'oxtail', 'burger', 'burgers', 'meatballs', 'ribeye', 'bistec'], not: ['beef broth', 'beef stock'] },
  { id: 'pork', name: 'Pork', words: ['pork', 'bacon', 'ham', 'char siu', 'chashu', 'pork belly', 'lechon', 'carnitas', 'sausage', 'sausages', 'tonkatsu', 'spare ribs', 'samgyeopsal'] },
  { id: 'vegetables', name: 'Vegetables', words: ['vegetarian', 'vegan', 'plant based', 'plant-based', 'veggie', 'veggies', 'vegetable', 'vegetables', 'eggplant', 'mushroom', 'mushrooms', 'cabbage', 'spinach', 'cauliflower', 'broccoli', 'zucchini', 'potato', 'potatoes', 'squash', 'pumpkin', 'okra', 'greens'], not: ['vegetable oil', 'vegetable stock', 'vegetable broth', 'pumpkin spice'] },
  { id: 'salads', name: 'Salads', words: ['salad', 'salads', 'slaw', 'coleslaw', 'som tam', 'kachumber'], not: ['salad dressing'] },
  { id: 'pasta', name: 'Pasta', words: ['pasta', 'spaghetti', 'lasagna', 'lasagne', 'carbonara', 'mac and cheese', 'gnocchi', 'ravioli', 'penne', 'fettuccine', 'linguine', 'orzo', 'rigatoni', 'macaroni', 'pastitsio', 'bolognese'] },
  { id: 'sandwiches', name: 'Sandwiches, burgers and pizza', words: ['sandwich', 'sandwiches', 'burger', 'burgers', 'pizza', 'pizzas', 'grilled cheese', 'sando', 'toastie', 'panini', 'calzone', 'sloppy joes'] },
  { id: 'spicy', name: 'Spicy', words: ['spicy', 'chili', 'chilli', 'chile', 'gochujang', 'sichuan', 'szechuan', 'mala', 'fiery', 'jalapeno', 'habanero', 'hot sauce', 'buldak', 'vindaloo', 'sambal'], not: ['chili oil', 'chili crisp', 'not spicy'] },
  { id: 'fried', name: 'Fried and crispy', words: ['fried', 'crispy', 'crunchy', 'karaage', 'tempura', 'fritters', 'fritter', 'katsu', 'tonkatsu', 'deep fry', 'deep fried', 'deep-fried', 'pakora', 'pakoras', 'lumpia', 'tostones', 'croquettes', 'korokke', 'bhaji'], not: ['stir fried', 'stir-fried', 'fried rice', 'pan fried', 'pan-fried'] },
  { id: 'braise', name: 'Braises and roasts', words: ['braised', 'braise', 'braising', 'slow cooker', 'slow cooked', 'slow-cooked', 'slow-cooker', 'roast', 'roasted', 'roasting', 'pot roast', 'casserole', 'dutch oven', 'confit', 'stifado', 'jorim', 'kalbi jjim', 'galbijjim', 'ossobuco', 'pot au feu', 'coq au vin', 'bourguignon'] },
  { id: 'snacks', name: 'Snacks and party food', words: ['snack', 'snacks', 'appetizer', 'appetizers', 'starter', 'starters', 'party', 'finger food', 'nachos', 'chips', 'popcorn', 'mezze', 'meze', 'tapas', 'canapes', 'samosa', 'samosas', 'spring rolls', 'egg rolls'] },
  { id: 'drinks', name: 'Drinks', words: ['drink', 'drinks', 'cocktail', 'cocktails', 'latte', 'smoothie', 'smoothies', 'lemonade', 'milk tea', 'boba', 'chai', 'lassi', 'horchata', 'hot chocolate', 'eggnog', 'punch', 'iced tea', 'matcha latte', 'coffee', 'sangria', 'margarita'] },
  { id: 'chocolate', name: 'Chocolate', words: ['chocolate', 'cocoa', 'ganache', 'fudge', 'truffles', 'brownie', 'brownies'] },
  { id: 'comfort', name: 'Comfort food', words: ['comfort food', 'cozy', 'cosy', 'hearty', 'cheesy', 'mac and cheese', 'pot pie', 'shepherd’s pie', "shepherd's pie", 'mashed potatoes', 'meatloaf', 'casserole'] },
  { id: 'classics', name: 'The classics', words: ['classic', 'classics', 'authentic', 'traditional', 'grandma', "grandma's", 'family recipe', 'old school', 'old-school', 'the original', 'like my mom', "mom's", 'heritage'] },
  { id: 'meal-prep', name: 'Meal prep and lunches', words: ['meal prep', 'make ahead', 'make-ahead', 'batch', 'freezer', 'lunch', 'lunchbox', 'lunch box', 'bento', 'leftovers', 'leftover'] },
  { id: 'budget', name: 'On a budget', words: ['budget', 'cheap', 'pantry', 'frugal', 'inexpensive', 'affordable', 'cheapest', '$1', '$5', '$10'] },
  { id: 'quick', name: 'Quick cooking', words: ['5 minute', '5 minutes', '5-minute', '10 minute', '10 minutes', '10-minute', '15 minute', '15 minutes', '15-minute', '20 minute', '20 minutes', '20-minute', '30 minute', '30 minutes', '30-minute', 'quick', 'weeknight', 'one pot', 'one-pot', 'one pan', 'sheet pan'] },
  { id: 'holiday', name: 'For the holidays', words: ['christmas', 'holiday', 'holidays', 'thanksgiving', 'gingerbread', 'new year', 'noche buena', 'hanukkah', 'latkes', 'eggnog', 'yule', 'stollen', 'panettone', 'fruitcake', 'turkey'], season: [11, 12] },
];

/** How many topics are named under the search box. */
export const LINE = 16;

/**
 * Themes (2026-12-04, Kyle: "theming them sometimes"): three topics shown together under one
 * heading, high on Watch, one theme a week (themeFor), from the ones in season. Change the
 * list freely; a theme needs three topic ids from TOPICS.
 * @type {{ id: string, name: string, line: string, topics: string[], season?: number[] }[]}
 */
export const THEMES = [
  { id: 'winter-warmers', name: 'Winter warmers', line: 'Soups, curries and slow braises for cold nights.', topics: ['soup', 'curry', 'braise'], season: [11, 12, 1, 2, 3] },
  { id: 'holiday-baking', name: 'Holiday baking', line: 'Cookies, cakes and pies for the weeks of baking ahead.', topics: ['cookies', 'cakes', 'pastry'], season: [11, 12] },
  { id: 'noodle-night', name: 'Noodle night', line: 'Noodles, dumplings and the broths they swim in.', topics: ['noodles', 'dumplings', 'soup'] },
  { id: 'weeknight', name: 'Weeknight dinners', line: 'Quick, one-pan and on the table before the rice is done.', topics: ['quick', 'stir-fry', 'chicken'] },
  { id: 'learn', name: 'Learn something new', line: 'Knife work, the science of it, and the basics done right.', topics: ['basics', 'sauces', 'bread'] },
  { id: 'vegetables', name: 'Vegetables', line: 'Vegetables, tofu and salads that make the meal.', topics: ['vegetables', 'tofu', 'salads'] },
  { id: 'street-food', name: 'A street food tour', line: 'Fried, spicy and handheld, from stalls around the world.', topics: ['street-food', 'fried', 'snacks'] },
  { id: 'grill-season', name: 'Grill season', line: 'Fire, smoke and the salads and drinks that go with them.', topics: ['grill', 'salads', 'drinks'], season: [5, 6, 7, 8, 9] },
  { id: 'brunch', name: 'Slow weekend mornings', line: 'Pancakes, eggs and something baked.', topics: ['breakfast', 'eggs', 'bread'] },
  { id: 'sweet', name: 'Something sweet', line: 'Desserts, chocolate and a tin of cookies.', topics: ['desserts', 'chocolate', 'cookies'] },
  { id: 'comfort', name: 'Comfort food', line: 'Rich, cheesy, hearty and worth it.', topics: ['comfort', 'pasta', 'rice'] },
  { id: 'meat', name: 'From the butcher', line: 'Beef, pork and chicken, cooked well.', topics: ['beef', 'pork', 'chicken'] },
];

/** The ISO week number of a date ("2026-12-04"). */
export function weekOf(date) {
  const d = new Date(`${String(date).slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return 0;
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const first = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((d.getTime() - first.getTime()) / 86400000 - 3 + ((first.getUTCDay() + 6) % 7)) / 7);
}

/** This week's theme: the themes in season take turns, one a week. */
export function themeFor(date) {
  const now = THEMES.filter((t) => inSeason(t, date));
  return now.length ? now[weekOf(date) % now.length] : null;
}

/** Lower case, accents off, curly quotes made straight, so titles and words compare. */
export function plain(text = '') {
  return String(text)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘]/g, "'")
    .toLowerCase();
}

const escape = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// One pattern per topic, each word whole ("pie" isn't "piece"). Built once; the words are
// plain strings, so the patterns hold no repeats that could stall.
const compiled = new Map(
  TOPICS.map((t) => [
    t.id,
    {
      yes: new RegExp(`(^|[^\\p{L}\\p{N}])(${t.words.map((w) => escape(plain(w))).join('|')})(?=$|[^\\p{L}\\p{N}])`, 'u'),
      no: t.not?.length ? new RegExp(`(^|[^\\p{L}\\p{N}])(${t.not.map((w) => escape(plain(w))).join('|')})(?=$|[^\\p{L}\\p{N}])`, 'gu') : null,
    },
  ]),
);

/** Whether a video's title is about this topic. */
export function inTopic(id, title) {
  const c = compiled.get(id);
  if (!c) return false;
  // The exceptions are taken out first, so "Rice Noodle Soup" isn't Rice but "Curry and Rice
  // in the Rice Cooker" still is.
  const t = c.no ? plain(title).replace(c.no, '$1 ') : plain(title);
  return c.yes.test(t);
}

/** The topics a video's title is about. */
export const topicsOf = (title) => TOPICS.filter((t) => inTopic(t.id, title)).map((t) => t.id);

/** Whether a topic is in season for a date ("2026-12-03"); topics with no season always are. */
export function inSeason(topic, date) {
  if (!topic.season) return true;
  const m = Number(String(date).slice(5, 7));
  return topic.season.includes(m);
}
