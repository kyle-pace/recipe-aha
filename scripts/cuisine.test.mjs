// Which cuisine a recipe is filed under (scripts/cuisine.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cuisineInName, cuisineOf, foldCuisine, parentsAmong } from './cuisine.mjs';

test('labels as sites write them fold into one name', () => {
  // 2026-11-19: Hebbar's Kitchen's states, cities, Hindi and misspellings; baking sites' "Cake" and "Cookies"
  for (const label of ['Karnataka', 'Gujurati', 'Mumbai Street Food', 'भारतीय', 'Indain']) assert.equal(foldCuisine(label), 'Indian', label);
  assert.equal(foldCuisine('दक्षिण भारतीय'), 'South Indian');
  assert.equal(foldCuisine('Indo-Chinease'), 'Indo Chinese');
  assert.equal(foldCuisine('Fiipino'), 'Filipino');
  // Labels that praise a dish rather than place it (usability pass, 2026-12-08).
  for (const label of ['Best', 'Famous Across Multiple Cuisines', 'Famous all around the world']) assert.equal(foldCuisine(label), '', label);
  for (const label of ['Cake', 'Cookies', 'Chocolate', 'Main Course', 'Street Food', 'Instant Pot']) assert.equal(foldCuisine(label), '', label);
  assert.equal(foldCuisine('American/Chinese'), 'Chinese American');
  assert.equal(foldCuisine('Italian-esque'), 'Italian');
  assert.equal(foldCuisine('Thai-ish'), 'Thai');
  assert.equal(foldCuisine('Greek(ish)'), 'Greek');
  assert.equal(foldCuisine('French-style'), 'French');
  assert.equal(foldCuisine('Portuguese inspired'), 'Portuguese');
  assert.equal(foldCuisine('Modern Vietnamese'), 'Vietnamese');
  assert.equal(foldCuisine('lebanese'), 'Lebanese');
  assert.equal(foldCuisine('Taiwanese/Chinese'), 'Taiwanese');
});

test('typos are fixed, and "ish" is only cut when it was added', () => {
  assert.equal(foldCuisine('Snanish'), 'Spanish');
  assert.equal(foldCuisine('Turkish Cuisine'), 'Turkish');
  assert.equal(foldCuisine('Thai Recipes'), 'Thai');
  for (const label of ['Southern Turkish Cuisine', 'Regional Turkish Cuisine - Antakya Cuisine', 'Southern Turkish Cusine', 'Turkish cuisine']) assert.equal(foldCuisine(label), 'Turkish', label);
  assert.equal(foldCuisine('Turkish Regional Cuisine - Antakya Cuisine'), 'Turkish');
  assert.equal(foldCuisine('asian fusioin'), 'Asian');
  assert.equal(foldCuisine('Europian/Japanese'), 'European');
  assert.equal(foldCuisine('Spanish'), 'Spanish');
  assert.equal(foldCuisine('British'), 'British');
  assert.equal(foldCuisine('Turkish'), 'Turkish');
});

test('labels that are not a cuisine leave the recipe without one', () => {
  for (const label of ['Christmas', 'Dog Food', 'Baking', 'Desserts', 'Any flavour you want!', 'gluten free', 'Gluten-Free', '']) assert.equal(foldCuisine(label), '', label);
});

test('a site’s usual cuisine does not override a name that leads with another', () => {
  assert.equal(cuisineOf('Thai', 'Thai', 'Filipino Chicken Adobo'), 'Filipino');
  assert.equal(cuisineOf('Thai', 'Thai', 'Nasi Goreng (Indonesian Fried Rice) Recipe'), 'Indonesian');
  assert.equal(cuisineOf('Thai', 'Thai', 'Pancit Canton - Filipino Egg Noodle Stir-Fry'), 'Filipino');
  assert.equal(cuisineOf('Thai', 'Thai', 'Japanese Curry from Scratch!'), 'Japanese');
  assert.equal(cuisineOf('Thai', 'Thai', 'Mapo Tofu'), 'Chinese');
  assert.equal(cuisineOf('', 'Thai', 'Mapo Tofu'), 'Chinese');
});

test('...but a cuisine that only describes an ingredient is not the dish’s cuisine', () => {
  assert.equal(cuisineOf('Thai', 'Thai', 'Chinese Sausage Fried Rice ข้าวผัดกุนเชียง'), 'Thai');
  assert.equal(cuisineOf('Thai', 'Thai', 'Gai Lan Oyster Sauce Stir-Fry (Chinese Broccoli)'), 'Thai');
  assert.equal(cuisineOf('Thai', 'Thai', 'American Fried Rice ข้าวผัดอเมริกัน'), 'Thai');
  assert.equal(cuisineOf('Japanese', 'Japanese', 'Chinese Cabbage and Apple Salad'), 'Japanese');
  assert.equal(cuisineOf('Thai', 'Thai', 'Pad Thai'), 'Thai');
  assert.equal(cuisineInName('Lychee Fried Rice w/ Chinese BBQ Pork'), '');
});

