import { isWebUrl, movedLink, movedName } from './links';
import type { Link, SavedRanking, Series, State } from './types';

/** Stays 'longstrip' on purpose: libraries saved before the rename to InkNexus live under this key. */
export const STORAGE_KEY = 'longstrip';
/** Where a saved library that cannot be read is moved, so the next change does not overwrite it. */
export const DAMAGED_KEY = 'longstrip-damaged';

type KV = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStore(): KV | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/** The JSON saved under `key`, or undefined when nothing readable is there. */
export function readJson(key: string, store: KV | undefined = defaultStore()): unknown {
  try {
    return JSON.parse(store?.getItem(key) || 'null') ?? undefined;
  } catch {
    return undefined;
  }
}

/** Save `value` as JSON under `key`. False when storage is full or blocked; the value still works for this visit. */
export function writeJson(key: string, value: unknown, store: KV | undefined = defaultStore()): boolean {
  if (!store) return false;
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // The value stays in memory until the page closes; callers that can make room retry with less.
    return false;
  }
}

export function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** The object saved under `key`, such as settings by site, or an empty one when nothing readable is there. */
export function readObj(key: string): Record<string, unknown> {
  const v = readJson(key);
  return isObj(v) ? v : {};
}

function str(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function num(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0;
}

function web(v: unknown): string {
  return isWebUrl(str(v)) ? str(v) : '';
}

/** A saved link address, on its site's new domain where the site moved. */
function linkUrl(v: unknown): string {
  return movedLink(web(v));
}

function uid(): string {
  return typeof globalThis.crypto?.randomUUID === 'function' ? crypto.randomUUID() : String(Date.now()) + Math.random();
}

function toLink(v: unknown): Link | null {
  if (!isObj(v) || !web(v.url)) return null;
  const l: Link = { label: movedName(str(v.label)), url: linkUrl(v.url) };
  if ('tpl' in v) l.tpl = linkUrl(v.tpl);
  if ('resume' in v) l.resume = linkUrl(v.resume);
  if ('rn' in v) l.rn = num(v.rn);
  if (v.h === true) l.h = true;
  return l;
}

function toInfo(v: unknown): SavedRanking | undefined {
  if (!isObj(v) || !num(v.al) || !Array.isArray(v.ranks)) return undefined;
  return { al: num(v.al), at: num(v.at), score: num(v.score) || null, lists: num(v.lists), ranks: v.ranks.filter((r) => typeof r === 'string') };
}

function toSeries(v: unknown): Series | null {
  if (!isObj(v)) return null;
  const s: Series = {
    id: str(v.id) || uid(),
    title: str(v.title).trim() || 'Untitled',
    cover: web(v.cover),
    md: /^[0-9a-f-]{36}$/i.test(str(v.md)) ? str(v.md) : null,
    al: typeof v.al === 'number' || (typeof v.al === 'string' && v.al) ? (v.al as number | string) : null,
    links: Array.isArray(v.links) ? v.links.map(toLink).filter((l): l is Link => !!l) : [],
    last: num(v.last),
    t: num(v.t),
  };
  if (v.mdh === true) s.mdh = true;
  if (typeof v.src === 'string') s.src = v.src;
  if (v.shelf === 'plan' || v.shelf === 'done' || v.shelf === 'drop') s.shelf = v.shelf;
  const info = toInfo(v.info);
  if (info) s.info = info;
  for (const k of ['genre', 'author'] as const) {
    const t = str(v[k]).trim().slice(0, 100);
    if (t) s[k] = t;
  }
  return s;
}

/** A library from saved or imported data, with every field checked. Null when it is not an InkNexus library. */
export function toState(v: unknown): State | null {
  if (!isObj(v) || !Array.isArray(v.lib)) return null;
  const s: State = { lib: v.lib.map(toSeries).filter((x): x is Series => !!x) };
  if (v.sort === 'asc' || v.sort === 'desc') s.sort = v.sort;
  return s;
}

/** Move a saved library that cannot be read to its own key. */
function setAsideDamaged(store: KV | undefined) {
  try {
    const text = store?.getItem(STORAGE_KEY);
    if (!store || !text || text === 'null') return;
    // Emptied first, because storage may not have room for two copies.
    store.setItem(STORAGE_KEY, '');
    try {
      store.setItem(DAMAGED_KEY, text);
    } catch {
      store.setItem(STORAGE_KEY, text);
    }
  } catch {
    // Storage is blocked. The app still opens, and the library stays as it was.
  }
}

export function loadState(store: KV | undefined = defaultStore()): State {
  const raw = readJson(STORAGE_KEY, store);
  const s = toState(raw);
  if (!s) {
    setAsideDamaged(store);
    return { lib: [] };
  }
  // An old #proxy= setup link saved a worker address here; MangaDex now goes through /api/mangadex.
  if (isObj(raw) && 'proxy' in raw) saveState(s, store);
  return s;
}

/** Save the library. False when storage is full or blocked. */
export function saveState(s: State, store: KV | undefined = defaultStore()): boolean {
  return writeJson(STORAGE_KEY, s, store);
}

/** Parse an exported backup. Throws if the text is not an InkNexus backup. */
export function parseBackup(text: string): State {
  const s = toState(JSON.parse(text));
  if (!s) throw new Error('not an InkNexus backup');
  return s;
}

export function newSeries(o: { title: string; cover?: string; md?: string | null; al?: number | string | null; links?: Link[]; last?: number }): Series {
  return { id: uid(), title: o.title, cover: o.cover || '', md: o.md || null, al: o.al || null, links: o.links || [], last: o.last || 0, t: Date.now() };
}
