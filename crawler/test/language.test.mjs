// The language check for sites that mix languages under the same paths (crawler/lib/language.mjs).
// The samples keep the shape of Vienna Sunday Kitchen's pages (every page marked lang="de", an
// English and a German version of the same dish) with the writing cut down and reworded.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inLanguage, languageCounts } from '../lib/language.mjs';

const steps = (lines) => lines.map((l) => `<li>${l}</li>`).join('');

const EN = `<html lang="de"><body><article><h1>Stuffed Peppers with Tomato Sauce</h1>
<p>This is the dish my grandmother made every summer, and it is still the one I ask for.</p>
<p>The peppers are filled with rice and ground meat, then baked in a tomato sauce with marjoram.</p>
<ul>${steps(['1 cup rice', '1 onion, chopped', '2 cloves garlic', '500 g ground meat', '8 small bell peppers', '1 tsp dried marjoram'])}</ul>
<ol>${steps(['Cook the rice and let it cool.', 'Fry the onion in the oil until soft, then add the garlic.', 'Mix the meat with the rice and the onion and season it to taste.', 'Fill the peppers and set them in the sauce.', 'Bake for 45 minutes, until the peppers are soft.', 'Serve with mashed potatoes and spoon the sauce over them.'])}</ol>
<p>If you have leftovers, they keep for two days in the fridge and taste even better.</p></article>
<script>var label = "und der die das mit für";</script></body></html>`;

const DE = `<html lang="de"><body><article><h1>Gefüllte Paprika mit Tomatensoße</h1>
<p>Das ist das Gericht, das meine Oma jeden Sommer gekocht hat, und ich liebe es bis heute.</p>
<p>Die Paprika werden mit Reis und Faschiertem gefüllt und dann in der Tomatensoße mit Majoran gegart.</p>
<ul>${steps(['200 g Reis', '1 Zwiebel', '2 Zehen Knoblauch', '500 g Faschiertes', '8 Paprika', '1 TL Majoran'])}</ul>
<ol>${steps(['Den Reis kochen und auskühlen lassen.', 'Die Zwiebel im Öl anschwitzen, dann den Knoblauch dazugeben.', 'Das Faschierte mit dem Reis und der Zwiebel mischen und abschmecken.', 'Die Paprika füllen und in die Soße setzen.', 'Für 45 Minuten garen, bis die Paprika weich sind.', 'Mit Kartoffelpüree servieren und die Soße darüber geben.'])}</ol>
<p>Die Reste halten sich zwei Tage im Kühlschrank und schmecken dann noch besser, das ist nicht übertrieben.</p></article></body></html>`;

test('an English recipe on a page marked German is English', () => {
  assert.equal(inLanguage(EN, 'en'), true);
  assert.equal(inLanguage(EN, 'de'), false);
});

test('the German version of the same dish is not English', () => {
  assert.equal(inLanguage(DE, 'en'), false);
  assert.equal(inLanguage(DE, 'de'), true);
});

test("words in scripts and styles don't count", () => {
  assert.equal(languageCounts(EN).de, 0);
});

test('a page too short to tell is kept', () => {
  assert.equal(inLanguage('<p>Kaiserschmarrn</p><ul><li>4 eggs</li></ul>', 'en'), true);
});

test('a broken or empty page is kept, and no language set means everything is kept', () => {
  assert.equal(inLanguage('', 'en'), true);
  assert.equal(inLanguage(null, 'en'), true);
  assert.equal(inLanguage(DE, undefined), true);
  assert.equal(inLanguage(DE, 'xx'), true);
});
