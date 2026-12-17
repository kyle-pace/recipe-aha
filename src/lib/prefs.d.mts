import type { Diet } from './search-core.mjs';

export interface Prefs {
  diet: '' | Diet;
  /** Group ids, from PREF_OUT. */
  out: string[];
  /** Other things to leave out, as typed and tidied ("cilantro"). */
  words: string[];
  /** False when results leave videos out. */
  videos: boolean;
}
export const PREFS_COOKIE: string;
export const PREF_OUT: [id: string, name: string][];
export const WORDS_MAX: number;
export function prefWord(text?: string): string;
export function readPrefs(cookie?: string): Prefs;
export function prefsCookie(prefs: Partial<Prefs>, secure?: boolean): string;
export function hasPrefs(prefs: Prefs): boolean;
