// The text reader for blogs with no recipe data (crawler/lib/page.mjs). The samples keep the
// shape of real pages (Blogger, a WordPress recipe plugin with no schema, Squarespace) with
// the writing cut down.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recipeFromPage, flip, postText } from '../lib/page.mjs';
import { extractRecipe } from '../lib/extract.mjs';

const BLOGGER = `<html><head><meta property="og:title" content="Haanh aaru Maah - Duck in Lentil"/>
<meta property="og:image" content="https://blogger.googleusercontent.com/img/duck.jpg"/></head><body>
<div class='sidebar'><h2>Blog Archive</h2><ul><li>2013 (4)</li><li>2012 (9)</li></ul></div>
<div class='post-body entry-content'>Haanh and Maah features in many a form in Assam.<br/><br/>
<b>Ingredients:</b><br/>1. Duck Meat - 1 Kg Chopped, I prefer small pieces, you pick yours.<br/>
2. Black Lentil - 1 Cup, soaked for minimum 8 hours.<br/>3. Onions - 1 big, Chopped.<br/>
4. Ginger Garlic Paste - 2 table spoon<br/>5. Fresh Cummin and Red Chilly Paste - 2 table spoon.<br/>
6. Salt and turmeric - to taste<br/>7. Oil - 2 table spoon.<br/><br/><b>Method:</b><br/>
Heat the pot and add oil. Add 3 and 4. When this is light brown, add meat and lentil.<br/>
Now add about 2 cups of water and cover with the lid.</div>
<div class='post-footer'>Posted by Aakhol Ghor</div>
<div id='comments'><p>Ingredients: 2 cups of great service</p><p>2 tbsp of spam</p></div></body></html>`;

const LIST_NAME_FIRST = `<html><head><meta property="og:title" content="Fish with Tomato and Green Peas"/></head><body>
<div class='post-body entry-content'><h3>Fish with Tomato and Green Peas</h3><ul>
<li>Rohu fish - 4-5 pieces (250 grams)</li><li>Tomato - 3</li><li>Green Peas - A handful</li><li>Onion - 1</li>
<li>Soya sauce - 1 tbsp</li><li>Cumin powder - 1 tsp</li></ul><ol>
<li>Add Turmeric powder and Salt to the Fish pieces, mix well and shallow fry in oil</li>
<li>Add Onion and Spring onion to the same oil and fry till golden brown</li>
<li>Cut the Tomatoes to very small pieces and add along with the Green peas</li></ol></div></body></html>`;

const PLUGIN = `<html><head><meta property="og:title" content="Tuna, Dried Lime, Za&#8217;atar &amp; Cinnamon Stew | Dine with Dina"/>
<meta property="og:site_name" content="Dine with Dina"/></head><body><main>
<h2>Ingredients:</h2><div class="ingredients-container"><div class="ingredient-item"><label><input type="checkbox"/><span class="ingredient-text">500g Fresh or Frozen Tuna Chunks</span></label></div>
<div class="ingredient-item"><label><span class="ingredient-text">1 Small Onion (Cut into Slices)</span></label></div>
<div class="ingredient-item"><label><span class="ingredient-text">1/2 TSP Turmeric</span></label></div>
<div class="ingredient-item"><label><span class="ingredient-text">2 Cinnamon Sticks</span></label></div>
<div class="ingredient-item"><label><span class="ingredient-text">4 Dried Limes</span></label></div>
<div class="ingredient-item"><label><span class="ingredient-text">1 tbsp Za&#8217;atar Leaves</span></label></div></div>
<h2>Method:</h2><p>Add all of your ingredients except the tuna to a big saucepan.</p></main></body></html>`;

const ESSAY = `<html><head><meta property="og:title" content="NOWROZ STORIES: MY AFGHAN AMERICAN LIFE — Blog"/></head><body><article>
<p>We came to California in 1979 with 2 suitcases and 3 children.</p><p>Every spring my mother set out 7 dishes.</p>
<p>She was 40 years old and had 5 sisters.</p></article></body></html>`;

