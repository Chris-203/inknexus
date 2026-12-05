import { useApp, type View } from '../context';
import { newSeries } from './storage';
import { addSeries, fromResult, removeSeries } from './store';
import type { Chapter, SearchResult, Series } from './types';

/** How many of a chapter's `len` pages a preview shows: the first half, rounded up, so a one-page chapter shows whole. */
export function previewLength(len: number): number {
  return Math.ceil(len / 2);
}

/**
 * The chapter a series not in My Series is previewed from: its first one readable here, when that starts the series
 * (a chapter 0 such as a prologue, or chapter 1). None when MangaDex's list starts later, at chapter 50 say, or is empty.
 */
export function previewChapter(list: Chapter[]): Chapter | undefined {
  const c = list.find((k) => !k.ext);
  return c && c.num <= 1 ? c : undefined;
}

/** The series a Browse result's preview reads, kept out of My Series until the reader keeps reading. */
export function previewSeries(o: SearchResult): Series {
  return { ...newSeries(fromResult(o)), id: `preview:${o.src}:${o.ref}` };
}

/**
 * Keeping reading after a preview of Browse result `o`: adds it to My Series and opens `open(id)` in place of the
 * preview, with Undo on the toast, which takes the series out again and goes back to `undo`.
 */
export function useKeepReading() {
  const { navigate, toast } = useApp();
  return (o: SearchResult, open: (id: string) => View, undo: View) => {
    const x = addSeries(fromResult(o));
    navigate(open(x.id), true);
    toast('Added to My Series', undefined, {
      label: 'Undo',
      run: () => {
        navigate(undo, true);
        removeSeries(x.id);
      },
    });
  };
}
