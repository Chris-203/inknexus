import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useApp, type View } from '../context';
import { HouseIcon } from '../components/HouseIcon';
import { TopBar } from '../components/TopBar';
import { fmt } from '../lib/format';
import { chapterLink, host, nextWhole, stepChapter } from '../lib/links';
import { useMoveControls } from '../lib/moveControls';
import { getFrameZoom, setFrameZoom, stepZoom, ZOOM_STEPS } from '../lib/siteSettings';
import { sharePage } from '../lib/share';
import { setLast } from '../lib/store';
import type { Series } from '../lib/types';

/** A link-only source's own page, shown in the app. InkNexus never reads or copies its content. */
export function Frame({ x, view }: { x: Series; view: Extract<View, { name: 'frame' }> }) {
  const { navigate, goBack, toast } = useApp();
  const l = x.links[view.i]!;
  const u = view.url || l.url;
  const site = host(u);
  const [fz, setFz] = useState(() => getFrameZoom(site));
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
  // The site is laid out narrower and scaled back up to fill the screen, like the browser's text zoom.
  const zoom = (d: number) => {
    const z = stepZoom(fz, d);
    setFz(z);
    setFrameZoom(site, z);
    toast(`Site zoom ${Math.round(z * 100)}%`, 'update');
  };

  return (
    <div className={move.left ? 'fview left' : 'fview'} style={move.style}>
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
          <button className="ibtn" aria-label="Share" title="Share" onClick={() => void sharePage(x.title, u, toast)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 15V3" />
              <path d="M8 7l4-4 4 4" />
              <path d="M8 11H6v10h12V11h-2" />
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