// The Sudanese Kitchen (Webflow): no <main> or <article>, the ingredients in an <aside> inside an
// ingredients card, and a zero-width joiner before most amounts.
const WEBFLOW_ASIDE = `<html><head><title>Bufteik Jidad</title><meta content="Bufteik Jidad" property="og:title"/>
<meta content="https://cdn.prod.website-files.com/64856fe1e99be77562669a9c/bufteik.jpg" property="og:image"/></head><body>
<div><a><div>Sudanese<br/>Kitchen</div></a><nav><a>About</a><a>Recipe Archive</a></nav></div>
<div><h2>Bufteik Jidad</h2><div>Chicken Escalopes</div><p>Crispy breaded boneless chicken fillets.</p>
<p>The name <em>bufteik</em> is borrowed from the French word for a thinly cut beefsteak.</p></div>
<section><div><h3>Ingredients</h3></div><div class="card cc-ingredients u-shadow"><aside><ul>
<li><sub>1¼Kg</sub> boneless skinless chicken breasts, rinsed and trimmed of excess fat</li>
<li><strong><sub>250g</sub> </strong> plain flour</li><li>‍<strong><sub>2</sub> </strong>tbsp mayonnaise</li>
<li>‍<strong><sub>2</sub> </strong>tbsp thick yoghurt</li><li><strong><sub>1</sub> </strong>lime, juiced</li>
<li><strong><sub>400g</sub> </strong> plain breadcrumbs</li><li><strong><sub>4</sub> </strong>large eggs, beaten</li></ul></aside></div>
<div><h3>Directions</h3><p>Butterfly each chicken breast, using a sharp knife to cut into the side lengthwise.</p>
<p>Heat the oil in a large, deep-frying pan on a medium heat until hot.</p></div></section>
<div><h5>Also check...</h5><a><h6>Salatat Banjar</h6></a></div><section><div>© 2025</div></section></body></html>`;

test('page: a Webflow recipe whose ingredients sit in an aside, with zero-width marks before the amounts', () => {
  const r = recipeFromPage(WEBFLOW_ASIDE, 'https://www.sudanese.kitchen/recipe/bufteik-jidad', { defaultCuisine: 'Sudanese' });
  assert.equal(r.n, 'Bufteik Jidad');
  assert.equal(r.c, 'Sudanese');
  assert.ok(r.i.includes('mayonnaise') && r.i.includes('plain flour') && r.i.includes('eggs'));
  assert.ok(!r.i.some((x) => /\u200d/.test(x)), 'no zero-width marks left');
  assert.ok(!JSON.stringify(r).includes('Butterfly each'), 'never the method');
});

test('page: a Squarespace title whose site name follows an em dash loses it', () => {
  const html = `<html><head><meta property="og:title" content="Sardine Tagine  &mdash; My Moroccan Food "/><meta property="og:site_name" content="My Moroccan Food"/></head><body>
<article><div class="body entry-content"><h3><strong>INGREDIENTS</strong></h3><h3><em>Serves 4</em></h3><ul>
<li><p>1kg fresh sardines, deboned and cleaned</p></li><li><p>3 tablespoons preserved lemon flesh</p></li><li><p>3 large potatoes, thinly sliced</p></li>
<li><p>3 large tomatoes sliced</p></li><li><p>1 large zucchini, sliced</p></li></ul><h3><strong>METHOD</strong></h3>
<p>• Cover the dish with foil and place in the warm oven for 30 to 35 minutes.</p></div></article><footer>© My Moroccan Food</footer></body></html>`;
  const r = recipeFromPage(html, 'https://www.mymoroccanfood.com/home/sardine-tagine-with-charmoula');
  assert.equal(r.n, 'Sardine Tagine');
  assert.ok(r.i.includes('fresh sardines') && r.i.includes('zucchini'));
});

test('page: a sidebar aside still ends the post', () => {
  const t = postText('<main><p>2 cups rice</p></main><aside class="sidebar"><p>3 tbsp spam</p></aside>');
  assert.ok(t.includes('rice') && !t.includes('spam'));
});

