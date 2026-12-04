import { useRef } from 'react';
import { chapterNote, fmt } from '../lib/format';
import { usePageLoads } from '../lib/pageLoads';
import { previewLength, useKeepReading } from '../lib/preview';
import { usePullNext } from '../lib/pullNext';
import { setSpot } from '../lib/spots';
import type { Chapter, SearchResult } from '../lib/types';
import { useLoad } from '../lib/useLoad';
import * as mangadex from '../sources/mangadex';
import { PreviewEnd } from './PreviewEnd';
import { PullNext } from './PullNext';
import { ReaderPages } from './ReaderPages';
import { Skeleton } from './Skeleton';

/**
 * The Preview tab of Browse result `o`: the first half of chapter `c`, its first chapter. Keeping reading, by pulling up
 * at the end or with the button, adds the series and opens the reader where the preview ended.
 */
export function PreviewPages({ o, c }: { o: SearchResult; c: Chapter }) {
  const pages = useLoad(c.id, () => mangadex.pages(c.id));
  const wrap = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const { shown, onImgLoad, onImgError } = usePageLoads(pagesRef, c, false);
  const shownPages = pages?.state === 'done' ? pages.value.slice(0, previewLength(pages.value.length)) : [];
  const keep = useKeepReading();
  const keepReading = () =>
    keep(
      o,
      (id) => {
        // The reader opens where the preview ended, at the first page it did not show.
        setSpot(id, c.num, { i: shownPages.length, f: 0 });
        return { name: 'reader', id, n: c.num };
      },
      { name: 'details', o },
    );
  // Only once the last page has shown or failed, so a pull never skips pages still loading.
  const pulled = usePullNext(shownPages.length && shown[shownPages.length - 1] ? keepReading : undefined);

  if (pages?.state === 'error')
    return <p className="hint">Could not load the preview ({pages.error}). Open the series again, or pick a chapter under Chapters.</p>;
  if (pages?.state !== 'done') return <Skeleton kind="pages" label="Loading preview…" />;
  return (
    <div className={`pvstrip${pulled ? ' pulling' : ''}`} style={pulled ? { transform: `translateY(${-pulled}px)` } : undefined}>
      {/* MangaDex's rules: credit the scanlation group and MangaDex wherever chapters are read. */}
      <p className="hint">
        Ch. {fmt(c.num)}
        {chapterNote(c) && ` · ${chapterNote(c)}`} · MangaDex
      </p>
      <ReaderPages c={c} pages={shownPages} shown={shown} eagerTo={-1} wrapRef={wrap} pagesRef={pagesRef} onLoad={onImgLoad} onError={onImgError} />
      <PreviewEnd onKeep={keepReading} />
      {!!shown[shownPages.length - 1] && <PullNext pulled={pulled} label="Pull to keep reading" />}
    </div>
  );
}
