import { BookmarkSteps } from './BookmarkSteps';
import { Sheet, useSheet } from './Sheet';
import { chapterBookmark } from '../lib/chapterBookmark';

/** How to set up the bookmark that sets a series' chapter from the page open in Safari. */
export function ChapterBookmarkSheet({ onClose }: { onClose: () => void }) {
  const sheet = useSheet(onClose);
  return (
    <Sheet label="Update from Safari" sheet={sheet}>
      <h2>Update from Safari</h2>
      <p className="hint">Reading on a site in Safari? A bookmark saves the chapter you are on, with no link to copy.</p>
      <ol className="steps">
        <BookmarkSteps name="Save chapter" address={chapterBookmark(location.origin)} />
        <li>On a chapter of a series in My Series, tap the bookmark. InkNexus opens on that series, at that chapter.</li>
      </ol>
      <p className="hint">
        Using InkNexus from your Home Screen? Safari keeps a library of its own. Turn on sync in Settings here, then open InkNexus in Safari and enter the same
        sync code there. After that, a chapter saved in Safari shows here too.
      </p>
    </Sheet>
  );
}