test('a name that says the site’s usual cuisine is that cuisine, whatever the label', () => {
  assert.equal(cuisineOf('Chinese', 'Japanese', 'Japanese Style Mapo Tofu (Mabodofu)'), 'Japanese');
  assert.equal(cuisineOf('Chinese', 'Thai', 'Stir Fried Turnip Cake (lo bak go) - Thai Style'), 'Thai');
});

test('a site’s own label stands when the site has no usual cuisine, or the name says nothing', () => {
  assert.equal(cuisineOf('Chinese', '', 'Japanese Style Mapo Tofu'), 'Chinese');
  assert.equal(cuisineOf('Chinese', 'Japanese', 'Ebi Chili'), 'Chinese');
  assert.equal(cuisineOf('', '', 'Mapo Tofu'), '');
});

test('sub-cuisines: only pairs the index has both halves of', async () => {
  const { PARENTS, parentsAmong } = await import('./cuisine.mjs');
  assert.deepEqual(parentsAmong(['Indian', 'South Indian', 'Cantonese']), { 'South Indian': 'Indian' });
  assert.deepEqual(parentsAmong([]), {});
  // A parent is never itself filed under something, so the list is one level deep
  for (const parent of Object.values(PARENTS)) assert.equal(PARENTS[parent], undefined, parent);
});

test('broad labels are not cuisines: the name, the dish or a fitting site default decides, else none', () => {
  // Kyle, 2026-12-01: "Asian is not a cuisine".
  assert.equal(cuisineOf('Asian', 'Vietnamese', 'Air Fryer Lemongrass Pork Ribs'), 'Vietnamese', 'a site whose usual cuisine is Asian keeps it');
  assert.equal(cuisineOf('Asian', '', 'Banh Bao (Vietnamese Steamed Pork Buns)'), 'Vietnamese', 'the name says it');
  assert.equal(cuisineOf('Asian', '', 'Weeknight 20 Minute Pad Thai'), 'Thai', 'the dish belongs to one place');
  assert.equal(cuisineOf('Asian', '', 'Asian Beef Bowls'), '', 'nothing to go on: no cuisine');
  assert.equal(cuisineOf('Asian', 'French', 'Asian Glazed Salmon'), '', 'a usual cuisine from elsewhere does not stand in');
  assert.equal(cuisineOf('Western', '', 'Chicken Pot Pie'), '');
  assert.equal(cuisineOf('International', 'Indian', 'Pasta in Red Sauce'), '', 'International never takes the site default');
  assert.equal(cuisineOf('Asian Fusion', 'Japanese', 'Mentaiko Pasta'), 'Japanese');
  assert.equal(cuisineOf('Fusion', '', 'Kimchi Quesadillas'), '');
  assert.equal(cuisineOf('Italian-Japanese Fusion', 'Japanese', 'Mentaiko Spaghetti'), '', 'a named fusion is a fusion too');
  assert.equal(cuisineOf('Japanese Fusion', '', 'Japanese Curry Doria'), 'Japanese', 'the name still decides');
  assert.equal(cuisineOf('Thai', '', 'Pad Thai'), 'Thai', 'a real label is untouched');
  assert.equal(cuisineOf('Central Asian, Uzbek', '', 'Plov'), 'Uzbek', 'the first real cuisine among several labels');
  assert.equal(cuisineOf('Central Asian, Kazakh, Russian, Uzbek', '', 'Manti'), 'Kazakh');
  assert.equal(cuisineOf('Central Asian', '', 'Samsa'), '', 'a broad label alone');
});

test('"American" never decides alone: the dish does, else no cuisine', () => {
  // 2026-12-06 (Kyle: "a general catch all"): recipe plugins label everything American.
  assert.equal(cuisineOf('American', '', 'Greek Chicken Bowls'), 'Greek'); // Half Baked Harvest
  assert.equal(cuisineOf('American', '', 'Instant Pot Sticky Korean Chicken'), 'Korean'); // the name, anywhere in it
  assert.equal(cuisineOf('American', '', 'Chicken Katsu'), 'Japanese'); // a dish that belongs to one place
  assert.equal(cuisineOf('American', '', 'Banana Muffins'), ''); // nothing to go on: none, not a guess
  assert.equal(cuisineOf('American', '', 'Baked Sweet Potato'), ''); // Rasa Malaysia's "anything Western"
  assert.equal(cuisineOf('American, Italian', '', 'Butternut Squash Lasagna'), 'Italian'); // the other label stands
  assert.equal(cuisineOf('American', 'Mexican', 'Overloaded Double Baked Mexican Potatoes'), 'Mexican');
  assert.equal(cuisineOf('American', '', 'Chocolate Chip Pancakes with Mexican Chocolate'), 'American'); // an ingredient, not the dish
  assert.equal(cuisineOf('American', '', 'French Fry Cheese Pizza'), '');
  assert.equal(cuisineOf('American', '', 'Lemon Butter Chicken Piccata'), ''); // not the Indian dish
});

