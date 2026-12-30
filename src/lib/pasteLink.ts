import { askText } from './ask';
import { fmt } from './format';
import { relink } from './links';
import { findSeries, setLast, updateSeries } from './store';
import type { Toast } from '../context';

/** The link or text on the clipboard, or '' when it holds neither. iPhone's Copy Link leaves only a link, which readText() does not see. */
async function clipboardText(): Promise<string> {
  const items = await navigator.clipboard.read();
  for (const type of ['text/uri-list', 'text/plain']) {
    const item = items.find((c) => c.types.includes(type));
    const text = item && (await (await item.getType(type)).text()).trim();
    if (text) return text;
  }
  return '';
}

/**
 * The link or text on the clipboard, or where there is none or it cannot be read, pasted into a sheet titled `title` with a box
 * labeled `field` that holds `value` to start.
 */
export async function pastedText(title: string, field: string, value = ''): Promise<string> {
  const text = await clipboardText().catch(() => '');
  return text || askText(title, field, 'Done', value);
}

/** Set the chapter of series `seriesId` from chapter link `u`, and teach its link source `i` the link's URL pattern. Gives the chapter number, or null when the link has none or the source is gone. */
export function setFromLink(seriesId: string, i: number, u: string): number | null {
  const l = findSeries(seriesId)?.links[i];
  const made = l && relink(l, u);
  if (!made) return null;
  updateSeries(seriesId, (x) => ({ links: x.links.map((o, k) => (k === i ? made.link : o)) }));
  setLast(seriesId, made.r.num);
  return made.r.num;
}

/** Read a chapter link from the clipboard (or a sheet to paste it in), and set the chapter and link source `i` from it. Gives the link and its chapter number, or null when it had none. */
export async function pasteChapterLink(seriesId: string, i: number, toast: Toast): Promise<{ url: string; num: number } | null> {
  const old = findSeries(seriesId)?.links[i];
  // The box starts with the link it has now, selected, so a paste replaces it.
  const t = await pastedText('Paste the chapter link', 'Chapter link', old?.resume || old?.url);
  const num = setFromLink(seriesId, i, t);
  if (num === null) {
    toast('No chapter number found. Copy a chapter link first.', 'error');
    return null;
  }
  toast(`Now on chapter ${fmt(num)}`, 'update');
  return { url: t, num };
}
