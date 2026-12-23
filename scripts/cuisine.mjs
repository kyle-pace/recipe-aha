// Which cuisine a recipe is filed under. Sites write this about 150 different ways
// ("Italian-esque", "American/Chinese", "asian fusioin", "Snanish"), some of them aren't
// cuisines at all ("Christmas", "Dog Food"), and a site with no label of its own gets its
// creator's usual cuisine, which is wrong for the dishes they cook from somewhere else (Hot
// Thai Kitchen's Mapo Tofu). The index build folds all that into the names people would pick.

// Labels as the sites write them, folded into one name. Keys are lowercase.
const FOLD = {
  'american/chinese': 'Chinese American',
  'chinese american': 'Chinese American',
  'chinese-american': 'Chinese American',
  'american chinese': 'Chinese American',
  'american chinese fusion': 'Chinese American',
  'chinese american fusion': 'Chinese American',
  'american-italian': 'Italian American',
  'thai fusion': 'Thai',
  'asian fusion': 'Asian',
  'asian fusioin': 'Asian',
  'southeast asian': 'Asian',
  'pan-asian': 'Asian',
  'pan asian': 'Asian',
  'asian/american': 'Fusion',
  'asian american fusion': 'Fusion',
  'chinese fusion': 'Fusion',
  'fusion japanese': 'Fusion',
  'korean mexican fusion': 'Fusion',
  'western': 'Western', // what the sites wrote; RecipeTin Eats is Australian, so not "American"
  'western food': 'Western',
  'north american': 'American',
  'australia': 'Australian',
  'aussie': 'Australian',
  'italia': 'Italian',
  'snanish': 'Spanish',
  'argentina': 'Argentinian',
  'singapore': 'Singaporean',
  'bali': 'Indonesian',
  'latino': 'Latin American',
  'arabic': 'Middle Eastern',
  'english': 'British',
  'louisiana': 'Cajun',
  'basque country': 'Basque',
  'turkish regional': 'Turkish', // Ozlem's Turkish Table: "Turkish Regional Cuisine - Antakya Cuisine"
  'turkish regional cuisine': 'Turkish',
  'regional turkish': 'Turkish',
  'regional turkish cuisine': 'Turkish',
  'southern turkish': 'Turkish',
  'southern turkish cuisine': 'Turkish',
  'southern turkish cusine': 'Turkish',
  // Hebbar's Kitchen and Spice Up the Curry label by state, city or in Hindi, with many spellings
  ...Object.fromEntries(['karnataka', 'north karnataka', 'south canara', 'mangalore', 'udupi', 'gujarati', 'gujarat', 'gujurati', 'punjabi', 'kerala',
    'andhra', 'andhra pradesh', 'tamil nadu', 'tamil', 'maharashtra', 'maharashtrian', 'bengali', 'hyderabadi', 'rajasthani', 'rajasthan',
    'kashmiri', 'bihari', 'mumbai', 'goan', 'awadhi', 'sindhi', 'uttar pradesh', 'madhya pradesh', 'mughal', 'indian fusion',
    'indian street food', 'mumbai street food', 'chaat', 'indain', 'भारतीय', 'भारतीय स्ट्रीट फूड', 'गुजरात', 'राजस्थान', 'आंध्रा', 'हैदराबादी'].map((k) => [k, 'Indian'])),
  ...Object.fromEntries(['south india', 'south indiain', 'soutn indian', 'दक्षिण भारतीय'].map((k) => [k, 'South Indian'])),
  ...Object.fromEntries(['north india', 'उत्तर भारतीय'].map((k) => [k, 'North Indian'])),
  ...Object.fromEntries(['indo chineese', 'indo-chinease', 'indo-chinese', 'इंडो चीनी'].map((k) => [k, 'Indo Chinese'])),
  ...Object.fromEntries(['interational', 'internatinal', 'internatonal', 'interntional', 'interntaional', 'अंतरराष्ट्रीय'].map((k) => [k, 'International'])),
  ...Object.fromEntries(['fiipino', 'flipino', 'filipink'].map((k) => [k, 'Filipino'])),
  'turkih': 'Turkish',
  'middle easter': 'Middle Eastern',
  'norwesian': 'Norwegian',
  'spainish': 'Spanish',
  'asain': 'Asian',
  'usa': 'American',
  'usa (general)': 'American',
  'colombia': 'Colombian',
  'cubana': 'Cuban',
  'south america': 'South American',
  'american-chinese': 'Chinese American',
  'europian': 'European', // Just One Cookbook's "Europian/Japanese"
  // Cleaned up 2026-12-08 (Kyle: "clean those up"): the same cuisine written two ways, and typos
  'middle east': 'Middle Eastern', // Jewish Food Society, Amira's Pantry
  'eastern europe': 'Eastern European', // Jewish Food Society's regions
  'western europe': 'Western European',
  'north africa': 'North African',
  'south asia': 'South Asian',
  'south and central america': 'Latin American',
  'south africa': 'South African', // Drizzle and Dip
  'north america': 'American', // as 'north american' above
  'ligure': 'Ligurian', // A Small Kitchen in Genoa
  'liguria': 'Ligurian',
  'italian riviera': 'Ligurian',
  'italiana': 'Italian',
  'american + italian': 'Italian American',
  'japanese-western': 'Japanese', // No Recipes: yoshoku
  'japanese-chinese': 'Japanese', // No Recipes: chuka
  'tamilnadu': 'Indian', // Cooking From Heart, as 'tamil nadu' above
  'chettinad': 'Indian',
  'fushion': 'Fusion', // Hungry Lankan
  'continental': 'Western', // Indian sites' word for European-style food
  // More of the same (2026-12-09), each from one site; none has a page of its own yet
  'italian rivera': 'Ligurian',
  'carlo forte': 'Ligurian',
  'andhra': 'Indian',
  'tamil brahmin': 'Indian',
  'maharashtra special': 'Indian',
  'hydrabad': 'Indian',
  'italian-american': 'Italian American',
  'japanese-american': 'Japanese American',
  'north american-japanese': 'Japanese American',
  'japanese & north american': 'Japanese American',
  'caribbean and latin american': 'Caribbean',
  'japanaese': 'Japanese',
  'hawaian': 'Hawaiian',
  'hawaii': 'Hawaiian',
  'spansh': 'Spanish',
  'filippino': 'Filipino',
  'philippine': 'Filipino',
  'morrocan': 'Moroccan',
  'egypttian': 'Egyptian',
  'sri lanken': 'Sri Lankan',
  'hongkong': 'Hong Kong',
  'tex mex': 'Tex-Mex',
  'wales': 'Welsh',
  'kazakhstan': 'Kazakh',
  'uzbekistan': 'Uzbek',
  'iranian': 'Persian',
  'nepalese': 'Nepali',
  'south korean': 'Korean',
  'austria': 'Austrian',
  // One cuisine that had two or three browse pages (2026-12-23). The old addresses forward,
  // astro.config.mjs.
  'new mexico': 'New Mexican', // MJ's Kitchen writes both
  'southwest': 'Southwestern', // Laylita's Recipes
  'south western': 'Southwestern', // RecipeTin Eats
  'southern food': 'Southern', // The Soul Food Pot
  'southern us': 'Southern', // MJ's Kitchen
  'new orleans': 'Creole', // Kenneth Temple, always beside Creole or Cajun
  'united states': 'American', // so it never decides alone, like American (below)
  'greek cuisine (politiki kouzina)': 'Greek', // Kopiaste: the Greek cooking of Istanbul
};
// Labels that aren't a cuisine: the recipe is left without one.
const NOT_A_CUISINE = /^(n|na|n\/a|n\/s|none|other|unknown|island|baked goodies|eggless baking|breads|snacks|appetizers?|fish|diet|vegetarian|festival|experimental|pantry|chutney|local|christmas|easter|holiday( recipes)?|festive|baking|desserts?|dinner|soups?|dog food|vegan|cookies|cakes?|cheesecake|candy|chocolate|donuts|doughnuts|pies?|cupcakes|muffins|scones|smoothies?|drinks|seafood|instant pot|bread|basics|french toast|breakfast|beef|egg|main course|street food|summer( dessert)?|modern|brownies|pudding|ice cream|waffles|barbecue|lemon|steak|campfire|cinnamon rolls|miscellaneous|universal|anime|bbq|tropical!?|any flavour you want!?|gluten[ -]free|best|famous across multiple cuisines|famous all around the world)$/;
// "Thai-ish", "Greek(ish)", "French-style", "Portuguese inspired", "Mediterranean vibes", "Modern Vietnamese".
const HEDGE = /(\s*\(ish\)|-ish|[\s-]*esque|[\s-]+(style|syle|inspired|influence|vibes))$/;

