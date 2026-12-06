// Where the browse pages meet the world cuisine explorer's data (vendor/explore/). Its cuisine,
// dish and ingredient pages moved to the cooking reference on 2026-12-06 (Kyle: keep Recipe Aha
// to recipe search and videos), so this only pairs a browse page with the explorer's page, whose
// slug the reference shares, to link there. Until then the explorer's page was this site's
// About section (/cuisine/korean/#about) and /explore/<type>/<slug>/ forwarded to it.
//
// Build time only: this reads every explorer page model (about 9 MB), so import it from
// prerendered pages, never from one rendered on request.
// The staged copy (public/explore/app/, scripts/stage-explore.mjs) is used, not
// vendor/explore/, so addresses and cookbook covers already point at Recipe Aha.
import linksJson from '../../vendor/explore/data/catalog_links.json';
import { CUISINES, INGREDIENTS, worldCuisine, type Browse } from './browse';

type Item = { t: string; r: string; n: string; intro?: unknown[]; src?: string; actions?: { kind: string }[]; sections: unknown[]; img?: unknown };

const buckets = import.meta.glob<{ default: Record<string, Item> }>('../../public/explore/app/data/web/items/*.json', { eager: true });
const items = new Map<string, Item>();
for (const b of Object.values(buckets)) for (const [ref, item] of Object.entries(b.default)) items.set(ref, item);

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Pages the rules below can't pair up, matched by hand (2026-11-27): the two sides call the
// same thing by different names. Browse page slug to the explorer's page. One that stops
// existing on either side is simply not used; nothing fails.
const CUISINE_BY_HAND: Record<string, string> = {
  argentinian: 'cuisine/argentine-cuisine',
  cantonese: 'cuisine/cantonese-cuisine',
  'indo-chinese': 'cuisine/indian-chinese-cuisine',
  latin: 'cuisine/latin-american-cuisine',
  nyonya: 'cuisine/peranakan-cuisine',
  persian: 'cuisine/iranian-cuisine',
  southern: 'cuisine/cuisine-of-the-southern-united-states',
  'south-western': 'cuisine/cuisine-of-the-southwestern-united-states',
  taiwanese: 'cuisine/taiwan-cuisine',
};
const INGREDIENT_BY_HAND: Record<string, string> = {
  'beef-steak': 'ingredient/beefsteak',
  'chicken-wings': 'ingredient/chicken-wings-as-food',
  'green-onion': 'ingredient/scallion',
  'pandan-leaves': 'ingredient/pandan',
  'phyllo-dough': 'ingredient/filo',
  turkey: 'ingredient/turkey-as-food',
};

// Cuisines: the same match the "Explore … on World cuisine" line used (worldCuisine()).
function cuisineRef(b: Browse): string | undefined {
  const slug = worldCuisine(b.name)?.page.match(/\/cuisine\/([a-z0-9-]+)\/?$/)?.[1];
  if (slug && items.has(`cuisine/${slug}`)) return `cuisine/${slug}`;
  const hand = CUISINE_BY_HAND[b.slug];
  return hand && items.has(hand) ? hand : undefined;
}

// Ingredients: the explorer says which catalog item each of its ingredients is
// (catalog_links.json). Several can share one ("Bean curd" and "Tofu" are both tofu), so the
// browse page takes the one whose name is the catalog's own, and none when that's unclear.
const byCatalogId = new Map<string, string[]>();
const explorerIngredients = new Map<string, string>();
for (const [ref, item] of items) if (item.t === 'ingredient') explorerIngredients.set(item.n, ref);
for (const [name, link] of Object.entries((linksJson as any).links as Record<string, { id: string }>)) {
  const ref = explorerIngredients.get(name);
  if (ref) byCatalogId.set(link.id, [...(byCatalogId.get(link.id) ?? []), ref]);
}
// "Cherries" is "Cherry", "Sweet Potatoes" is "Sweet potato", "Fish Cakes" is "Fish cake"
const singulars = (name: string) => [name, name.replace(/s$/, ''), name.replace(/ies$/, 'y'), name.replace(/oes$/, 'o')];
function ingredientRuleRef(b: Browse): string | undefined {
  const refs = byCatalogId.get(b.slug) ?? [];
  const names = [...singulars(fold(b.name)), fold(b.slug)];
  const named = refs.filter((r) => names.includes(fold(items.get(r)!.n)));
  return named[0] ?? (refs.length === 1 ? refs[0] : undefined);
}
// A hand match never takes a page the rules already gave to another ingredient
const ruleRefs = new Set(INGREDIENTS.map(ingredientRuleRef).filter(Boolean));
function ingredientRef(b: Browse): string | undefined {
  const byRule = ingredientRuleRef(b);
  if (byRule) return byRule;
  const hand = INGREDIENT_BY_HAND[b.slug];
  return hand && items.get(hand)?.t === 'ingredient' && !ruleRefs.has(hand) ? hand : undefined;
}

export function exploreRef(b: Browse): string | undefined {
  return b.kind === 'cuisine' ? cuisineRef(b) : b.kind === 'with' ? ingredientRef(b) : undefined;
}

/** Every dish the explorer has a page for. */
export const EXPLORE_DISHES: { ref: string; name: string }[] = [...items.values()].filter((i) => i.t === 'dish').map((i) => ({ ref: i.r, name: i.n }));

/**
 * Cuisine browse pages by the explorer's cuisine page ("cuisine/korean-cuisine" to "/cuisine/korean/"),
 * for the cooking reference, whose cuisine pages share the explorer's slugs and link here for
 * recipes (2026-12-06, Kyle: "relink recipes to cuisines").
 */
export const CUISINE_PAGES: Record<string, { name: string; page: string; count: number }> = Object.fromEntries(
  CUISINES.flatMap((b) => {
    const ref = cuisineRef(b);
    return ref ? [[ref, { name: b.name, page: b.path, count: b.count }]] : [];
  }),
);

/** The cooking reference, where the explorer's cuisine, dish and ingredient pages live since 2026-12-06. */
export const REFERENCE = 'https://cooking.kylepace.net';

/**
 * An ingredient's page on the cooking reference. The reference's /globe/ingredient/<slug>/
 * answers with its own page for that ingredient, whichever address it has there.
 */
export function referenceIngredient(b: Browse): string | undefined {
  const ref = b.kind === 'with' ? ingredientRef(b) : undefined;
  return ref ? `${REFERENCE}/globe/${ref}/` : undefined;
}

/** Ingredient browse pages with a page on the cooking reference, by catalog id. */
export const INGREDIENT_ABOUT: Record<string, { name: string; page: string }> = Object.fromEntries(
  INGREDIENTS.flatMap((b) => {
    const page = referenceIngredient(b);
    return page ? [[b.slug, { name: b.name, page }]] : [];
  }),
);