test('page: a Blogger post written as numbered "name - amount" lines, comments left out', () => {
  const r = recipeFromPage(BLOGGER, 'https://aakholghor.blogspot.com/2013/11/duck.html');
  assert.equal(r.n, 'Haanh aaru Maah - Duck in Lentil');
  assert.deepEqual(r.i.slice(0, 3), ['chopped duck meat', 'black lentil', 'onions']);
  assert.equal(r.img, 'https://blogger.googleusercontent.com/img/duck.jpg');
  assert.ok(!r.i.some((x) => /spam|service/.test(x)), 'nothing from the comments');
  assert.equal(r.c, undefined);
  assert.ok(!('method' in r) && !JSON.stringify(r).includes('Heat the pot'), 'never the method');
});

test('page: a list of "name - amount" items followed by steps', () => {
  const r = recipeFromPage(LIST_NAME_FIRST, 'https://brahmosfoodie.blogspot.com/2012/05/fish.html', { defaultCuisine: 'Assamese' });
  assert.equal(r.n, 'Fish with Tomato and Green Peas');
  assert.ok(r.i.includes('rohu fish') && r.i.includes('soya sauce'));
  assert.equal(r.c, 'Assamese');
});

test('page: ingredients in a recipe plugin with no schema; the site name comes off the title', () => {
  const r = recipeFromPage(PLUGIN, 'https://dinewithdina.co.uk/recipes/tuna-stew/');
  assert.equal(r.n, 'Tuna, Dried Lime, Za’atar & Cinnamon Stew');
  assert.ok(r.i.includes('turmeric') && r.i.includes('dried limes'));
});

test('page: an essay with numbers is not a recipe, and a shouted title would be tidied', () => {
  assert.equal(recipeFromPage(ESSAY, 'https://example.com/nowroz'), null);
  assert.equal(recipeFromPage('', 'https://example.com/empty'), null);
  assert.equal(recipeFromPage('<html><body><p>Not found</p></body></html>', 'https://example.com/404'), null);
});

test('page: flip turns name-first lines round, and leaves prose and amount-first lines alone', () => {
  assert.equal(flip('Tomato - 3'), '3 Tomato');
  assert.equal(flip('4. Ginger Garlic Paste - 2 table spoon'), '2 tbsp Ginger Garlic Paste');
  assert.equal(flip('2 cups rice'), '2 cups rice');
  assert.equal(flip('Posted by Aakhol Ghor - 3 comments'), 'Posted by Aakhol Ghor - 3 comments');
  assert.equal(flip('Heat the pot - then add oil and stir well for a while.'), 'Heat the pot - then add oil and stir well for a while.');
});

test('page: postText starts at the post and stops before the comments', () => {
  const t = postText(BLOGGER);
  assert.ok(t.includes('Duck Meat') && !t.includes('Blog Archive') && !t.includes('spam'));
});

test('extract: format "text" reads recipe data when a page has it, and the text when it does not', () => {
  const ld = `<script type="application/ld+json">{"@type":"Recipe","name":"Pho","recipeIngredient":["1 onion","2 star anise"]}</script>`;
  assert.equal(extractRecipe(ld, 'https://x.test/pho', { format: 'text' }).n, 'Pho');
  assert.equal(extractRecipe(LIST_NAME_FIRST, 'https://x.test/fish', { format: 'text' }).n, 'Fish with Tomato and Green Peas');
  assert.equal(extractRecipe(LIST_NAME_FIRST, 'https://x.test/fish', { format: 'json-ld' }), null);
});