/** A cuisine name from a site's label, or '' when it isn't one. */
export function foldCuisine(label) {
  let key = String(label || '').split(/[,;|]/)[0].trim().toLowerCase();
  key = key.replace(/\s+recipes?$/, '').replace(/\s+cu(i)?sine$/, ''); // Rasa Malaysia: "Thai Recipes"; Cooking From Heart: "Andhra Cuisine"
  if (!key || NOT_A_CUISINE.test(key)) return '';
  if (FOLD[key]) return FOLD[key];
  key = key.replace(/^(modern|contemporary)\s+/, '').replace(HEDGE, '').replace(/\s+[-–—]\s+.*$/, '').trim();
  if (FOLD[key]) return FOLD[key];
  key = key.split('/')[0].trim();
  if (!key || NOT_A_CUISINE.test(key)) return '';
  return (FOLD[key] || key).replace(/\b\w/g, (ch) => ch.toUpperCase()).replace(/ Cuisine$/, '');
}

// A cuisine named in a dish's name. Only where the name leads with it ("Filipino Chicken
// Adobo", "Nasi Goreng (Indonesian Fried Rice)", "Pancit Canton - Filipino…"), and not when
// the next word makes it an ingredient ("Chinese Sausage Fried Rice", "Chinese Broccoli").
export const NAMED = {
  chinese: 'Chinese', cantonese: 'Chinese', sichuan: 'Chinese', japanese: 'Japanese', korean: 'Korean', thai: 'Thai',
  vietnamese: 'Vietnamese', indian: 'Indian', italian: 'Italian', mexican: 'Mexican', french: 'French', greek: 'Greek',
  spanish: 'Spanish', filipino: 'Filipino', malaysian: 'Malaysian', indonesian: 'Indonesian', taiwanese: 'Taiwanese',
  singaporean: 'Singaporean', burmese: 'Burmese', turkish: 'Turkish', lebanese: 'Lebanese', hawaiian: 'Hawaiian',
};
// More cuisines a video's title can name, for Watch only (Kyle, 2026-12-11: Watch's cuisine
// chips weren't "all the cuisines we have"). Every value is a cuisine the recipe index uses.
// Recipes keep NAMED alone: their labels come from the sites first.
export const VIDEO_NAMED = {
  ...NAMED,
  szechuan: 'Chinese', afghan: 'Afghan', algerian: 'Algerian', argentinian: 'Argentinian', armenian: 'Armenian',
  austrian: 'Austrian', brazilian: 'Brazilian', cajun: 'Cajun', caribbean: 'Caribbean', colombian: 'Colombian',
  croatian: 'Croatian', cuban: 'Cuban', czech: 'Czech', egyptian: 'Egyptian', german: 'German', ghanaian: 'Ghanaian',
  hungarian: 'Hungarian', iraqi: 'Iraqi', irish: 'Irish', jamaican: 'Jamaican', jewish: 'Jewish', jordanian: 'Jordanian',
  lao: 'Lao', laotian: 'Lao', moroccan: 'Moroccan', nepali: 'Nepali', nepalese: 'Nepali', nigerian: 'Nigerian',
  norwegian: 'Norwegian', palestinian: 'Palestinian', persian: 'Persian', iranian: 'Persian', peruvian: 'Peruvian',
  polish: 'Polish', portuguese: 'Portuguese', russian: 'Russian', scottish: 'Scottish', somali: 'Somali',
  sudanese: 'Sudanese', swedish: 'Swedish', uzbek: 'Uzbek',
};
export const INGREDIENT_NEXT = /^(sausages?|broccoli|cabbage|greens|chives?|celery|eggplants?|bbq|barbecue|five|5|coffee|basil|chil[ie]s?|chilli|mustard|kale|spinach|leeks?|yams?|okra|pears?|radish|cucumbers?|mint|coriander|oregano|toast|fries|fry|dip|yogh?urt|seasoning|mayo|mayonnaise|sweet|pumpkin|donuts?|doughnuts?|long|soy|tea|peppers?|pepper-\w+|chocolate|dressing|bread|limes?)$/;

