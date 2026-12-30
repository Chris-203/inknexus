import { NoCover } from './NoCover';
import { ShelfCover } from './ShelfCover';
import { fmt } from '../lib/format';
import type { Series } from '../lib/types';
import { freshOf } from '../lib/updates';

/** A My Series card's cover, new chapters, title and last chapter read, on the shelf and lifted over it by its menu. */
export function CardFace({ x }: { x: Series }) {
  const last = x.last || 0;
  const fresh = freshOf(x);
  return (
    <>
      {x.cover ? <ShelfCover url={x.cover} /> : <NoCover title={x.title} className="cover" />}
      {fresh?.n ? (
        <span className="badge">
          {fresh.n}
          {fresh.more ? '+' : ''} new
        </span>
      ) : null}
      <span className="ct">{x.title}</span>
      <span className="cs">{last > 0 ? `Ch. ${fmt(last)}` : 'Not started'}</span>
    </>
  );
}