test('text-only reads the page text even when the page has broken recipe data', async () => {
  const { extractRecipe } = await import('../lib/extract.mjs');
  const html = `<html><head><title>Far Breton | Pardon Your French</title>
<meta property="og:title" content="Far Breton - Pardon Your French">
<script type="application/ld+json">{"@type":"Recipe","name":"Far Breton","recipeIngredient":["3 eggs 1 cup sugar 2 cups milk 1 cup flour"]}</script></head>
<body><div class="entry-content"><h2>Ingredients</h2><ul><li>3 large eggs</li><li>1/2 cup sugar</li><li>2 cups whole milk</li><li>1 cup all-purpose flour</li><li>1 cup pitted prunes</li></ul>
<h2>Instructions</h2><ol><li>Whisk the eggs and sugar.</li><li>Bake for 45 minutes.</li></ol></div></body></html>`;
  const r = extractRecipe(html, 'https://www.pardonyourfrench.com/far-breton/', { format: 'text-only', defaultCuisine: 'French' });
  assert.ok(r, 'read from the text');
  assert.ok(r.i.length >= 4, `one line per ingredient, got ${JSON.stringify(r.i)}`);
  const plain = extractRecipe(html, 'https://www.pardonyourfrench.com/far-breton/', { format: 'text', defaultCuisine: 'French' });
  assert.ok(plain.i.length >= 4, 'text format also falls back to the text when the data runs ingredients together');
  const good = html.replace('"3 eggs 1 cup sugar 2 cups milk 1 cup flour"', '"3 eggs","1 cup sugar","2 cups milk","1 cup flour","1 cup prunes","1 pinch salt"');
  assert.equal(extractRecipe(good, 'https://www.pardonyourfrench.com/far-breton/', { format: 'text', defaultCuisine: 'French' }).i.length, 6, 'text format uses good recipe data');
});

test('a recipe card\'s labels are not ingredients', () => {
  const html = `<html><head><meta property="og:title" content="Tartiflette"></head><body><div class="entry-content">
<h2>Ingredients</h2><ul><li>Prep Time: 15 minutes Cooking Time: 55 minutes Serves 4</li><li>2 lb waxy potatoes</li><li>8 oz bacon</li><li>2 onions</li><li>1 wheel of reblochon</li><li>Calories 520 Grams fat 30 Nutrition facts</li></ul>
<h2>Instructions</h2><ol><li>Boil the potatoes.</li><li>Bake for 25 minutes.</li></ol></div></body></html>`;
  const r = recipeFromPage(html, 'https://www.pardonyourfrench.com/tartiflette-recipe/', { defaultCuisine: 'French' });
  assert.ok(r);
  assert.ok(!r.i.some((x) => /time|calorie|nutrition/i.test(x)), JSON.stringify(r.i));
});

test('a mirror host in the sitemap is read at the site address', async () => {
  const { onSite } = await import('../lib/sitemap.mjs');
  assert.equal(onSite('https://mimithorisson.wpenginepowered.com/2012/04/18/scotch-eggs/', 'mimithorisson.wpenginepowered.com', 'https://mimithorisson.com'), 'https://mimithorisson.com/2012/04/18/scotch-eggs/');
  assert.equal(onSite('https://other.example/x/', 'mimithorisson.wpenginepowered.com', 'https://mimithorisson.com'), 'https://other.example/x/');
  assert.equal(onSite('https://a.example/x/', undefined, 'https://b.example'), 'https://a.example/x/');
  assert.equal(onSite('http://mimithorisson.wpengine.com/wp-content/uploads/a.jpg?w=768', ['mimithorisson.wpenginepowered.com', 'mimithorisson.wpengine.com'], 'https://mimithorisson.com'), 'https://mimithorisson.com/wp-content/uploads/a.jpg?w=768');
});

test('a page with no og:title is named from its post heading, or its <title> without the site name', () => {
  const body = `<div class="entry-content"><h2>Ingredients</h2><ul><li>2 cups rice</li><li>1 lb lamb</li><li>2 carrots</li><li>1 tsp cumin</li></ul><h2>Method</h2><ol><li>Fry the lamb.</li><li>Cook for 40 minutes.</li></ol></div>`;
  const blogger = `<html><head><title>The Iraqi Family Cookbook</title></head><body><h3 class="post-title entry-title">Kibbi Yakhni</h3>${body}</body></html>`;
  assert.equal(recipeFromPage(blogger, 'https://x.blogspot.com/a.html').n, 'Kibbi Yakhni');
  const wp = `<html><head><title>Instant Pot Yalanchi &#8211; The Armenian Kitchen</title></head><body>${body}</body></html>`;
  assert.equal(recipeFromPage(wp, 'https://thearmeniankitchen.com/yalanchi/').n, 'Instant Pot Yalanchi');
});

