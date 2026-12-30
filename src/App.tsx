import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties } from 'react';
import { AppContext, type AppApi, type SearchState, type Toast, type ToastAction, type View } from './context';
import { AskSheet } from './components/AskSheet';
import { ImportSheet } from './components/ImportSheet';
import { TabBar } from './components/TabBar';
import { useAsk } from './lib/ask';
import { saveBackup } from './lib/backup';
import { bookmarkedLink, takeBookmark } from './lib/chapterBookmark';
import { movedTo } from './lib/deviceSync';
import { chaptersDiffer, mergeImport, planImport, type Duplicate } from './lib/importBackup';
import { endLaunch } from './lib/launch';
import { showsReadingUpdates } from './lib/readingUpdates';
import { preloadBrowse } from './lib/searchResults';
import { previewSeries } from './lib/preview';
import { parseBackup } from './lib/storage';
import { findSeries, getState, isSaved, replaceState, useStore } from './lib/store';
import { catchSwipes } from './lib/swipe';
import type { Series as SeriesT } from './lib/types';
import { hasWebtoonList, importWebtoon, openWebtoonInBrowser } from './lib/webtoon';
import { useWebtoonDrop } from './lib/webtoonDrop';
import { Library } from './views/Library';
import { browseScroll, Search } from './views/Search';
import { Details } from './views/Details';
import { Series } from './views/Series';
import { Reader } from './views/Reader';
import { Frame } from './views/Frame';

// Views live in browser history as { v, back, from }, so the phone's back gesture moves through the app.
// `back` says there is an in-app view behind this one, and `from` names the view it was opened from.
const NAMES = ['library', 'search', 'details', 'series', 'reader', 'preview', 'frame'];

function viewOf(st: unknown): View | null {
  const v = (st as { v?: View } | null)?.v;
  return v && NAMES.includes(v.name) ? v : null;
}

function hasBack(): boolean {
  return !!(history.state as { back?: boolean } | null)?.back;
}

function cameFrom(): string | undefined {
  return (history.state as { from?: string } | null)?.from;
}

/** The series a view shows, or undefined when it is gone (removed, or its MangaDex source or link is). */
function seriesFor(view: View): SeriesT | undefined {
  if (!('id' in view)) return undefined;
  // Sync can give a series the id it has on another device while its page is open.
  const x = findSeries(movedTo(view.id));
  if (view.name === 'reader' && !x?.md) return undefined;
  if (view.name === 'frame' && !x?.links[view.i]) return undefined;
  return x;
}

