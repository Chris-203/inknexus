import { DamagedCopy } from './DamagedCopy';
import { useApp } from '../context';

/** My Series with no series at all: the ways to start one. `onWebtoon` opens the Webtoon import. */
export function LibraryWelcome({ onWebtoon }: { onWebtoon: () => void }) {
  const { navigate, importBackup } = useApp();
  return (
    <>
      <DamagedCopy />
      <div className="welcome">
        {/* an open book */}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 6.5C10.3 5 7.8 4.5 4 4.5v13c3.8 0 6.3.5 8 2 1.7-1.5 4.2-2 8-2v-13c-3.8 0-6.3.5-8 2z" />
          <path d="M12 6.5v13" />
        </svg>
        <h2>Start your shelf</h2>
        <p>Find a series in Browse and add it to keep track of where you are.</p>
        <button className="btn" onClick={() => navigate({ name: 'search' })}>
          Browse series
        </button>
        <h3>Bring your list over</h3>
        <div className="pair">
          <button className="btn ghost" onClick={importBackup}>
            Import backup
          </button>
          <button className="btn ghost" onClick={onWebtoon}>
            From Webtoon
          </button>
        </div>
        <p className="restore">
          Each browser keeps its own list. Import the backup file you saved in another one, or every series in your Webtoon Recent list.
        </p>
      </div>
    </>
  );
}
