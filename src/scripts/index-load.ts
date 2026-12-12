// Getting the index into the page, recipes first.
//
// The page doesn't download public/index.json any more. The build packs the same index
// into two smaller files (src/lib/index-format.mjs) named after what's in them, so a
// browser keeps them until a crawl changes them:
//
//   /i/recipes.<hash>.json   what recipe search needs; the page asks for it while it's
//                            still loading (the preload link in src/pages/index.astro)
//   /i/photos.<hash>.json    each recipe's photo, asked for the moment the recipes arrive,
//                            so it downloads while the recipes are got ready (the slow part
//                            on a phone). On a fast link it is in before the first results;
//                            on a slow one the results don't wait for it: rows that have a
//                            photo hold its place, and it goes in when the file lands
//   /i/videos.<hash>.json    the video rows, fetched once the recipes are on the page
//
// Their names, with the build date and how often each recipe was opened lately (the only
// things that change daily), are written into the page as #index-files.
//
// Getting the recipes ready to search (search-core's prepare) is the one heavy piece of
// work on the page. It's done a thousand recipes at a time with a pause between, so a slow
// phone still answers taps and typing while it happens.
//
// If the photos file can't be had, results show without photos (in the same order).
// If the recipes file can't be had (a page left open across a deploy asks for names that
// are gone), /index.json still holds everything, and is used instead. If only the videos
// file can't be had, /index.json's video rows are used when it is the same index, and
// otherwise the visit goes without videos: rows from a newer index would point at the wrong
// channels and ingredients in the one already on the page.
import { hasPhoto, photosOf, unpack, videoRowsFor, type IndexExtra } from '../lib/index-format.mjs';
import { addPhotos, addVideos, prepare, prepareSteps, type Ready } from '../lib/search-core.mjs';
import { quickFile, quickKey } from '../lib/quick.mjs';

type Files = IndexExtra & { recipes?: string; photos?: string; videos?: string; base?: string; quick?: string };

/** The names of the index's files, as the home page carries them (#index-files). */
function filesOf(): Files {
  try {
    return JSON.parse(document.getElementById('index-files')?.textContent || '{}');
  } catch {
    return {};
  }
}

async function get(url: string): Promise<unknown> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

let whole: Promise<{ videos: { rows: unknown[][] } }> | undefined;
/** The whole index in one file, asked for at most once. */
const everything = () => (whole ??= get('/index.json') as NonNullable<typeof whole>);

/** Lets the browser handle whatever is waiting (a tap, a keystroke, a frame) before carrying on. */
const breathe = () => new Promise<void>((done) => setTimeout(done));

const STEP = 1000; // recipes got ready between pauses: about 30 ms of work on a slow phone

async function prepareGently(index: unknown): Promise<Ready> {
  const steps = prepareSteps(index, STEP);
  let step = steps.next();
  while (!step.done) {
    await breathe();
    step = steps.next();
  }
  return step.value;
}

export type Loaded = {
  /** The index in public/index.json's shape. Its video rows are filled in by `videos` when that is set. */
  index: unknown;
  /** The index, ready to search (recipes; videos too when `videos` is null). */
  ready: Ready;
  /**
   * Waits for the photos file and puts the photos in `ready` (call it once the recipes are on
   * the page), or null when they were already in. Never throws: without the file, the
   * recipes go without photos. Until then a recipe with a photo has `hasPhoto` and no `img`.
   */
  photos: (() => Promise<void>) | null;
  /**
   * Fetches the video rows and adds them to `ready` (call it once the recipes are on the
   * page), or null when they're already in. Never throws; false means they couldn't be had
   * and this visit goes without videos.
   */
  videos: (() => Promise<boolean>) | null;
};

export async function loadIndex(): Promise<Loaded> {
  // No names: the whole index, below.
  const files = filesOf();
  if (files.recipes && files.photos && files.videos) {
    try {
      const file = await get(files.recipes);
      // Downloading while the recipes are got ready below.
      let landed = false;
      const photos = get(files.photos)
        .catch(() => null)
        .finally(() => (landed = true));
      const index = unpack(file, files);
      await breathe();
      // The ingredient list as the file has it: getting ready adds the groups to leave out after it.
      const ing = [...(index as { ing: unknown[] }).ing];
      const ready = await prepareGently(index);
      // Which recipes have a photo is in the recipes file, so the order of results is the
      // same either way. The photos themselves go in now if they're here, else when they land.
      const has = hasPhoto(file);
      const putIn = async () => addPhotos(ready, photosOf(file, await photos), has);
      if (landed) await putIn();
      else addPhotos(ready, [], has);
      const url = files.videos;
      return {
        index,
        ready,
        photos: landed ? null : putIn,
        videos: async () => {
          // Never the rows of a different index: see videoRowsFor.
          const { rows, missed } = await videoRowsFor(index, ing, () => get(url), everything);
          addVideos(ready, rows);
          await breathe(); // before the page draws its search again with them
          return !missed;
        },
      };
    } catch {
      // The whole index, below.
    }
  }
  const index = await everything();
  return { index, ready: await prepareGently(index), photos: null, videos: null };
}

export type Quick = {
  /** The first page of results with everything but the other recipes, in index.json's shape. */
  index: unknown;
  /** That, ready to search. */
  ready: Ready;
  /** How many results the whole search has. */
  total: number;
  /** Each cuisine's count of side dishes in the whole index. */
  sides: Record<string, number>;
};

/**
 * The build's ready-made first page of results for this address (src/lib/quick.mjs), or
 * null when the address has none or it can't be had. Small: the shared file of everything
 * but the recipes (about 30 KB on the wire, kept by the browser like the index files) and
 * two dozen recipes (about 2 KB).
 */
export async function loadQuick(search: string): Promise<Quick | null> {
  const files = filesOf();
  const key = quickKey(search);
  if (!key || !files.base || !files.quick) return null;
  try {
    const [base, file] = (await Promise.all([get(files.base), get(files.quick + quickFile(key))])) as [
      Record<string, unknown> & { sides: Record<string, number> },
      { key: string; total: number; rows: unknown[][]; fresh: number[] },
    ];
    if (file.key !== key) return null;
    const index = { ...base, recipes: file.rows, fresh: file.fresh };
    return { index, ready: prepare(index), total: file.total, sides: base.sides || {} };
  } catch {
    return null;
  }
}
