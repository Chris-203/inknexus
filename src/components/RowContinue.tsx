import { ReadButton } from './ReadButton';
import { useApp } from '../context';
import { useChapterState } from '../lib/chapters';
import { fmt } from '../lib/format';
import { nextWhole } from '../lib/links';
import { useOpenLink } from '../lib/openLink';
import { continueChapter } from '../lib/preload';
import { leftChapter } from '../lib/spots';
import { linkIndex, shownSource } from '../lib/store';
import type { Link, Series } from '../lib/types';

/**
 * A list row's Continue: the chapter the series screen would continue with, in the reader or on the site. Until that is
 * known (the chapter list is still loading, the source has no chapter links, or every chapter is read) it opens the series.
 * `lead` draws it as the shelf's main action.
 */
export function RowContinue({ x, lead }: { x: Series; lead?: boolean }) {
  const { navigate } = useApp();
  const cur = shownSource(x);
  const chs = useChapterState(cur === 'md' ? x.md : null);
  const last = x.last || 0;
  const left = leftChapter(x.id) ?? -1;
  const c = chs?.status === 'ready' ? continueChapter(chs.list.chapters, last, left) : undefined;
  const i = linkIndex(cur);
  const l = x.links[i];
  const cls = lead ? 'btn go' : 'btn ghost sm go';
  if (c)
    return (
      <ReadButton x={x} c={c} className={cls}>
        {last || c.num === left ? 'Continue' : 'Start'}
        <small>Ch. {fmt(c.num)}</small>
      </ReadButton>
    );
  if (l?.tpl) return <LinkRowContinue x={x} l={l} i={i} cls={cls} />;
  return (
    <button className={cls} onClick={() => navigate({ name: 'series', id: x.id })}>
      {last ? 'Continue' : 'Start'}
    </button>
  );
}

// Its own component, as only a row with a link source has a link to open.
function LinkRowContinue({ x, l, i, cls }: { x: Series; l: Link; i: number; cls: string }) {
  const open = useOpenLink(x, l, i, x.last || 0);
  return (
    <button className={cls} onClick={() => open('cont')}>
      Continue
      <small>Ch. {nextWhole(x.last || 0)}</small>
    </button>
  );
}