// Dishes that belong to one cuisine whoever cooks them. Checked only when a site's usual
// cuisine is all the recipe has to go on.
export const DISHES = [
  [/\bmapo (tofu|dofu|doufu)\b/, 'Chinese'],
  [/\bkung pao\b/, 'Chinese'],
  [/\bchar siu\b/, 'Chinese'],
  [/\bdan dan\b/, 'Chinese'],
  [/\bbibimbap\b/, 'Korean'],
  [/\bbulgogi\b/, 'Korean'],
  [/\bbanh mi\b/, 'Vietnamese'],
  [/\brendang\b/, 'Indonesian'],
  [/(?<!\b(lemon|garlic|honey|brown|herbe?d?|cajun|parmesan|ranch) )\bbutter chicken\b|\btikka masala\b|\bbiryani\b/, 'Indian'],
];

// Dishes plainly from one place, read only for a recipe filed under a broad label (below). Not
// for a site's usual cuisine, where they would move a Singaporean site's laksa to Malaysian.
export const BROAD_DISHES = [
  [/\bpad (thai|see ew|kra pao)\b|\btom (yum|kha)\b|\bkhao soi\b/, 'Thai'],
  [/\bpho\b|\bbun cha\b|\bbanh (xeo|cuon|bao|bot|cam|mi)\b|\bgoi cuon\b/, 'Vietnamese'],
  [/\budon\b|\bsoba\b|\bkatsu\b|\btonkatsu\b|\bkaraage\b|\bokonomiyaki\b|\bonigiri\b|\bmiso soup\b/, 'Japanese'],
  [/\bjapchae\b|\btteokbokki\b|\bkimchi jjigae\b|\bgalbi\b|\bjjigae\b/, 'Korean'],
  [/\badobong\b|\bsinigang\b|\bpancit\b|\blumpia\b|\bkare[ -]kare\b|\bsisig\b/, 'Filipino'], // not "adobo": Mexico has one too
  [/\bnasi lemak\b|\blaksa\b/, 'Malaysian'],
  [/\bnasi goreng\b|\bmie goreng\b|\bgado[ -]gado\b/, 'Indonesian'],
  [/\bchow mein\b|\blo mein\b|\bxiao long bao\b|\bwonton\b|\bcongee\b|\bhot and sour soup\b/, 'Chinese'],
];

