import { fmt } from '../lib/format';
import { host, nextWhole } from '../lib/links';
import { useOpenLink } from '../lib/openLink';
import { useOpensInBrowser } from '../lib/siteSettings';
import type { Link, Series as SeriesT } from '../lib/types';

/**
 * A link source's ways in, shown above the source chips like MangaDex's Continue: Continue or the saved link, and its
 * series page. Without a chapter pattern the saved link is only offered until the last chapter read moves past it.
 */
export function LinkOpen({ x, l, i, shown }: { x: SeriesT; l: Link; i: number; shown: number }) {
  const ob = useOpensInBrowser(host(l.url));
  const open = useOpenLink(x, l, i, shown);
  const resume = !l.tpl && !!l.resume && shown <= (l.rn || 0);
  // Sites such as Comix give each chapter its own id, so a chapter's link cannot be made from its number.
  const past = !l.tpl && !!l.resume && !resume;
  return (
    <>
      <div className="pad acts">
        {l.tpl && (
          <button className="btn" onClick={() => open('cont')}>
            Continue with ch. {nextWhole(shown)}
          </button>
        )}
        {resume && (
          <button className="btn" onClick={() => open('resume')}>
            Resume ch. {fmt(l.rn || 0)}
          </button>
        )}
        <button className={`btn${l.tpl || resume ? ' ghost' : ''}`} onClick={() => open('page')}>
          Series page{ob ? ' ↗' : ''}
        </button>
      </div>
      {past && (
        <p className="hint">
          This site can't open ch. {nextWhole(shown)} from its number. Pick it on the series page, or copy its link and use ⋮ › Update chapter from a copied
          link.
        </p>
      )}
    </>
  );
}
