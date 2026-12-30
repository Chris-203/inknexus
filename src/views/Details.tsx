import { useState, type ReactNode } from 'react';
import { useApp } from '../context';
import { About } from '../components/About';
import { ChapterRows } from '../components/ChapterRows';
import { MoreLikeThis } from '../components/MoreLikeThis';
import { MoreInfo } from '../components/MoreInfo';
import { PreviewPages } from '../components/PreviewPages';
import { useReadChapter } from '../components/ReadButton';
import { Skeleton } from '../components/Skeleton';
import { Trailer } from '../components/Trailer';
import { imageSrc } from '../lib/api';
import { retryChapters, useChapters } from '../lib/chapters';
import { loadDetails, savedDetails } from '../lib/details';
import { previewChapter } from '../lib/preview';
import { norm } from '../lib/format';
import { useRanking } from '../lib/ranking';
import { addSeries, fromResult, updateSeries, useStore } from '../lib/store';
import { useSwipe } from '../lib/swipe';
import type { Chapter, SearchResult } from '../lib/types';
import { useLoad } from '../lib/useLoad';
import * as mangadex from '../sources/mangadex';

/**
 * A Browse result before it is added, laid out like a series page: a big cover with the title and Add to My Series beside it,
 * the synopsis, tags and facts and, on MangaDex, its chapters. A series that starts on MangaDex opens on its Preview tab, the first
 * half of its first chapter, and reading a chapter before adding opens a preview of that chapter's first half.
 */
export function Details({ o }: { o: SearchResult }) {
  const { navigate, goBack, toast } = useApp();
  const { lib } = useStore();
  const [adding, setAdding] = useState(false);
  const [tab, setTab] = useState<'preview' | 'chapters' | null>(null);
  const swipe = useSwipe(
    (dir) => dir === 1,
    () => goBack({ name: 'search' }),
    true,
  );
  const like = { title: o.title, al: o.src === 'al' ? Number(o.ref) : (o.al ?? null), md: o.src === 'md' ? String(o.ref) : null };
  const more = useLoad(
    `${o.src}:${o.ref}`,
    () => loadDetails(like),
    () => savedDetails(like),
  );
  const ex = o.src === 'md' ? lib.find((x) => x.md === o.ref) : lib.find((x) => x.al === o.ref || norm(x.title) === norm(o.title));
  const d = more?.state === 'done' ? more.value : null;
  const al = o.src === 'al' ? Number(o.ref) : d?.al;
  // A MangaDex result's AniList id comes with its details, so its ranking loads after them.
  const rank = useRanking(ex, al);

  const add = async () => {
    setAdding(true);
    const n = addSeries(fromResult(o));
    if (al && rank?.state === 'done') updateSeries(n.id, () => ({ info: { ...rank.value, al, at: Date.now() } }));
    let msg = 'Added to My Series';
    if (o.src === 'al') {
      try {
        const hit = (await mangadex.search(o.title)).find((k) => norm(k.title) === norm(o.title));
        if (hit) {
          updateSeries(n.id, () => ({ md: String(hit.ref) }));
          msg = 'Added. Found it on MangaDex too';
        }
      } catch {
        // MangaDex is optional here: the series is added with its AniList links either way.
      }
    }
    toast(msg);
    // The series opens in My Series, in place of this screen, so going back from it goes to My Series.
    navigate({ name: 'library' }, true);
    navigate({ name: 'series', id: n.id });
    return n;
  };

  const chs = useChapters(o.src === 'md' ? String(o.ref) : null);
  const read = useReadChapter();
  // Only a series whose start is on MangaDex is previewed, from its Preview tab, which it opens on.
  const first = !ex && chs?.status === 'ready' ? previewChapter(chs.list.chapters) : undefined;
  const shown = first ? (tab ?? 'preview') : 'chapters';
  // A chapter on MangaDex of a series with a preview opens as a preview too; keeping reading there adds the series.
  // Otherwise reading a chapter adds the series first, so the reader has a series to keep progress in.
  const readChapter = async (c: Chapter) => {
    if (first && !c.ext) return navigate({ name: 'preview', o, n: c.num });
    read((ex ?? (await add())).id, c);
  };

  let chapters: ReactNode = null;
  if (chs?.status === 'loading') chapters = <Skeleton kind="chapters" label="Loading chapters…" />;
  else if (chs?.status === 'error')
    chapters = (
      <>
        <p className="hint">Could not load chapters from MangaDex ({chs.error}).</p>
        <div className="pad acts">
          <button className="btn ghost" onClick={() => retryChapters(String(o.ref))}>
            Try again
          </button>
        </div>
      </>
    );
  else if (chs?.status === 'ready')
    chapters = chs.list.chapters.length ? (
      <ChapterRows all={chs.list.chapters} disabled={adding} open={(c) => void readChapter(c)} />
    ) : (
      <p className="hint">MangaDex has no English chapters to read for this title.</p>
    );

  return (
    <div ref={swipe}>
      <div className="backbar">
        <button className="ibtn" aria-label="Back" onClick={() => goBack({ name: 'search' })}>
          ‹
        </button>
      </div>
      <div className="top">
        {o.cover ? <img className="cover" src={imageSrc(o.cover)} referrerPolicy="same-origin" alt="" /> : <span className="cover" />}
        <div className="info">
          <h2>{o.title}</h2>
          {ex ? (
            <button className="btn" onClick={() => navigate({ name: 'series', id: ex.id })}>
              Open in My Series
            </button>
          ) : (
            // With a preview to read, adding without reading is the smaller choice.
            <button className={first ? 'btn ghost' : 'btn'} disabled={adding} onClick={() => void add()}>
              Add to My Series
            </button>
          )}
        </div>
      </div>
      <div className="dtl">
        {/* A row keeps only the start of the synopsis; the details have all of it. */}
        <About desc={d?.desc || o.desc} d={more} on={o.src === 'md' ? 'On MangaDex' : 'On AniList'} english={o.src === 'md'} />
        <MoreInfo r={rank} />
        <Trailer al={al} />
      </div>
      {first && (
        <div className="tabs" role="group" aria-label="Preview or chapters">
          <button aria-pressed={shown === 'preview'} onClick={() => setTab('preview')}>
            Preview
          </button>
          <button aria-pressed={shown === 'chapters'} onClick={() => setTab('chapters')}>
            Chapters
          </button>
        </div>
      )}
      {/* The preview ends the page, so pulling up at its end keeps reading; its pages load only while it shows. */}
      {first && shown === 'preview' ? (
        <PreviewPages o={o} c={first} />
      ) : chs?.status === 'loading' ? (
        // Until the chapters say whether there is a preview, only they show loading.
        chapters
      ) : (
        <>
          <MoreLikeThis x={{ title: o.title, al: o.src === 'al' ? Number(o.ref) : null, md: o.src === 'md' ? String(o.ref) : null }} />
          {chapters}
        </>
      )}
      {o.src === 'md' && shown === 'chapters' && (
        <p className="credit">
          Chapters and data from MangaDex{al ? ', with the score and more tags from AniList' : ''}. Scanlation groups are credited on each chapter.{' '}
          <a href={mangadex.mangaUrl(String(o.ref))} target="_blank" rel="noopener noreferrer">
            View on MangaDex ↗
          </a>
        </p>
      )}
    </div>
  );
}
