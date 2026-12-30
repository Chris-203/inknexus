import type { DOMAttributes } from 'react';
import { CardFace } from './CardFace';
import { NoCover } from './NoCover';
import { RowContinue } from './RowContinue';
import { ShelfCover } from './ShelfCover';
import { daysAgo, fmt } from '../lib/format';
import { leadOf, shelfName, shelfOf, useLibraryView } from '../lib/libraryView';
import type { Series } from '../lib/types';
import { freshOf } from '../lib/updates';

/**
 * My Series' series as cards or a list. `press` gives what pressing each one does, and `picked` the ids picked while
 * selecting. With `shelves`, as for search results, each one also says which shelf it is on. With `lead`, the series
 * read last comes first as a card set across the shelf with its Continue.
 */
export function SeriesViews({
  shown,
  shelves,
  lead,
  picked,
  press,
}: {
  shown: Series[];
  shelves?: boolean;
  lead?: boolean;
  picked: string[] | null;
  press: (x: Series) => DOMAttributes<HTMLElement>;
}) {
  const view = useLibraryView();
  const top = lead ? leadOf(shown) : undefined;
  return (
    // Both views stay mounted, the other one laid out but hidden under this one, so a switch shows covers already
    // loaded instead of new images that each flash a gray box first.
    <div className="views">
      <div className={view === 'list' ? 'lrows' : 'lrows off'} inert={view !== 'list'}>
        {shown.map((x) => {
          const last = x.last || 0;
          const fresh = freshOf(x);
          const on = picked?.includes(x.id);
          return (
            <div key={x.id} className={`lrow${on ? ' on' : ''}`}>
              <button className="lmain" aria-pressed={picked ? on : undefined} {...press(x)}>
                {x.cover ? <ShelfCover url={x.cover} /> : <NoCover title={x.title} className="thumb" />}
                <span className="linfo">
                  <b>{x.title}</b>
                  <span className="facts">
                    {last > 0 ? `Ch. ${fmt(last)}` : 'Not started'}
                    {fresh?.n ? (
                      <em>
                        {fresh.n}
                        {fresh.more ? '+' : ''} new
                      </em>
                    ) : null}
                  </span>
                  {shelves || last > 0 ? (
                    <span className="facts">
                      {shelves && <span>{shelfName(shelfOf(x))}</span>}
                      {last > 0 && <span>Last read {daysAgo(x.t)}</span>}
                    </span>
                  ) : null}
                </span>
                {picked && (
                  <span className="tick" aria-hidden="true">
                    {on && '✓'}
                  </span>
                )}
              </button>
              {!picked && <RowContinue x={x} />}
            </div>
          );
        })}
      </div>
      <div className={view === 'cards' ? 'grid' : 'grid off'} inert={view !== 'cards'}>
        {(top ? [top, ...shown.filter((x) => x !== top)] : shown).map((x) => {
          const on = picked?.includes(x.id);
          const big = x === top;
          const card = (
            <button key={x.id} className={`card${on ? ' on' : ''}`} aria-pressed={picked ? on : undefined} {...press(x)}>
              <CardFace x={x} />
              {shelves && <span className="cs">{shelfName(shelfOf(x))}</span>}
              {big && x.last > 0 && <span className="cs">Last read {daysAgo(x.t)}</span>}
              {picked && (
                <span className="tick" aria-hidden="true">
                  {on && '✓'}
                </span>
              )}
            </button>
          );
          if (!big) return card;
          return (
            <div key={x.id} className="lead">
              {card}
              {!picked && <RowContinue x={x} lead />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
