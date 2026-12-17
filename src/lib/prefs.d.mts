import type { Diet } from './search-core.mjs';

export interface Prefs {
  diet: '' | Diet;
  /** Group ids, from PREF_OUT. */
  out: string[];
}
export const PREFS_COOKIE: string;
export const PREF_OUT: [id: string, name: string][];
export function readPrefs(cookie?: string): Prefs;
export function prefsCookie(prefs: Partial<Prefs>, secure?: boolean): string;
export function hasPrefs(prefs: Prefs): boolean;
