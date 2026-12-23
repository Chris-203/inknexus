import { askText } from './ask';
import { fmt } from './format';
import { relink } from './links';
import { findSeries, setLast, updateSeries } from './store';
import type { Toast } from '../context';

/**
 * The text on the clipboard, or where the clipboard cannot be read, pasted into a sheet titled `title` with a box
 * labeled `field` that holds `value` to start.
 */
export async function pastedText(title: string, field: string, value = ''): Promise<string> {
  try {
    return (await navigator.clipboard.readText()).trim();
  } catch {
    return askText(title, field, 'Done', value);
  }
}

/** Read a chapter link from the clipboard (or a sheet to paste it in), set the chapter from it, and teach link source `i` its URL pattern. Gives the link and its chapter number, or null when it had none. */
export async function pasteChapterLink(seriesId: string, i: number, toast: Toast): Promise<{ url: string; num: number } | null> {
  const old = findSeries(seriesId)?.links[i];
  // The box starts with the link it has now, selected, so a paste replaces it.
  const t = await pastedText('Paste the chapter link', 'Chapter link', old?.resume || old?.url);
  const l = findSeries(seriesId)?.links[i];
  const made = l && relink(l, t);
  if (!made) {
    toast('No chapter number found. Copy a chapter link first.', 'error');
    return null;
  }
  updateSeries(seriesId, (x) => ({ links: x.links.map((o, k) => (k === i ? made.link : o)) }));
  setLast(seriesId, made.r.num);
  toast(`Now on chapter ${fmt(made.r.num)}`, 'update');
  return { url: t, num: made.r.num };
}
