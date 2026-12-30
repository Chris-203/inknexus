import { Fragment } from 'react';

/** Short facts side by side, leaving out the ones there are none of. */
export function Facts({ list }: { list: (string | number | null | undefined | false)[] }) {
  return (
    <p className="sub facts">
      {list.filter(Boolean).map((f) => (
        <Fragment key={f as string}>
          <span>{f}</span>{' '}
        </Fragment>
      ))}
    </p>
  );
}
