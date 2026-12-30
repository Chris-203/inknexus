import type { Toast } from '../context';
import { syncNow } from './deviceSync';
import { fmt } from './format';
import { isChapterOf, parseChUrl } from './links';
import { webtoonNo } from './match';
import { setFromLink } from './pasteLink';
import { findSeries, getState, updateSeries } from './store';
import type { Series } from './types';

const HASH = '#chapter=';

/**
 * A bookmark address that opens the InkNexus at `app` (its origin) with the address of the page it is tapped on, and
 * nothing else from that page. It spells # as a character code because a bookmark address can lose what follows a #.
 */
export function chapterBookmark(app: string): string {
  return `javascript:void(location.href=${JSON.stringify(app + '/')}+String.fromCharCode(35)+'chapter='+encodeURIComponent(location.href))`;
}

/** The chapter link in an address the bookmark opened, or null when it was not opened by the bookmark. */
export function bookmarkedLink(hash: string): string | null {
  if (!hash.startsWith(HASH)) return null;
  try {
    return decodeURIComponent(hash.slice(HASH.length));
  } catch {
    return '';
  }
}

/** The series in `lib` chapter link `u` is of, with the index of its link source, or null when none is. */
export function seriesAt(lib: Series[], u: string): { id: string; i: number } | null {
  const no = webtoonNo(u);
  for (const x of lib) {
    const i = x.links.findIndex((l) => (no ? webtoonNo(l.url) === no : isChapterOf(l, u)));
    if (i >= 0) return { id: x.id, i };
  }
  return null;
}

/** Set the chapter of the series `u` is of, from the bookmark. Gives the series' id, or null after saying what was wrong. */
export async function takeBookmark(u: string, toast: Toast): Promise<string | null> {
  if (!parseChUrl(u)) {
    toast("No chapter number in that page's address. Open a chapter, then tap the bookmark.", 'error');
    return null;
  }
  let at = seriesAt(getState().lib, u);
  if (!at) {
    // It may have been added on another device since this one last synced.
    await syncNow();
    at = seriesAt(getState().lib, u);
  }
  if (!at) {
    toast('No series here has that link. Open the series and add the site with + Source, or add a new one with + in My Series.', 'error');
    return null;
  }
  const { id, i } = at;
  const { last, links } = findSeries(id)!;
  const n = setFromLink(id, i, u)!;
  // Tapped by mistake, or on an older chapter, the bookmark would lose the reader's place.
  toast(`Now on chapter ${fmt(n)}`, undefined, { label: 'Undo', run: () => updateSeries(id, () => ({ last, links })) });
  return id;
}
