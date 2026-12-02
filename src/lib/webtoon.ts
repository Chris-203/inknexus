import { why } from './api';
import { planImport } from './importBackup';
import { host, parseChUrl } from './links';
import { hintOf, isWebtoon, webtoonNo } from './match';
import { opensInBrowser, setOpensInBrowser } from './siteSettings';
import { newSeries } from './storage';
import { findSeries, getState, replaceState, sourceFrom } from './store';
import type { Link, SearchResult, Series } from './types';
import type { Toast } from '../context';
import * as anilist from '../sources/anilist';
import * as mangadex from '../sources/mangadex';

/**
 * One Webtoon series from the list the bookmarklet sends: its series page, the last episode's page, that episode number,
 * and its genre and author where the list shows them ('' where not).
 */
export interface WebtoonItem {
  title: string;
  url: string;
  resume: string;
  n: number;
  genre: string;
  author: string;
}

const HASH = '#webtoon=';

/**
 * The bookmarklet, run on webtoons.com. It scrolls the page until no more titles load, collects every link to a series
 * or episode with its title, the text of its list item, the genre and author the item shows and whether the page is the
 * Subscribed list, then shows a bar whose
 * button copies the list and, with a `drop` code, leaves it in the drop box (api/webtoon.js) for InkNexus to take on its
 * next visit. Without one, or when the drop box refuses it, it opens `app` with the list. Everything it uses is inside
 * it, since it runs on webtoons.com as source text, and it spells # as a character code because a bookmark address can
 * lose what follows a #.
 */
