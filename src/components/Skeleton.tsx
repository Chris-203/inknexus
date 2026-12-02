import { Fragment, type ReactNode } from 'react';

type Kind = 'rows' | 'cards' | 'chapters' | 'pages';

/** Each kind's count, the class of the box that holds it, and its item, shaped like what it stands in for. */
const KINDS: Record<Kind, [number, string, ReactNode]> = {
  rows: [
    6,
    '',
    <div className="res">
      <i />
      <div>
        <i />
        <i />
        <i />
      </div>
    </div>,
  ],
  cards: [
    4,
    ' shelf',
    <div className="card">
      <i />
      <i />
    </div>,
  ],
  chapters: [
    10,
    '',
    <div className="chrow">
      <div className="ch">
        <span className="chtxt">
          <i />
          <i />
        </span>
        <i />
      </div>
    </div>,
  ],
  pages: [2, '', <i />],
};

/** Gray placeholders with a soft shimmer, shaped like what is loading, in place of "Loading…". Screen readers hear `label`. */
export function Skeleton({ kind, label }: { kind: Kind; label: string }) {
  const [n, box, item] = KINDS[kind];
  return (
    <div className={`sk${box}`} role="status" aria-label={label}>
      {Array.from({ length: n }, (_, i) => (
        <Fragment key={i}>{item}</Fragment>
      ))}
    </div>
  );
}
