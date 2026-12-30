import { DamagedCopy } from './DamagedCopy';
import { useApp } from '../context';

/** My Series with no series at all: the ways to start one. `onWebtoon` opens the Webtoon import. */
export function LibraryWelcome({ onWebtoon }: { onWebtoon: () => void }) {
  const { navigate, importBackup } = useApp();
  return (
    <>
      <DamagedCopy />
      <div className="welcome">
        <h2>Start your shelf</h2>
        <p className="sub">Find a series in Browse and add it to keep track of where you are.</p>
        <button className="btn" onClick={() => navigate({ name: 'search' })}>
          Browse series
        </button>
        <h3>Bring your list over</h3>
        <div className="group rows">
          <button onClick={importBackup}>Import backup</button>
          <button onClick={onWebtoon}>Import from Webtoon</button>
        </div>
        <p className="hint">Each browser keeps its own list. Import the backup file you saved in another one, or every series in your Webtoon Recent list.</p>
      </div>
    </>
  );
}
