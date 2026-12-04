import { newSeries } from './storage';
import { fromResult } from './store';
import type { SearchResult, Series } from './types';

/** How many of a chapter's `len` pages a preview shows: the first half, rounded up, so a one-page chapter shows whole. */
export function previewLength(len: number): number {
  return Math.ceil(len / 2);
}

/** The series a Browse result's preview reads, kept out of My Series until the reader keeps reading. */
export function previewSeries(o: SearchResult): Series {
  return { ...newSeries(fromResult(o)), id: `preview:${o.src}:${o.ref}` };
}
