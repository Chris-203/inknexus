import { mangaUrl } from '../sources/mangadex';
import { why } from './api';
import { shownSource } from './store';
import type { Series } from './types';
import type { Toast } from '../context';

/** The page to share for a series: MangaDex's title page or the link source's page, whichever it shows, or none when every source is hidden. */
export function shareUrl(x: Series): string | undefined {
  const k = shownSource(x);
  if (k === 'md') return mangaUrl(x.md!);
  return k ? x.links[Number(k.slice(1))]?.url : undefined;
}

/** Share a series' title and page through the share sheet, or copy them where the browser has none. */
export function shareSeries(x: Series, toast: Toast) {
  return sharePage(x.title, shareUrl(x), toast);
}

/** Share a title and page through the share sheet, or copy them where the browser has none. */
export async function sharePage(title: string, url: string | undefined, toast: Toast) {
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) toast(`Could not share (${why(e)}). Tap Share again`, 'error');
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(url ? `${title} ${url}` : title);
    toast(url ? 'Copied the link' : 'Copied the title');
  } catch {
    toast('Could not copy. Allow clipboard access for InkNexus, then tap Share again', 'error');
  }
}
