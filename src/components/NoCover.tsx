import { initials } from '../lib/format';

/** The cover box of a series with no cover, such as a Webtoon-only series that AniList and MangaDex do not have: its initials in place of art. */
export function NoCover({ title, className }: { title: string; className: 'cover' | 'thumb' }) {
  return (
    <span className={`${className} nocover`} aria-hidden="true">
      {initials(title)}
    </span>
  );
}
