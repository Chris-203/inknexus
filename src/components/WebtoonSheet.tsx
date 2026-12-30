import { useApp } from '../context';
import { BookmarkSteps } from './BookmarkSteps';
import { Sheet, useSheet } from './Sheet';
import { useSync } from '../lib/deviceSync';
import { pastedText } from '../lib/pasteLink';
import { useLoad } from '../lib/useLoad';
import { bookmarklet, importWebtoon } from '../lib/webtoon';
import { dropCode } from '../lib/webtoonDrop';

/**
 * How to bring a Webtoon reading list in with the bookmarklet. With sync on, the bookmarklet carries this library's drop
 * code and its list comes in on the next visit; without, it opens InkNexus with the list, and Paste brings in a list
 * copied for a Home Screen app.
 */
export function WebtoonSheet({ onClose }: { onClose: () => void }) {
  const { toast } = useApp();
  const sheet = useSheet(onClose);
  const { code } = useSync();
  // Made before Copy is tapped: iPhone Safari only lets a tap copy before anything is waited for.
  const drop = useLoad(code || null, () => dropCode(code));
  const address = !code ? bookmarklet(location.origin) : drop?.state === 'done' ? bookmarklet(location.origin, drop.value) : '';

  const paste = async () => importWebtoon(await pastedText('Paste the list copied from webtoons.com', 'Webtoon list'), toast);

  return (
    <Sheet label="Import from Webtoon" sheet={sheet}>
      <h2>Import from Webtoon</h2>
      <p className="hint">
        Webtoon has no way for other apps to read your list, so a bookmarklet copies it from webtoons.com. Every title comes in, with no cap.
      </p>
      <ol className="steps">
        <BookmarkSteps name="Send to InkNexus" address={address} />
        <li>
          Sign in on webtoons.com in Safari, open your Recent list (or Subscribed, if Recent is empty), and tap the bookmark. It scrolls until every title has
          loaded.
        </li>
        {code ? (
          <li>Tap Send to InkNexus on the bar that appears, then open InkNexus. Your list comes in, from your Home Screen too.</li>
        ) : (
          <li>Tap Send to InkNexus on the bar that appears. InkNexus opens with your list.</li>
        )}
      </ol>
      {code ? (
        <p className="hint">Sync is on, so the list goes straight to My Series. Changed your sync code? Copy the bookmarklet again.</p>
      ) : (
        <p className="hint">
          Using InkNexus from your Home Screen? The list is copied too: open InkNexus there and tap Paste list. Or turn on sync in Settings and copy the
          bookmarklet again, and the list comes straight in.
        </p>
      )}
      <div className="stack">
        <button className="btn" onClick={() => void paste()}>
          Paste list
        </button>
      </div>
    </Sheet>
  );
}
