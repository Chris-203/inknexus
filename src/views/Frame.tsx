import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useApp, type View } from '../context';
import { HouseIcon } from '../components/HouseIcon';
import { TopBar } from '../components/TopBar';
import { fmt } from '../lib/format';
import { chapterLink, host, nextWhole, stepChapter } from '../lib/links';
import { useMoveControls } from '../lib/moveControls';
import { pasteChapterLink } from '../lib/pasteLink';
import { getFrameZoom, setFrameZoom, stepZoom, useRunsUnderStatusBar, ZOOM_STEPS } from '../lib/siteSettings';
import { setLast } from '../lib/store';
import type { Series } from '../lib/types';

/** A link-only source's own page, shown in the app. InkNexus never reads or copies its content. */
export function Frame({ x, view }: { x: Series; view: Extract<View, { name: 'frame' }> }) {
  const { navigate, goBack, toast } = useApp();
  const l = x.links[view.i]!;
  const u = view.url || l.url;
  const site = host(u);
  const [fz, setFz] = useState(() => getFrameZoom(site));
  const under = useRunsUnderStatusBar(site);
  // When the bar was last shown, or 0 while it is hidden. Showing it again restarts the timer below.
  const [shownAt, setShownAt] = useState(() => Date.now());
  const showBar = () => setShownAt(Date.now());
  // A new key mounts a fresh frame at the link, which reloads a page stuck on a captcha. The site's own address after
  // it moved on is walled off from the app, so the frame starts again from the link.
  const [loads, setLoads] = useState(0);
  const tools = useRef<HTMLDivElement>(null);
  // Dragging the controls keeps them shown while they move.
  const move = useMoveControls(site, tools, () => shownAt && showBar());

  // The site's scroll position is walled off from the app, so the bar cannot follow it. Instead it shows when a page
  // of the site loads (pages start at the top) and from the corner button, and hides once the site is tapped (the app
  // loses focus to it) or, where the browser does not report that, after a few seconds.
  useEffect(() => {
    if (!shownAt) return;
    const hide = () => setShownAt(0);
    const timer = setTimeout(hide, 5000);
    addEventListener('blur', hide);
    return () => {
      clearTimeout(timer);
      removeEventListener('blur', hide);
    };
  }, [shownAt]);

  const prevCh = stepChapter(view.ch, -1);
  const toChapter = (n: number) => navigate({ ...view, ch: n, url: chapterLink(l.tpl!, n) }, true);
  const next = () => {
    if (!l.tpl) return;
    setLast(x.id, Math.max(x.last || 0, view.ch));
    toast(`Chapter ${fmt(view.ch)} marked read`, 'update');
    toChapter(stepChapter(view.ch, 1));
  };
  // Without a chapter to step through, the arrows move the last chapter read instead.
  const last = x.last || 0;
  const markLast = (n: number) => {
    setLast(x.id, n);
    toast(`Now on chapter ${fmt(n)}`, 'update');
  };
  // The app cannot see which chapter the site moved on to, but a chapter link copied on the site says.
  const paste = async () => {
    const to = await pasteChapterLink(x.id, view.i, toast);
    // The site view can be closed while the paste waits for an answer.
    if (to && tools.current) navigate({ ...view, ch: to.num, url: to.url }, true);
  };
  // The site is laid out narrower and scaled back up to fill the screen, like the browser's text zoom.
  const zoom = (d: number) => {
    const z = stepZoom(fz, d);
    setFz(z);
    setFrameZoom(site, z);
    toast(`Site zoom ${Math.round(z * 100)}%`, 'update');
  };

  return (
    <div className={['fview', move.left && 'left', under && 'under'].filter(Boolean).join(' ')} style={move.style}>
      <TopBar off={!shownAt} over>
        <div className="chnav" {...move.panel}>
          {view.ch && l.tpl ? (
            <>
              <button aria-label={`Chapter ${fmt(prevCh)}`} onClick={() => toChapter(prevCh)}>
                ‹
              </button>
              <b>Ch. {fmt(view.ch)}</b>
              <button aria-label="Mark read and open next chapter" onClick={next}>
                ›
              </button>
            </>
          ) : (
            <>
              <button aria-label={`Back to chapter ${fmt(stepChapter(last, -1))}`} disabled={!last} onClick={() => markLast(stepChapter(last, -1))}>
                ‹
              </button>
              <b>Ch. {fmt(last)}</b>
              <button aria-label={`Mark chapter ${fmt(nextWhole(last))} read`} onClick={() => markLast(nextWhole(last))}>
                ›
              </button>
            </>
          )}
        </div>
        <div ref={tools} className="rtools" role="toolbar" aria-label="Site" aria-orientation="vertical" {...move.panel}>
          <button className="ibtn" aria-label="Back to series" onClick={() => goBack({ name: 'series', id: x.id })}>
            <HouseIcon />
          </button>
          <button className="ibtn" aria-label="Paste a copied chapter link" title="Paste a copied chapter link" onClick={() => void paste()}>
            {/* a clipboard with an arrow into it */}
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
              <path d="M9 3h6v4H9zM12 10.5v6.5M9 14l3 3 3-3" />
            </svg>
          </button>
          <button className="ibtn" aria-label="Zoom in" disabled={fz === ZOOM_STEPS.at(-1)} onClick={() => zoom(1)}>
            +
          </button>
          <button className="ibtn" aria-label="Zoom out" disabled={fz === ZOOM_STEPS[0]} onClick={() => zoom(-1)}>
            −
          </button>
          <button className="ibtn" aria-label="Reload" title="Reload" onClick={() => setLoads(loads + 1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 12a8 8 0 1 1-2.34-5.66" />
              <path d="M20 4v4h-4" />
            </svg>
          </button>
          <a className="ibtn" href={u} target="_blank" rel="noopener noreferrer" aria-label="Open in browser" title="Open in browser">
            ↗
          </a>
        </div>
      </TopBar>
      <div className="fwrap">
        <iframe
          key={loads}
          className="frame"
          style={{ '--fz': fz } as CSSProperties}
          src={u}
          sandbox="allow-scripts allow-same-origin allow-forms"
          referrerPolicy="no-referrer"
          title={x.title}
          onLoad={showBar}
        />
      </div>
      {!shownAt && (
        <button id="showbar" className="ibtn float" aria-label="Show the controls" onClick={showBar} {...move.panel}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="5" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="19" cy="12" r="2" />
          </svg>
        </button>
      )}
    </div>
  );
}