export function App() {
  const [view, setView] = useState<View>(() => viewOf(history.state) || { name: 'library' });
  const [search, setSearch] = useState<SearchState>({ q: '', res: null, tag: null, sort: 'follows', filter: {} });
  const [message, setMessage] = useState<{ text: string; on: boolean; error: boolean; action?: ToastAction }>({ text: '', on: false, error: false });
  const [importing, setImporting] = useState<ReturnType<typeof planImport> | null>(null);
  const asking = useAsk();
  const toastTimer = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const library = useStore();
  // A preview reads a Browse result that is not in My Series, so its series is made up from the result.
  const preview = useMemo(() => (view.name === 'preview' ? previewSeries(view.o) : undefined), [view]);
  const x = preview ?? seriesFor(view);
  const gone = 'id' in view && !x;

  useEffect(() => {
    // The app places every view itself. Left to the browser, going back could scroll the reader, which is still showing,
    // to where the previous view was, down to the end of the chapter, and mark it read.
    history.scrollRestoration = 'manual';
    history.replaceState({ v: view, back: hasBack(), from: cameFrom() }, '');
    const pop = (e: PopStateEvent) => setView(viewOf(e.state) || { name: 'library' });
    addEventListener('popstate', pop);
    return () => removeEventListener('popstate', pop);
    // Only on mount: this records the first view in history; later views are recorded by navigate().
  }, []);

  // The bookmarklet opens the app with a Webtoon list in the address; import it once and take it out of the address.
  useEffect(() => {
    if (!hasWebtoonList(location.hash)) return;
    const list = location.hash;
    history.replaceState(history.state, '', location.pathname + location.search);
    importWebtoon(list, toast);
  }, []);

  // Once the first screen has drawn, its covers decide when the launch screen goes.
  useEffect(endLaunch, []);

  // Only on opening the app, so the Search tab opens on its results.
  useEffect(() => preloadBrowse(search.tag, search.sort), []);

  // Keyed by MangaDex id, so keeping reading after a preview, or Undo, changes the series without reloading the pages.
  const readerKey = x && (view.name === 'reader' || view.name === 'preview') ? `${x.md}:${view.n}` : null;
  const lastReader = useRef<string | null>(null);
  // Braces matter: newer Chrome returns a Promise from scrollTo, and React would call it as the cleanup.
  useLayoutEffect(() => {
    // The same reader staying open, after a preview, stays where it is.
    const same = readerKey !== null && readerKey === lastReader.current;
    lastReader.current = readerKey;
    if (!same) window.scrollTo(0, 0);
  }, [view]);

  const full = view.name === 'reader' || view.name === 'preview' || view.name === 'frame';
  // A series' page and a Browse result cover the bottom bar, like a page opened from a list in a native app.
  const info = view.name === 'series' || view.name === 'details';
  useEffect(() => void document.body.classList.toggle('nonav', full), [full]);
  useEffect(() => void document.body.classList.toggle('info', info), [info]);
  // The reader and the site view have their own touches.
  useEffect(() => (full ? undefined : catchSwipes()), [full]);

  const navigate = useCallback((v: View, replace = false) => {
    if (replace) history.replaceState({ v, back: hasBack(), from: cameFrom() }, '');
    else history.pushState({ v, back: true, from: viewOf(history.state)?.name }, '');
    setView(v);
  }, []);

  useEffect(() => {
    if (gone) navigate({ name: 'library' }, true);
  }, [gone, navigate]);

  // history.back() would first step back through the pages a site in the site view went to, one at a time.
  // navigation.back() skips those and goes to the app's previous view; older browsers without it use history.back().
  // iOS can bring a closed app back on its last view without the ones behind it, so going back would do nothing.
  const goBack = useCallback(
    (fallback: View) => {
      if (!hasBack() || window.navigation?.canGoBack === false) navigate(fallback, true);
      else if (window.navigation) navigation.back();
      else history.back();
    },
    [navigate],
  );

  const hideToast = () => setMessage((m) => ({ ...m, on: false }));
  const toast: Toast = useCallback((text, kind, action) => {
    if (kind === 'update' && !showsReadingUpdates()) return;
    setMessage({ text, on: true, error: kind === 'error', action });
    clearTimeout(toastTimer.current);
    // A message with a button stays longer, to give time to reach it.
    toastTimer.current = window.setTimeout(hideToast, action ? 5000 : 3200);
  }, []);
  useWebtoonDrop(toast);

  // After every change, so it takes the place of a message saying the change worked.
  useEffect(() => {
    if (isSaved()) return;
    toast("Not saved: this browser's storage is full or blocked. Export a backup to keep your changes", 'error', {
      label: 'Export',
      run: () => void saveBackup(getState()),
    });
  }, [library, toast]);

  // The Safari bookmark opens the app with a chapter's link in the address; take it out, then open its series.
  useEffect(() => {
    const u = bookmarkedLink(location.hash);
    if (u === null) return;
    history.replaceState(history.state, '', location.pathname + location.search);
    void takeBookmark(u, toast).then((id) => id && navigate({ name: 'series', id }));
  }, []);

  const api: AppApi = useMemo(
    () => ({ navigate, goBack, toast, importBackup: () => fileRef.current?.click(), search, setSearch }),
    [navigate, goBack, toast, search],
  );

  // New series are added; duplicates are merged, taking the backup's reading progress only where chosen.
  const finishImport = (plan: ReturnType<typeof planImport>, fromBackup: Duplicate[]) => {
    const lib = getState().lib;
    const next = mergeImport(lib, plan.fresh, plan.dupes, fromBackup);
    replaceState({ ...getState(), lib: next });
    openWebtoonInBrowser(next.flatMap((x) => x.links));
    const updated = lib.filter((x, i) => JSON.stringify(x) !== JSON.stringify(next[i])).length;
    const parts = [plan.fresh.length && `${plan.fresh.length} added`, updated && `${updated} updated`].filter(Boolean);
    toast(parts.length ? `Backup imported: ${parts.join(', ')}` : 'Backup imported. Nothing changed');
  };

  const onImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    file
      .text()
      .then(parseBackup)
      .then((next) => {
        const plan = planImport(getState().lib, next.lib);
        if (plan.dupes.some(chaptersDiffer)) setImporting(plan);
        else finishImport(plan, []);
      })
      .catch(() => toast('That file is not an InkNexus backup', 'error'));
  };

  const tab = view.name === 'search' || view.name === 'details' ? 'search' : 'library';
  // My Series and Browse stay mounted once opened, hidden under the other views, so coming back to one shows its covers
  // at once instead of making each cover load again, a gray box and then the image. The reader and the site view let
  // them go, so a hidden My Series never checks for new chapters while a chapter loads.
  const [kept, setKept] = useState<(typeof tab)[]>([]);
  const keep: typeof kept = full ? [] : kept.includes(tab) ? kept : [...kept, tab];
  if (keep.length !== kept.length) setKept(keep);
  // While a swipe closes a series' page or a Browse result, the tab it was opened from shows under it, where going back lands.
  const under = info && cameFrom() === tab ? tab : null;
  return (
    <AppContext.Provider value={api}>
      <div id="app">
        {kept.includes('library') && (
          <div hidden={view.name !== 'library'} className={under === 'library' ? 'under' : undefined}>
            <Library />
          </div>
        )}
        {kept.includes('search') && (
          <div
            hidden={view.name !== 'search'}
            className={under === 'search' ? 'under' : undefined}
            style={under === 'search' ? ({ '--y': `${browseScroll()}px` } as CSSProperties) : undefined}
          >
            <Search on={view.name === 'search'} />
          </div>
        )}
        {view.name === 'details' && <Details key={`${view.o.src}:${view.o.ref}`} o={view.o} />}
        {x && view.name === 'series' && <Series key={x.id} x={x} info={view.info} />}
        {readerKey && x && (view.name === 'reader' || view.name === 'preview') && (
          <Reader key={readerKey} x={x} n={view.n} preview={view.name === 'preview' ? view.o : undefined} />
        )}
        {x && view.name === 'frame' && <Frame key={`${x.id}:${view.i}:${view.url}`} x={x} view={view} />}
      </div>
      <TabBar tab={tab} hidden={full || info} go={(t) => view.name !== t && navigate({ name: t })} />
      <div id="toast" role="status" className={`${message.on ? 'on' : ''}${message.error ? ' error' : ''}`}>
        {message.text}
        {message.action && (
          <button
            tabIndex={message.on ? undefined : -1}
            onClick={() => {
              message.action!.run();
              hideToast();
            }}
          >
            {message.action.label}
          </button>
        )}
      </div>
      <input ref={fileRef} type="file" accept="application/json" hidden onChange={onImport} />
      {importing && (
        <ImportSheet
          dupes={importing.dupes.filter(chaptersDiffer)}
          added={importing.fresh.length}
          onImport={(fromBackup) => finishImport(importing, fromBackup)}
          onClose={() => setImporting(null)}
        />
      )}
      {asking && <AskSheet q={asking} />}
    </AppContext.Provider>
  );
}