test('an untitled Blogger post is not named after the blog', () => {
  const html = `<html><head><title>The Iraqi Family Cookbook</title><meta content='The Iraqi Family Cookbook' property='og:title'/></head><body><h1 class='title'>The Iraqi Family Cookbook</h1><div class="post-body"><h3>Skillet Berry Apple Cake</h3><h4>Ingredients</h4><ul><li>2 cups flour</li><li>1 cup sugar</li><li>2 eggs</li><li>1 cup berries</li></ul><h4>Method</h4><ol><li>Mix the batter.</li><li>Bake for 40 minutes.</li></ol></div></body></html>`;
  const r = recipeFromPage(html, 'https://iraqifamilycookbook.blogspot.com/2016/07/a.html');
  assert.notEqual(r?.n, 'The Iraqi Family Cookbook');
  assert.ok(r === null || r.n, 'never a recipe with no name');
});

test("a WordPress post's own <h1> above entry-content names the dish, not nothing (theGundruk)", () => {
  // theGundruk's shape: the post's <h1> sits above `entry-content`, the ingredients are one
  // paragraph split by <br>, and the <title> carries the blog's name after a dash.
  const html = `<html><head><title>Aalu Tama (Potato Bamboo Shoot Soup) &#8211; The Nepali Food Blog | theGundruk.com</title>
<meta property="og:title" content="Aalu Tama (Potato Bamboo Shoot Soup)" />
<meta property="og:site_name" content="The Nepali Food Blog | theGundruk.com" /></head><body>
<main><article class="post"><h1 class="entry-title">Aalu Tama (Potato Bamboo Shoot Soup)</h1>
<div class="entry-content"><p>A sour and spicy soup.</p><p><strong>Ingredients</strong></p>
<p>3-4 medium potatoes<br />
1 cup fermented bamboo shoots<br />
1 cup black-eyed beans<br />
2 medium tomatoes<br />
1 tsp red chilli powder<br />
½ tsp turmeric powder</p><p><strong>Method</strong></p>
<p>Soak the beans overnight. Boil the beans and potatoes until cooked.</p></div></article></main></body></html>`;
  const r = extractRecipe(html, 'https://www.thegundruk.com/aalo-tama-soup/', { format: 'text' });
  assert.equal(r?.n, 'Aalu Tama (Potato Bamboo Shoot Soup)');
  assert.ok(r.i.length >= 5);
});

test('recipe data with no ingredients is a theme stamp, not a recipe, on a text-read site', () => {
  // Polish Your Kitchen's rating plugin marks shop, tour and news posts as a Recipe with only a name, photo and rating.
  const stamp = `<script type="application/ld+json">{"@context":"http://schema.org","@type":"Recipe","aggregateRating":{"@type":"AggregateRating","ratingValue":"5"},"image":"https://example.com/tour.jpg","name":"UPCOMING: Easter 2027 Poland Tour"}</script>`;
  const news = `<html><head>${stamp}</head><body><div class="entry-content"><p>Join us for a week of cooking in Kraków.</p></div></body></html>`;
  assert.equal(extractRecipe(news, 'https://www.polishyourkitchen.com/upcoming-easter-2027-poland-tour/', { format: 'text' }), null);
  // A real recipe post on the same site carries full recipe data, which is read as usual.
  const full = `<script type="application/ld+json">{"@context":"http://schema.org","@type":"Recipe","name":"Polish Fish Stew","recipeIngredient":["1 whole fish","4 oz smoked bacon","2 red bell peppers","3 carrots","4 potatoes"]}</script>`;
  const r = extractRecipe(`<html><head>${stamp}${full}</head><body></body></html>`.replace(stamp, ''), 'https://www.polishyourkitchen.com/polish-fish-stew/', { format: 'text' });
  assert.equal(r.n, 'Polish Fish Stew');
  assert.equal(r.i.length, 5);
});
