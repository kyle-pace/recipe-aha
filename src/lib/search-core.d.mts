// Types for search-core.mjs, for the page's TypeScript (src/scripts/search.ts).

export type Source = { id: string; name: string; site: string; host: string; count: number };

/** Whoever made it: a site, a site and its channel, or a channel alone. */
export type Creator = {
  id: string;
  name: string;
  site: string;
  recipes: number;
  videos: number;
  youtube?: string;
  /** The name as words; `aliases` are other names for them, kept apart from it. */
  words: string[];
  aliases: string[][];
  names: string[];
};

export type Recipe = {
  i: number;
  src: Source;
  name: string;
  url: string;
  min: number | null;
  cuisine: string;
  /** main, side, soup… or '' when the site doesn't say and the name isn't plain. */
  course: string;
  isNew: boolean;
  /** The day the crawler first found it. */
  added: string;
  pos: Set<number>;
  own: number[];
  img: string;
  hasPhoto: boolean;
  /** "woks:/mapo-tofu/": the recipe's id in analytics and in data/popularity.json. */
  key: string;
  /** Opens in the last 90 days, across everyone (counts only). */
  opens: number;
  /** What's in it that some people leave out (scripts/diet.mjs). */
  flags: number;
  title: string[];
  core: string[];
  other: string[];
};

export type Hit = { r: Recipe; score: number; used: number[]; missing: number; /** Every word of the search is in the recipe's name. */ named?: boolean };

export type Understood = {
  q: string;
  time: number;
  with: number[];
  without: number[];
  notWords: string[];
  sites: string[];
  diet: '' | Diet;
  cuisine: string;
  course: string;
  show: '' | 'recipes' | 'videos';
};

/** What a search asks for: the page's state, or the MCP server's arguments turned into one. */
export type Filters = {
  q?: string;
  with?: number[];
  without?: number[];
  notWords?: string[];
  sites?: Set<string> | string[];
  time?: number;
  cuisine?: string;
  course?: string;
  fresh?: boolean;
  diet?: '' | Diet;
  exact?: boolean;
  show?: '' | 'recipes' | 'videos';
};

export type Query = {
  words: string[];
  /** [typed, used]: spellings that were fixed. */
  fixes: [string, string][];
  /** Words nothing in the index has, left out of the search. */
  ignored: string[];
  /** Something was typed, but none of it is a word. */
  none: boolean;
  /** The words as the search matches them (for viaIngredient). */
  terms: unknown[];
};

export type SearchOptions = {
  q?: string;
  with?: number[];
  skip?: 'site' | 'time' | 'cuisine' | 'course';
  loose?: boolean;
  typing?: boolean;
  top?: number;
  /** Only the first n, in the same order as the full answer; how many matched is the array's `total`. */
  first?: number;
  /** Just how many match (search returns a number). */
  count?: boolean;
};

export type Ready = {
  index: unknown;
  /** Ingredients, then the groups that can be left out ("dairy"), in index.ing's shape. */
  ing: [string, string, number, number[], ...string[]][];
  /** How many of `ing` are real ingredients. */
  real: number;
  ingNames: string[][];
  ingUsed: number[];
  recipes: Recipe[];
  creators: Creator[];
  everyone: Creator[];
  creatorById: Map<string, Creator>;
  channelCreator: string[];
  vocab: Map<string, number>;
};

export function stem(word: string): string;
export function words(text: string): string[];
export function fold(text: string): string;
export function isFiller(word: string): boolean;
export function prepare(index: unknown): Ready;
export function prepareSteps(index: unknown, every?: number): Generator<number, Ready, void>;
export function addVideos(ready: Ready, rows: unknown[][]): void;
export function ingredientFor(ready: Ready, phrase: string, mainName?: boolean): number | null;
export function groupFor(ready: Ready, phrase: string): number | null;
export function ingredientsIn(ready: Ready, phrase: string, mainName?: boolean): { found: number[]; rest: string };
export function creatorFor(ready: Ready, phrase: string): string | null;
export function creatorMatches(ready: Ready, text: string, skip?: Set<string>): Creator[];
export function cuisineFor(ready: Ready, wanted: string): string | null;
export function closeWords(ready: Ready, word: string, opts?: { min?: number; real?: boolean; take?: number }): string[];
export function queryWords(ready: Ready, text: string, opts?: { exact?: boolean; typing?: boolean; lenient?: boolean }): Query;
export function queryFor(ready: Ready, f: Filters, opts?: SearchOptions): Query;
export function understand(ready: Ready, text: string, opts?: { list?: boolean }): Understood;
export function blankUnderstood(q?: string): Understood;
export function looksLikeAsk(text: string): boolean;
export function viaIngredient(ready: Ready, r: Recipe, terms: unknown[]): number[];
export function covers(ready: Ready, chosen: number[], p: number): boolean;
/** Fills in each recipe's photo once the photos file lands (`has`: which recipes have one). */
export function addPhotos(ready: Ready, img: string[], has: (i: number) => boolean): void;
/** The diets a search can ask for, least strict first. */
export type Diet = 'pescatarian' | 'vegetarian' | 'vegan';
export const DIETS: Diet[];
/** Whether a value (from a link, an assistant, a form) is one of DIETS. */
export function isDiet(d: unknown): d is Diet;
/** Whether a recipe passes a diet, the way search() decides it. */
export function keepsDiet(ready: Ready, diet: Diet): (r: Recipe) => boolean;
export function search(ready: Ready, f: Filters, opts: SearchOptions & { count: true }): number;
export function search(ready: Ready, f: Filters, opts: SearchOptions & { first: number }): Hit[] & { total: number };
export function search(ready: Ready, f: Filters, opts?: SearchOptions): Hit[];
export function searchVideos(ready: Ready, f: Filters, opts?: SearchOptions): unknown[][];
