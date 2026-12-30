import { isObj, readJson, writeJson } from './storage';

/** The entries saved under storage key `key` less than `maxAge` ago, by their own key and oldest first. Ones that are not `isEntry` are skipped. */
export function loadEntries<E extends { at: number }>(key: string, isEntry: (v: unknown) => v is E, maxAge: number): Map<string, E> {
  const saved = readJson(key);
  const pairs = Array.isArray(saved) ? saved.filter((v): v is [string, E] => Array.isArray(v) && typeof v[0] === 'string' && isEntry(v[1])) : [];
  return new Map(pairs.filter(([, e]) => Date.now() - e.at < maxAge));
}

/** Save `entries`, oldest first, under storage key `key`. When storage is full, the oldest go until the rest fit. */
export function saveEntries(key: string, entries: [string, unknown][]) {
  const kept = [...entries];
  while (kept.length && !writeJson(key, kept)) kept.shift();
}

/**
 * Values by key, kept on the device under storage key `key`, never in the library or backups. Each is dropped a week
 * after it was saved, and only the `keep` newest are saved; when storage is full, the oldest go until the rest fit.
 */
export function createDeviceCache<T>(key: string, keep: number, maxAge = 7 * 864e5) {
  type Entry = { at: number; v: T };
  const isEntry = (e: unknown): e is Entry => isObj(e) && typeof e.at === 'number' && 'v' in e;
  const cache = loadEntries(key, isEntry, maxAge);
  return {
    /** The value saved under `k` less than `age` ago. */
    get(k: string, age = maxAge): T | undefined {
      const e = cache.get(k);
      return e && Date.now() - e.at < age ? e.v : undefined;
    },
    set(k: string, v: T) {
      cache.delete(k);
      cache.set(k, { at: Date.now(), v });
      saveEntries(key, [...cache].filter(([, e]) => Date.now() - e.at < maxAge).slice(-keep));
    },
  };
}
