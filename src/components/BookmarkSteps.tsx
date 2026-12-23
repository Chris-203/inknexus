import { useApp } from '../context';

/** The first steps of setting up a bookmarklet, for a list of steps: copy its `address`, '' until it is ready, and save it as a bookmark called `name`. */
export function BookmarkSteps({ name, address }: { name: string; address: string }) {
  const { toast } = useApp();
  const copy = () =>
    navigator.clipboard.writeText(address).then(
      () => toast('Bookmarklet copied'),
      () => toast('Could not copy. Allow clipboard access for InkNexus, then tap Copy again', 'error'),
    );
  return (
    <>
      <li>
        Copy the bookmarklet.
        <button className="btn ghost sm" disabled={!address} onClick={() => void copy()}>
          Copy bookmarklet
        </button>
      </li>
      <li>In Safari, bookmark any page. Edit the bookmark: name it {name} and paste over its address.</li>
    </>
  );
}
