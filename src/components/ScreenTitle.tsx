/**
 * Browse's heading: the app's mark from `public/favicon.svg`, without its tile, in place of the screen's name, which
 * the tab bar already shows. Its lines take the theme's muted color so it sits on every theme. Screen readers still
 * hear the name.
 */
export function ScreenTitle({ name }: { name: string }) {
  return (
    <h1 className="logo">
      <svg viewBox="7 9 50 42" role="img" aria-label={name}>
        <path d="M14 44 32 16l18 28" />
        <path d="M14 44h36" opacity=".5" />
        <circle cx="14" cy="44" r="7" fill="#6c8cff" />
        <circle cx="32" cy="16" r="7" fill="#f0c36a" />
        <circle cx="50" cy="44" r="7" fill="#5fe0b8" />
      </svg>
    </h1>
  );
}
