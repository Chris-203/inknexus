import { askText } from './ask';
import { fmt } from './format';
import { parseChUrl } from './links';
import { setLast, updateSeries } from './store';
import type { Toast } from '../context';

/** The text on the clipboard, or where the clipboard cannot be read, pasted into a sheet titled `title` with a box labeled `field`. */
export async function pastedText(title: string, field: string): Promise<string> {
  try {
    return (await navigator.clipboard.readText()).trim();
  } catch {
    return askText(title, field, 'Done');
  }
}

/** Read a chapter link from the clipboard (or a sheet to paste it in), set the chapter from it, and teach link source `i` its URL pattern. */
export async function pasteChapterLink(seriesId: string, i: number, toast: Toast) {
  const t = await pastedText('Paste the chapter link', 'Chapter link');
  const r = parseChUrl(t);
  if (!r) return toast('No chapter number found. Copy a chapter link first.', 'error');
  updateSeries(seriesId, (x) => ({
    links: x.links.map((l, k) => (k === i ? { ...l, tpl: r.tpl, resume: t, rn: r.num, ...(r.idPrefixed ? { url: r.series } : {}) } : l)),
  }));
  setLast(seriesId, r.num);
  toast(`Now on chapter ${fmt(r.num)}`, 'update');
}