/** The cuisine a dish's name leads with, or ''. */
export function cuisineInName(name) {
  const n = String(name || '').toLowerCase();
  for (const part of n.split(/\s*[(\-–—:|]\s*/)) {
    const ws = part.replace(/[^a-z0-9/ -]/g, ' ').trim().split(/[\s/]+/);
    const c = NAMED[ws[0]];
    if (c && !INGREDIENT_NEXT.test(ws[1] || '')) return c;
  }
  // "… - Thai Style", "(Japanese-Style)", "Japanese Style Pepper Steak"
  const styled = n.match(/\b([a-z]+)[\s-]style\b/);
  return (styled && NAMED[styled[1]]) || '';
}

/**
 * A recipe's cuisine: its site's label, folded; or with no label, the site's usual cuisine.
 * The dish's name wins in two cases. When it names the site's usual cuisine, that's what it
 * is, whatever the label says (Sudachi files "Japanese Style Mapo Tofu" under Chinese). And
 * when the site's usual cuisine is all there is to go on, a name that leads with another
 * cuisine, or a dish that belongs to one, is filed there (Hot Thai Kitchen's "Filipino
 * Chicken Adobo" and "Mapo Tofu").
 */
export function cuisineOf(label, usual, name) {
  // A recipe can give several labels ("Central Asian, Uzbek"): the first real cuisine wins.
  let all = String(label || '').split(/\s*[,;|]\s*/).map(foldCuisine).filter(Boolean);
  const fallback = foldCuisine(usual);
  if (all.includes('American')) {
    all = all.filter((c) => c !== 'American'); // never decides alone (above)
    if (!all.length) return fromAmerican(name, fallback);
  }
  const folded = all.find((c) => !isBroad(c) && !/\bfusion\b/i.test(c)) || all[0] || '';
  if (BROAD[folded] !== undefined) return fromBroad(folded, fallback, name);
  if (/\bfusion\b/i.test(folded)) return fromBroad('Fusion', fallback, name); // "Italian-Japanese Fusion", "Fusion (Italian–Korean)"
  const own = folded;
  const cuisine = own || fallback;
  if (!fallback || !name) return cuisine;
  const n = String(name).toLowerCase();
  if (new RegExp(`\\b${fallback.toLowerCase()}\\b`).test(n)) return fallback;
  if (cuisine !== fallback) return cuisine;
  const named = cuisineInName(name);
  if (named) return named;
  for (const [re, c] of DISHES) if (re.test(n)) return c;
  return cuisine;
}

// Labels that name a part of the world or a style rather than a cuisine (Kyle, 2026-12-01:
// "Asian is not a cuisine"). A recipe filed under one is filed instead under the cuisine its
// name says ("Banh Bao (Vietnamese Steamed Pork Buns)") or that its dish belongs to (Pad
// Thai), else its site's usual cuisine when that is one of the cuisines the label covers
// (Vicky Pham's "Asian" recipes are Vietnamese; RecipeTin Eats's are not Australian), else none.
// An empty list means no site's usual cuisine can stand in (International, Fusion).
const ASIA = ['Chinese', 'Japanese', 'Korean', 'Thai', 'Vietnamese', 'Filipino', 'Malaysian', 'Indonesian', 'Taiwanese',
  'Singaporean', 'Burmese', 'Cambodian', 'Lao', 'Indian', 'Sri Lankan', 'Nepali', 'Bangladeshi', 'Pakistani', 'Mongolian', 'Tibetan', 'Assamese'];
const EUROPE = ['French', 'Italian', 'Spanish', 'Greek', 'German', 'British', 'Irish', 'Portuguese', 'Polish', 'Russian', 'Ukrainian',
  'Austrian', 'Swiss', 'Swedish', 'Norwegian', 'Danish', 'Dutch', 'Belgian', 'Hungarian', 'Romanian', 'Basque'];
const LATIN = ['Mexican', 'Colombian', 'Peruvian', 'Brazilian', 'Argentinian', 'Chilean', 'Cuban', 'Venezuelan', 'Puerto Rican'];
const CENTRAL_ASIA = ['Uzbek', 'Kazakh', 'Kyrgyz', 'Tajik', 'Turkmen', 'Afghan', 'Uyghur'];
const BROAD = {
  Asian: ASIA,
  'Central Asian': CENTRAL_ASIA,
  'East Asian': ASIA,
  'Southeast Asian': ASIA,
  'Pan Asian': ASIA,
  European: EUROPE,
  Western: [],
  International: [],
  World: [],
  Fusion: [],
  Global: [],
  Latin: LATIN,
};
export const isBroad = (c) => BROAD[c] !== undefined;

function fromBroad(broad, usual, name) {
  const named = cuisineInName(name);
  if (named) return named;
  const n = String(name || '').toLowerCase();
  for (const [re, c] of [...DISHES, ...BROAD_DISHES]) if (re.test(n)) return c;
  return BROAD[broad].includes(usual) ? usual : '';
}

// American (Kyle, 2026-12-06: "a general catch all and not very accurate"). Recipe plugins
// file every recipe under "American" unless the writer changes it, so Half Baked Harvest's
// Greek Chicken Bowls and Preppy Kitchen's Coq au Vin came in as American, and sites from
// elsewhere use it for anything Western (Rasa Malaysia's Baked Sweet Potato). So the label
// alone never decides. A recipe labelled American goes to its other label if it has one,
// else to the cuisine its name says (anywhere in it) or its dish belongs to (Chicken Katsu is
// Japanese), else to an American sub-cuisine its dish plainly is (gumbo is Cajun), else to
// American when the dish plainly is (meatloaf), else to no cuisine rather than a guess.

// Dishes that are plainly from the United States, and the sub-cuisine where one fits. Only
// read for a recipe labelled American. BBQ isn't a sub-cuisine here (sites' "BBQ" labels
// aren't cuisines, NOT_A_CUISINE), so smoked meats are American.
export const AMERICAN_DISHES = [
  [/\bcajun\b|\bgumbo\b|\bjambalaya\b|\b[eé]touff[eé]e\b|\bboudin\b|\bred beans (and|&) rice\b|\bdirty rice\b|\bbeignets?\b|\bpo'? ?boys?\b|\bmuffuletta\b|\bcrawfish\b|\bcreole\b/, 'Cajun'],
  [/\btex[ -]?mex\b|\bfajitas?\b|\bchimichangas?\b|\bnachos\b|\bqueso\b|\bchili con carne\b|\btexas chili\b|\bfrito pie\b|\btaco (salad|casserole|bake|soup)\b|\b(7|seven)[ -]layer dip\b|\bwalking tacos?\b|\bcrunchwrap\b/, 'Tex-Mex'],
  [/\bhawaiian\b|\bspam musubi\b|\bloco moco\b|\b(ahi|shoyu|tuna|salmon|spicy) poke\b|\bpoke bowls?\b|\bkalua\b|\bhuli[ -]huli\b|\bhaupia\b|\blomi[ -]lomi\b|\bmalasadas?\b/, 'Hawaiian'],
  [/\bsouthern\b|\bbiscuits (and|&|n') gravy\b|\bbuttermilk biscuits?\b|\bgrits\b|\bcollard greens\b|\bhush ?pupp(y|ies)\b|\bchicken (and|&|n') (dumplings|waffles)\b|\bfried green tomatoes\b|\bpimento cheese\b|\bbanana pudding\b|\bsweet tea\b|\bpeach cobbler\b|\bpecan pie\b|\bsweet potato pie\b|\bchess pie\b|\bhoppin'? john\b|\bnashville\b|\bfried chicken\b|\bchicken[ -]fried steak\b|\bcountry[ -]fried steak\b|\bshrimp (and|&) grits\b|\bblack[ -]eyed peas\b/, 'Southern'],
  [/\b(cheese)?burgers?\b|\bhamburgers?\b|\bhot ?dogs?\b|\bcorn ?dogs?\b|\bmummy dogs?\b|\bmac(aroni)? (and|&|n'?) cheese\b|\bmeatloaf\b|\bpot roast\b|\bsloppy joes?\b|\bsalisbury steak\b|\bgrilled cheese\b|\bcheesesteaks?\b|\breubens?\b|\bclub sandwich\b|\bblts?\b|\bbuffalo (wings?|chicken|cauliflower|sauce|dip)\b|\branch\b|\bchowder\b|\blobster rolls?\b|\bcrab cakes?\b|\bcobb salad\b|\bwaldorf salad\b|\bcole ?slaw\b|\bgreen bean casserole\b|\btater tots?\b|\bpot pies?\b|\bcornbread\b|\bbrownies?\b|\bblondies?\b|\bchocolate chip cookies?\b|\bsnickerdoodles?\b|\bwhoopie pies?\b|\bs'?mores\b|\brice krispies?\b|\bkey lime pie\b|\bpumpkin pie\b|\bapple pie\b|\bred velvet\b|\bnew york cheesecake\b|\bbanana bread\b|\bzucchini bread\b|\bpumpkin bread\b|\bcupcakes?\b|\bfunfetti\b|\bmonkey bread\b|\bcobblers?\b|\bbundt\b|\btexas sheet cake\b|\bdump cake\b|\bpoke cake\b|\bpuppy chow\b|\bpeanut butter (and|&) jelly\b|\bpb ?& ?j\b|\beggnog\b|\bcandied yams\b|\bsweet potato casserole\b|\bthanksgiving\b|\bstuffing\b|\bcranberry sauce\b|\bjell-?o\b|\b(7|seven)[ -]layer bars\b|\bmagic bars\b|\bpulled pork\b|\bbrisket\b|\bburnt ends\b|\bbaby back ribs\b|\b3-2-1\b|\bbaked beans\b|\bdeviled eggs\b|\bold fashioned\b|\bmint jul[ei]p\b|\bcosmopolitan\b|\bmanhattan\b|\bchicken nuggets?\b|\bwings\b|\bsliders?\b|\b(beef |pork |short |spare|smoked )?ribs\b|\bonion rings\b|\bcorn on the cob\b|\beggs benedict\b|\bpancakes?\b|\bwaffles?\b|\bpotato salad\b|\bchicken salad\b|\bmilkshakes?\b|\bsmoked (pork|beef|turkey|brisket|chicken)\b|\bpork butt\b|\bturkey\b/, 'American'],
];

/** The American dish a name plainly is, with its sub-cuisine where one fits; else ''. */
export function americanDish(name) {
  const n = String(name || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'");
  for (const [re, c] of AMERICAN_DISHES) if (re.test(n)) return c;
  return '';
}

/** Where a recipe labelled only American goes (above). */
function fromAmerican(name, usual) {
  const n = String(name || '').toLowerCase();
  // A site's usual cuisine named in the dish still wins, as for any label (Pati Jinich's
  // "Overloaded Double Baked Mexican Potatoes" stays Mexican).
  if (usual && new RegExp(`\\b${usual.toLowerCase()}\\b`).test(n)) return usual;
  return cuisineInTitle(name) || americanDish(name) || (/\bamerican\b/.test(n) ? 'American' : '');
}

// A cuisine that is a kind of another (Kyle, 2026-11-30: "ideally we are breaking down cuisine
// into sub cuisines when we can"). Only labels sites really use, each under the cuisine it is a
// regional or diaspora kind of. A national cuisine is never filed under a region ("Lebanese"
// is not under "Middle Eastern"), and nothing is guessed from a dish's name. The index
// publishes the pairs it has recipes for as `cuisineParents`; the app's Browse tab nests them.
// The search still treats each label as its own cuisine: "Indian" does not include "South
// Indian" yet.
export const PARENTS = {
  'South Indian': 'Indian',
  'North Indian': 'Indian',
  'Indo Chinese': 'Indian',
  'Chinese American': 'Chinese',
  Cantonese: 'Chinese',
  Sichuan: 'Chinese',
  'Italian American': 'Italian',
  Tuscan: 'Italian',
  Ligurian: 'Italian',
  Southern: 'American',
  'Tex-Mex': 'American',
  Cajun: 'American',
  Hawaiian: 'American',
  Southwestern: 'American',
  Nyonya: 'Malaysian',
  'Japanese American': 'Japanese',
  Okinawan: 'Japanese',
  Bavarian: 'German',
  Basque: 'Spanish',
};

/** The pairs of `PARENTS` where both the kind and its parent are in `names`. */
export function parentsAmong(names) {
  const have = new Set(names);
  return Object.fromEntries(Object.entries(PARENTS).filter(([kind, parent]) => have.has(kind) && have.has(parent)));
}

/**
 * The cuisine a video's title names anywhere ("How to Make Korean Fried Chicken", "Easy Thai
 * Green Curry"), or a dish that plainly belongs to one ("Bibimbap", "Pad Thai"); else ''.
 * Videos have no label of their own, so Watch goes by this before a channel's usual cuisine
 * (scripts/watch.mjs). Not when the next word makes it an ingredient ("Chinese Broccoli").
 */
export function cuisineInTitle(title, names = NAMED) {
  const n = String(title || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const ws = n.replace(/[^a-z0-9/ -]/g, ' ').split(/[\s/-]+/).filter(Boolean);
  for (let i = 0; i < ws.length; i++) {
    const c = names[ws[i]];
    if (c && !INGREDIENT_NEXT.test(ws[i + 1] || '')) return c;
  }
  for (const [re, c] of [...DISHES, ...BROAD_DISHES]) if (re.test(n)) return c;
  return '';
}
