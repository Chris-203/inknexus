import { useApp } from '../context';

/** My Series with no series at all: the ways to start one. `onWebtoon` opens the Webtoon import. */
export function LibraryWelcome({ onWebtoon }: { onWebtoon: () => void }) {
  const { navigate, importBackup } = useApp();
  return (
    <div className="welcome">
      <div className="empties" aria-hidden="true">
        <span className="cover" />
        <span className="cover" />
        <span className="cover" />
      </div>
      <h2>Start your shelf</h2>
      <p>Find a series in Browse and add it to keep track of where you are.</p>
      <div className="pad acts">
        <button className="btn" onClick={() => navigate({ name: 'search' })}>
          Browse series
        </button>
      </div>
      <h3>Bring your list over</h3>
      <div className="group rows">
        <button onClick={importBackup}>Import backup</button>
        <button onClick={onWebtoon}>Import from Webtoon</button>
      </div>
      <p>Each browser keeps its own list. Import the backup file you saved in another one, or every series in your Webtoon Recent list.</p>
    </div>
  );
}