function sendToInkNexus(app: string, drop: string) {
  const seen = new Map<string, string[]>();
  const clean = (s: string | null | undefined) => (s || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  const subscribed = location.pathname.includes('/favorite') ? 'subscribed' : '';
  const grab = () => {
    document.querySelectorAll<HTMLAnchorElement>('a[href*="title_no="], a[href*="titleNo="]').forEach((a) => {
      const title = clean(a.querySelector('.subject, .subj, .title, strong, h3')?.textContent) || clean(a.querySelector('img')?.alt) || clean(a.textContent);
      const item = a.closest('li') || a;
      const genre = clean(item.querySelector('.genre')?.textContent);
      const author = clean(item.querySelector('.author, .writer')?.textContent);
      if (!seen.has(a.href) && title) seen.set(a.href, [a.href, title, clean(item.textContent), genre, author, subscribed]);
    });
  };
  const bar = document.createElement('div');
  bar.style.cssText =
    'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:black;color:white;font:16px/1.4 system-ui,sans-serif;display:flex;gap:12px;align-items:center';
  bar.textContent = 'Loading your list…';
  document.body.append(bar);
  let same = 0;
  let height = 0;
  const step = () => {
    grab();
    same = document.body.scrollHeight === height ? same + 1 : 0;
    height = document.body.scrollHeight;
    if (same < 3) {
      scrollTo(0, height);
      setTimeout(step, 700);
      return;
    }
    if (!seen.size) {
      bar.textContent = 'No Webtoon series on this page. Open your Recent or Subscribed list on webtoons.com, then tap the bookmark again.';
      return;
    }
    const list = JSON.stringify([...seen.values()]);
    const url = app + '/' + String.fromCharCode(35) + 'webtoon=' + encodeURIComponent(list);
    const go = document.createElement('button');
    go.textContent = 'Send to InkNexus';
    go.style.cssText = 'min-height:44px;padding:0 16px;border:0;border-radius:10px;background:white;color:black;font:inherit;font-weight:700';
    go.onclick = () => {
      const t = document.createElement('textarea');
      t.value = url;
      document.body.append(t);
      t.select();
      document.execCommand('copy');
      t.remove();
      if (!drop) return void (location.href = url);
      go.remove();
      bar.textContent = 'Sending…';
      const fail = (why: string) => {
        bar.textContent = `Could not send the list (${why}). Opening InkNexus with it instead…`;
        setTimeout(() => (location.href = url), 2500);
      };
      fetch(app + '/api/webtoon', { method: 'POST', headers: { Authorization: 'Bearer ' + drop, 'Content-Type': 'application/json' }, body: list }).then(
        async (r) => {
          if (r.ok) bar.textContent = `Sent ${titles.size} series. Open InkNexus and they come in.`;
          else fail(await r.text());
        },
        () => fail('no connection'),
      );
    };
    const titles = new Set([...seen.keys()].map((h) => h.match(/title_?no=(\d+)/i)?.[1]));
    bar.textContent = `${titles.size} series ready. `;
    bar.append(go);
  };
  step();
}

/** The bookmarklet as a bookmark address that sends the list to the InkNexus at `app` (its origin), through the drop box when given a `drop` code. */
export function bookmarklet(app: string, drop = ''): string {
  return `javascript:void((${sendToInkNexus.toString().replace(/\s*\n\s*/g, ' ')})(${JSON.stringify(app)},${JSON.stringify(drop)}))`;
}

/** A string from the list, trimmed and kept short, or '' for anything else. */
function text(v: unknown): string {
  return typeof v === 'string' ? v.trim().slice(0, 100) : '';
}

/** The genre in a series path such as /en/slice-of-life/a-story, as Webtoon names it: 'Slice of life'. '' for a path with none. */
function genreOf(path: string[]): string {
  const slug = path.length > 3 ? path[2]! : '';
  const name = slug === 'sf' ? 'sci-fi' : slug.replace(/-/g, ' ');
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** The series in a list the bookmarklet sent, in the list's order: one per title, at the furthest episode it links to. Series with no episode read, such as suggestions on the page, are left out. */
export function parseWebtoonList(raw: unknown): WebtoonItem[] {
  const byTitle = new Map<string, WebtoonItem>();
  // Every series on the Subscribed list is one the reader follows, even with no episode read; elsewhere a series with no
  // episode is a suggestion.
  const subscribed = new Set<string>();
  for (const v of Array.isArray(raw) ? raw : []) {
    const no = Array.isArray(v) && typeof v[0] === 'string' ? webtoonNo(v[0]) : '';
    if (!no) continue;
    const u = new URL(v[0]);
    const q = u.searchParams;
    const parts = u.pathname.split('/');
    const page = parts.pop();
    if (!['viewer', 'list', 'episodeList'].includes(page!)) continue;
    if (v[5] === 'subscribed') subscribed.add(no);
    const ep = q.get('episode_no') || q.get('episodeNo') || String(v[2] ?? '').match(/(?:ep(?:isode)?\.?|#)\s*(\d+)/i)?.[1];
    const n = Number(ep) || 0;
    // Links are either /en/genre/series/(episode/viewer|list)?title_no= or, on the Recent list, /viewer?titleNo=&episodeNo=.
    const series = page === 'viewer' ? parts.slice(0, -1) : parts;
    const base = 'https://www.webtoons.com';
    const item = {
      title: typeof v[1] === 'string' ? v[1].trim() : '',
      url: series.length > 1 ? `${base}${series.join('/')}/list?title_no=${no}` : `${base}/episodeList?titleNo=${no}`,
      resume: page === 'viewer' && n ? base + u.pathname + u.search : '',
      n,
      genre: text(v[3]) || genreOf(series),
      author: text(v[4]),
    };
    const had = byTitle.get(no);
    if (!had) byTitle.set(no, item);
    else
      byTitle.set(no, {
        ...(item.n > had.n ? item : had),
        title: had.title || item.title,
        genre: had.genre || item.genre,
        author: had.author || item.author,
      });
  }
  return [...byTitle].filter(([no, w]) => w.title && (w.n || subscribed.has(no))).map(([, w]) => w);
}

/** The list in a link the bookmarklet made, opened or pasted. Throws when there is none. */
export function webtoonListIn(text: string): WebtoonItem[] {
  const at = text.indexOf(HASH);
  if (at < 0) throw new Error('no Webtoon list');
  return parseWebtoonList(JSON.parse(decodeURIComponent(text.slice(at + HASH.length).trim())));
}

/** Whether a link has a Webtoon list in it. */
export function hasWebtoonList(text: string): boolean {
  return text.includes(HASH);
}

/**
 * Turn on Open in the browser for the Webtoon sites among `links`, as they come into the library. webtoons.com does not
 * show inside other sites, and in the browser an iPhone opens its pages in the Webtoon app. The setting is kept on the
 * device, not in backups, so every way in sets it: the Webtoon import, a backup, and a link added by hand.
 */
export function openWebtoonInBrowser(links: Link[]) {
  for (const site of new Set(links.filter((l) => isWebtoon(l.url)).map((l) => host(l.url)))) if (!opensInBrowser(site)) setOpensInBrowser(site, true);
}

/** The genre and author from the list that `x` does not have yet. */
function aboutFrom(x: Pick<Series, 'genre' | 'author'>, w: Pick<Series, 'genre' | 'author'>): Pick<Series, 'genre' | 'author'> {
  return { ...(!x.genre && w.genre && { genre: w.genre }), ...(!x.author && w.author && { author: w.author }) };
}

/** A Webtoon link source, with the episode pattern read from its last episode's link so Continue follows the chapter number. */
function linkOf(w: WebtoonItem): Link {
  return { label: 'Webtoon', url: w.url, tpl: parseChUrl(w.resume)?.tpl || '', resume: w.resume, rn: w.n };
}

/**
 * A series already in the library takes the Webtoon episode and link when the list is further along, or when it has no
 * Webtoon link yet. A Webtoon link from before links had a pattern gets the pattern either way.
 */
function mergeOne(mine: Series, theirs: Series): Series {
  const about = aboutFrom(mine, theirs);
  if (Object.keys(about).length) mine = { ...mine, ...about };
  const l = theirs.links[0]!;
  const i = mine.links.findIndex((m) => isWebtoon(m.url));
  const ahead = theirs.last > mine.last;
  if (i >= 0 && !ahead && (mine.links[i]!.tpl || !l.tpl)) return mine;
  const take = ahead ? { url: l.url, resume: l.resume, rn: l.rn, tpl: l.tpl } : { tpl: l.tpl };
  const links = i < 0 ? [...mine.links, l] : mine.links.map((m, k) => (k === i ? { ...m, ...take } : m));
  return ahead ? { ...mine, links, last: theirs.last, t: theirs.t } : { ...mine, links };
}

/**
 * The library with a Webtoon list merged in. New series go to Plan to read, in the list's order, most recent first; series
 * already in the library stay on their shelves. `bare` is the series from the list already in the library with no AniList
 * or MangaDex source, such as ones whose look-up was cut short when the app closed, so importing the list again looks
 * them up.
 */
export function mergeWebtoon(lib: Series[], items: WebtoonItem[], now = Date.now()) {
  const incoming = items.map(
    (w, i): Series => ({ ...newSeries({ title: w.title, links: [linkOf(w)], last: w.n }), ...aboutFrom({}, w), shelf: 'plan', t: now - i }),
  );
  const { fresh, dupes } = planImport(lib, incoming);
  const merged = new Map(dupes.map((d) => [d.mine.id, mergeOne(d.mine, d.theirs)]));
  const next = [...lib.map((x) => merged.get(x.id) ?? x), ...fresh];
  const bare = [...merged.values()].filter((x) => !x.md && x.al === null).map((x) => x.id);
  return { lib: next, fresh: fresh.map((x) => x.id), bare, updated: lib.filter((x) => merged.has(x.id) && merged.get(x.id) !== x).length };
}

/** `x` with its exact title matches on AniList and MangaDex added as sources, where it has none yet. Its Webtoon link stays the selected source. */
export function withMatches(x: Series, al: SearchResult | null, md: SearchResult | null): Series {
  let y = x;
  if (al && y.al === null) y = { ...y, ...sourceFrom(y, al) };
  if (md && !y.md) {
    const i = y.links.findIndex((l) => isWebtoon(l.url));
    y = { ...y, ...sourceFrom(y, md), src: y.src || (i >= 0 ? 'l' + i : '') };
  }
  return y;
}

/**
 * The library with series `id` given its AniList and MangaDex matches. When another series already has one of them, the
 * two are the same series under different names: that one takes the Webtoon episode and link, updating its own Webtoon
 * link rather than adding a second, and `id` is dropped.
 */
export function addMatches(lib: Series[], id: string, al: SearchResult | null, md: SearchResult | null): { lib: Series[]; merged: boolean } {
  const x = lib.find((y) => y.id === id);
  if (!x) return { lib, merged: false };
  const mine = lib.find((y) => y.id !== id && ((md && y.md === String(md.ref)) || (al && y.al === al.ref)));
  if (!mine) return { lib: lib.map((y) => (y === x ? withMatches(x, al, md) : y)), merged: false };
  const one = { ...mergeOne(mine, x), al: mine.al ?? x.al };
  return { lib: lib.flatMap((y) => (y === x ? [] : y === mine ? [one] : [y])), merged: true };
}

/** How many titles go to AniList in one request. */
const BATCH = 10;

/** Look up newly imported series on AniList and MangaDex, a batch at a time, and add the exact title matches as sources. */
async function lookUp(ids: string[], toast: Toast) {
  const found = new Set<string>();
  let merged = 0;
  const add = (x: Series, al: SearchResult | null, md: SearchResult | null) => {
    if (!al && !md) return;
    found.add(x.id);
    const r = addMatches(getState().lib, x.id, al, md);
    if (r.merged) merged++;
    replaceState({ ...getState(), lib: r.lib });
  };
  try {
    for (let i = 0; i < ids.length; i += BATCH) {
      const batch = ids.slice(i, i + BATCH).flatMap((id) => findSeries(id) ?? []);
      if (!batch.length) continue;
      const al = await anilist.matchTitles(
        batch.map((x) => x.title),
        batch.map(hintOf),
      );
      batch.forEach((x, k) => add(x, al[k] ?? null, null));
      // One MangaDex search at a time stays well under its rate limit while the library checks for new chapters.
      // A series merged into one already in the library is gone, so it needs no search. The hint carries the AniList
      // match just added, so a MangaDex entry that links it wins.
      for (const x of batch) {
        const y = findSeries(x.id);
        if (y) add(x, null, await mangadex.matchTitle(x.title, hintOf(y)));
      }
    }
  } catch (e) {
    return toast(`Stopped looking up series on AniList and MangaDex (${why(e)}). ${found.size} matched; add the rest from a series with + Source`, 'error');
  }
  const same = merged ? `, ${merged} already in My Series` : '';
  toast(`Found ${found.size} of ${ids.length} Webtoon series on AniList or MangaDex${same}`);
}

/** Import the Webtoon list in `text`, a link the bookmarklet made, as importWebtoonList() does. */
export function importWebtoon(text: string, toast: Toast) {
  let items: WebtoonItem[];
  try {
    items = webtoonListIn(text);
  } catch {
    return toast('No Webtoon list found. On webtoons.com, tap the bookmark, then Send to InkNexus', 'error');
  }
  importWebtoonList(items, toast);
}

/** Import a Webtoon list into the library and say how it went, then look up the new and still bare series on AniList and MangaDex. */
export function importWebtoonList(items: WebtoonItem[], toast: Toast) {
  if (!items.length) return toast('That Webtoon list has no series. Open your Recent or Subscribed list on webtoons.com and tap the bookmark there', 'error');
  const r = mergeWebtoon(getState().lib, items);
  replaceState({ ...getState(), lib: r.lib });
  openWebtoonInBrowser(items.map(linkOf));
  const parts = [r.fresh.length && `${r.fresh.length} added to Plan to read`, r.updated && `${r.updated} updated`].filter(Boolean);
  const look = [...r.fresh, ...r.bare];
  if (!parts.length && !look.length) return toast('Webtoon list imported. Nothing changed');
  toast(`Webtoon list imported${parts.length ? `: ${parts.join(', ')}` : ''}${look.length ? '. Looking up covers on AniList and MangaDex…' : ''}`);
  if (look.length) void lookUp(look, toast);
}