test('an American dish goes to its sub-cuisine where one fits, else American', () => {
  assert.equal(cuisineOf('American', '', "Mrs. Mooney's Secret Gumbo"), 'Cajun');
  assert.equal(cuisineOf('American', '', 'Skillet Green Chile Chicken Fajitas'), 'Tex-Mex');
  assert.equal(cuisineOf('American', '', 'Hawaiian Spam and Egg Musubi'), 'Hawaiian');
  assert.equal(cuisineOf('American', '', 'Biscuits and Gravy Recipe'), 'Southern');
  assert.equal(cuisineOf('American', '', 'Beef Salisbury Steak Recipe'), 'American');
  assert.equal(cuisineOf('American', '', 'Easy Brownies'), 'American');
  assert.equal(cuisineOf('American', '', 'Strawberry Poke Cake'), 'American'); // poke cake isn't Hawaiian poke
  assert.equal(cuisineOf('American', '', 'American Goulash'), 'American');
});

test('the messy labels cleaned up on 2026-12-08 fold into one name or none', () => {
  const cases = {
    'Middle East': 'Middle Eastern', 'Eastern Europe': 'Eastern European', 'Western Europe': 'Western European',
    'North Africa': 'North African', 'South Asia': 'South Asian', 'South And Central America': 'Latin American',
    'South Africa': 'South African', Ligure: 'Ligurian', Liguria: 'Ligurian', 'Italian Riviera': 'Ligurian',
    Italiana: 'Italian', 'American + Italian': 'Italian American', 'Japanese-Western': 'Japanese',
    'Japanese-Chinese': 'Japanese', Tamilnadu: 'Indian', 'Andhra Cuisine': 'Indian', Chettinad: 'Indian', Fushion: 'Fusion',
    Continental: 'Western', 'North America': 'American', N: '', Na: '', 'N/A': '', Island: '', 'Baked Goodies': '',
  };
  for (const [label, want] of Object.entries(cases)) assert.equal(foldCuisine(label), want, label);
  assert.deepEqual(parentsAmong(['Ligurian', 'Italian']), { Ligurian: 'Italian' });
});

test('more labels that are not cuisines, and more spellings (2026-12-09)', () => {
  for (const label of ['N/S', 'Unknown', 'Eggless Baking', 'Vegetarian', 'Diet', 'Snacks', 'Breads', 'Fish', 'Experimental', 'Modern Pantry']) assert.equal(foldCuisine(label), '', label);
  for (const [label, want] of [['Japanaese', 'Japanese'], ['Hawaian', 'Hawaiian'], ['Morrocan', 'Moroccan'], ['Filippino', 'Filipino'], ['Tex Mex', 'Tex-Mex'],
    ['Italian Rivera', 'Ligurian'], ['Japanese-American', 'Japanese American'], ['Indian – Rajasthani', 'Indian'], ['Bengali Cuisine', 'Indian'], ['Southern Turkish Cusine', 'Turkish']]) assert.equal(foldCuisine(label), want, label);
});

test('one cuisine written several ways gets one page (2026-12-23)', async () => {
  for (const [label, want] of [['New Mexico', 'New Mexican'], ['Southwest', 'Southwestern'], ['South Western', 'Southwestern'], ['Southwestern', 'Southwestern'],
    ['Southern Food', 'Southern'], ['Southern US', 'Southern'], ['New Orleans', 'Creole'], ['United States', 'American'],
    ['Greek Cuisine (Politiki Kouzina)', 'Greek'], ['Other', '']]) assert.equal(foldCuisine(label), want, label);
  assert.equal(cuisineOf('New Mexico, Southwestern', '', 'Red Chile Sauce'), 'New Mexican');
  assert.equal(cuisineOf('United States', '', 'Easy to make Chef’s Salad'), '', 'read like American: never alone');
  assert.deepEqual(parentsAmong(['American', 'Southwestern']), { Southwestern: 'American' });
  // Every address that went away forwards somewhere: to the cuisine it joined, or to the full list.
  const { default: config } = await import('../astro.config.mjs');
  for (const [from, to] of Object.entries({ 'new-mexico': '/cuisine/new-mexican/', southwest: '/cuisine/southwestern/', 'south-western': '/cuisine/southwestern/',
    'southern-food': '/cuisine/southern/', 'southern-us': '/cuisine/southern/', 'new-orleans': '/cuisine/creole/', 'united-states': '/cuisine/american/',
    'greek-cuisine-politiki-kouzina': '/cuisine/greek/', other: '/browse/' })) assert.equal(config.redirects[`/cuisine/${from}`], to, from);
});
