/** A main tab's heading: the app's icon in place of the screen's name, which the tab bar already shows. Screen readers still hear the name. */
export function ScreenTitle({ name }: { name: string }) {
  return (
    <h1 className="logo">
      <img src="/favicon.svg" alt={name} width="32" height="32" />
    </h1>
  );
}
