import { isWebtoon } from './match';
import type { Link } from './types';

export interface ParsedChapterUrl {
  num: number;
  /** URL pattern with `{n}` for the chapter number; empty when the site puts an id before the number. */
  tpl: string;
  /** The series page, the link with the chapter part cut off. */
  series: string;
  idPrefixed: boolean;
}

/** True for http and https links only, so a saved or imported link can never be a javascript: URL. */
export function isWebUrl(u: string): boolean {
  try {
    return /^https?:$/.test(new URL(u).protocol);
  } catch {
    return false;
  }
}

/** The words sites put before a chapter's number in its address. */
const WORD = '(?:chapter|chap|ch|episode|ep|c)';

/** Read the chapter number from a pasted chapter link, and learn the URL pattern where the site allows it. */
export function parseChUrl(u: string): ParsedChapterUrl | null {
  if (!isWebUrl(u)) return null;
  const o = new URL(u);
  if (isWebtoon(u)) return webtoonUrl(o);
  const rest = u.slice(o.origin.length);
  const re = new RegExp(String.raw`(?:^|[/\-_=])${WORD}[-_/ .=]?(\d+)(?:[-_.](\d))?(?!\d)`, 'gi');
  let m: RegExpExecArray | null;
  let hit: RegExpExecArray | null = null;
  while ((m = re.exec(rest))) hit = m;
  if (!hit) return null;
  const tail = hit[0].match(/\d+(?:[-_.]\d)?$/)![0];
  const start = hit.index + hit[0].length - tail.length;
  const cut = hit[0][0] === '/' ? hit.index : rest.lastIndexOf('/', hit.index);
  const seg = rest.slice(rest.lastIndexOf('/', hit.index + 1) + 1);
  const idPrefixed = /^\d{4,}-/.test(seg);
  return {
    num: parseFloat(hit[1] + (hit[2] ? '.' + hit[2] : '')),
    tpl: idPrefixed ? '' : o.origin + rest.slice(0, start) + '{n}' + rest.slice(start + tail.length),
    series: o.origin + rest.slice(0, Math.max(cut, 0)),
    idPrefixed,
  };
}

/**
 * Webtoon names an episode by query, in long links (`/en/…/ep-150/viewer?title_no=95&episode_no=567`) and in the short ones
 * its Recent list uses (`/viewer?titleNo=95&episodeNo=567`). The slug's number can differ from episode_no, which is the #
 * Webtoon shows, so read that and build the short form, which needs no slug.
 */
function webtoonUrl(o: URL): ParsedChapterUrl | null {
  const q = o.searchParams;
  const title = q.get('title_no') || q.get('titleNo');
  const ep = q.get('episode_no') || q.get('episodeNo');
  if (!title || !ep || !/^\d+$/.test(ep)) return null;
  return {
    num: Number(ep),
    tpl: `${o.origin}/viewer?titleNo=${encodeURIComponent(title)}&episodeNo={n}`,
    series: `${o.origin}/episodeList?titleNo=${encodeURIComponent(title)}`,
    idPrefixed: false,
  };
}

/** A link source from a pasted series or chapter link. Null when it is not an http(s) link. */
export function linkFrom(raw: string, label: string): { link: Link; r: ParsedChapterUrl | null } | null {
  const url = raw.trim();
  if (!isWebUrl(url)) return null;
  const r = parseChUrl(url);
  return { r, link: { label: label.trim(), url: r?.idPrefixed ? r.series : url, tpl: r?.tpl || '', resume: r ? url : '', rn: r?.num || 0 } };
}

/** Same-site addresses that moved: a link saved on the old address opens the new one. */
const MOVED = new Map([['comix.to', 'comix.li']]);

/** `u` on its site's current address, for a site in `MOVED`; any other link as it is. Works on patterns with `{n}` too. */
export function movedLink(u: string): string {
  const m = /^(https?:\/\/)(?:www\.)?([^/?#:]+)/i.exec(u);
  const to = m && MOVED.get(m[2]!.toLowerCase());
  return to ? m[1] + to + u.slice(m[0].length) : u;
}

/** A link source's name with a moved site's old domain, such as a label typed as comix.to, changed to the new one. */
export function movedName(name: string): string {
  return MOVED.get(name.trim().toLowerCase()) ?? name;
}

/**
 * Link source `l` updated from chapter link `u`: on its chapter, with the link's pattern. It takes the link's series page
 * when the site puts an id before the chapter or the link is on another address, such as a site's new domain. Null
 * when `u` has no chapter number.
 */
export function relink(l: Link, u: string): { link: Link; r: ParsedChapterUrl } | null {
  const r = parseChUrl(u);
  if (!r) return null;
  const moved = r.idPrefixed || host(u) !== host(l.url);
  return { r, link: { ...l, tpl: r.tpl, resume: u, rn: r.num, ...(moved ? { url: r.series } : {}) } };
}

/** Where a series sits on its site: a series page's address, or a chapter link's up to its chapter part, as `site.com/comics/name`. */
function placeOf(u: string): string {
  const r = parseChUrl(u);
  const o = new URL(u);
  const at = !r ? o.origin + o.pathname : r.idPrefixed ? r.series : r.tpl.split('{n}')[0]!.replace(new RegExp(`[-_/=]${WORD}[-_/ .=]?$`, 'i'), '');
  return at
    .replace(/^https?:\/\/(?:www\.)?/, '')
    .replace(/\/+$/, '')
    .toLowerCase();
}

/**
 * Whether chapter link `u` is of the series at link source `l`: in the same place as its page or its saved chapter.
 * Sites such as `site.com/name-chapter-5` keep chapters apart from the series page (`site.com/manga/name`), so there the
 * name says.
 */
export function isChapterOf(l: Link, u: string): boolean {
  if (!isWebUrl(l.url) || !isWebUrl(u)) return false;
  const at = placeOf(u);
  // A link to only the site says nothing about the series.
  if (!at.includes('/')) return false;
  if (at === placeOf(l.url) || (l.resume && isWebUrl(l.resume) && at === placeOf(l.resume))) return true;
  return host(l.url) === host(u) && !parseChUrl(l.url) && at.split('/').pop() === placeOf(l.url).split('/').pop();
}

export function host(u: string): string {
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch {
    return 'Link';
  }
}

/** What a link source is called: its label, or its site. */
export function linkName(l: Link): string {
  return l.label || host(l.url);
}

/** The URL of chapter `n` from a learned pattern. */
export function chapterLink(tpl: string, n: number): string {
  return tpl.replace('{n}', String(n));
}

/** The next whole chapter after `n`: 12 and 12.5 both give 13. */
export function nextWhole(n: number): number {
  return Math.floor(n) + 1;
}

/** One step from a chapter number with − / +: 12.5 goes up to 13 or down to 12. Never below 0. */
export function stepChapter(n: number, d: 1 | -1): number {
  return d > 0 ? nextWhole(n) : Math.max(0, Math.ceil(n) - 1);
}

export const NOT_WEB = 'That is not a web link. Paste a link that starts with https://';

/**
 * Link-only sites: a name and the site's main address, prefilled so you only add the series path.
 * Sites move domains often; edit the address here when one changes.
 */
export const PRESETS: readonly (readonly [name: string, url: string])[] = [
  ['Asura Scans', 'https://asurascans.com/comics/'],
  ['Thunder Scans', 'https://en-thunderscans.com/'],
  ['Comix', 'https://comix.li/'],
  ['Toonily', 'https://toonily.com/'],
  ['Tapas', 'https://tapas.io/'],
  ['MANGA Plus', 'https://mangaplus.shueisha.co.jp/'],
];
