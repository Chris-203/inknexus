import { useRef } from 'react';
import { Sheet, useSheet } from './Sheet';
import { useApp } from '../context';
import { host, linkName } from '../lib/links';
import { pasteChapterLink } from '../lib/pasteLink';
import { setOpensInBrowser, setRunsUnderStatusBar, useOpensInBrowser, useRunsUnderStatusBar } from '../lib/siteSettings';
import { updateSeries } from '../lib/store';
import type { Link, Series as SeriesT } from '../lib/types';

/**
 * The series page's ⋮ menu: renaming the series and, when a link-only source `l` is shown, that source's actions:
 * updating the chapter from a copied link (also after it knows its chapter link pattern, so it can follow a site to a
 * new address), opening it in the browser, and moving or removing it.
 */
export function LinkMenuSheet({
  x,
  l,
  i,
  onRename,
  onMove,
  onClose,
}: {
  x: SeriesT;
  l?: Link;
  i: number;
  onRename: () => void;
  onMove: () => void;
  onClose: () => void;
}) {
  const { toast } = useApp();
  const site = l ? host(l.url) : '';
  const ob = useOpensInBrowser(site);
  const under = useRunsUnderStatusBar(site);
  // What runs once the sheet has slid out: closing, or the next step of a button that closes it.
  const then = useRef(onClose);
  const sheet = useSheet(() => then.current());
  const closeThen = (f: () => void) => {
    then.current = f;
    sheet.close();
  };
  const name = l ? linkName(l) : x.title;

  return (
    <Sheet label={`More for ${name}`} sheet={sheet}>
      <h2>{name}</h2>
      <div className="rows">
        {l && (
          <button
            className={l.tpl ? undefined : 'main'}
            onClick={() => {
              // The clipboard is read while the tap still counts as one, which iPhone Safari requires.
              void pasteChapterLink(x.id, i, toast);
              sheet.close();
            }}
          >
            Update chapter from a copied link
          </button>
        )}
        <button onClick={() => closeThen(onRename)}>Rename series</button>
        {l && (
          <>
            <a href={l.url} target="_blank" rel="noopener noreferrer">
              Open in browser
            </a>
            <button onClick={() => closeThen(onMove)}>Move to another series</button>
            <button
              className="danger"
              onClick={() =>
                closeThen(() => {
                  onClose();
                  updateSeries(x.id, (s) => ({ links: s.links.filter((_, k) => k !== i), src: '' }));
                })
              }
            >
              Remove this source
            </button>
          </>
        )}
      </div>
      {l && (
        <p className="hint">
          Copy a chapter link on the site first. InkNexus reads its chapter number and, where it can, learns the pattern so Continue works. A link from the
          site's new address moves this source there.
        </p>
      )}
      {l && (
        <>
          <div className="pad">
            <label className="opt">
              Open {site} in the browser instead of in the app
              <input
                type="checkbox"
                role="switch"
                checked={ob}
                onChange={(e) => {
                  setOpensInBrowser(site, e.target.checked);
                  toast(e.target.checked ? `${site} will open in the browser` : `${site} will open in the app`);
                }}
              />
            </label>
          </div>
          <p className="hint">
            Turn this on if the in-app view is blank, shows a warning, or zooms the whole app when you pinch it (iPhone)
            {ob ? `. After reading there, come back and tap +${l.tpl ? '' : ' or Update'}` : ''}.
          </p>
          <div className="pad">
            <label className="opt">
              Run {site} under the status bar
              <input type="checkbox" role="switch" checked={under} onChange={(e) => setRunsUnderStatusBar(site, e.target.checked)} />
            </label>
          </div>
          <p className="hint">Turn this on if the site already leaves room for the status bar at its top (Home Screen app on iPhone).</p>
        </>
      )}
    </Sheet>
  );
}
