import { useState, type FormEvent } from 'react';
import { useApp } from '../context';
import { why } from '../lib/api';
import { confirmStep } from '../lib/ask';
import { joinSync, saveCode, startSync, stopSync, syncNow, syncStatus, useSync } from '../lib/deviceSync';

/**
 * Sync in the Settings drawer. While it is off: turn it on, or enter the code another device shows. While it is on: how
 * the last sync went, the code to enter on the other devices, a reminder to save it, and a new code or turning it off.
 */
export function SyncSettings() {
  const { toast } = useApp();
  const sync = useSync();
  const [entering, setEntering] = useState(false);
  const [text, setText] = useState('');
  const [checking, setChecking] = useState(false);
  // Why the code was not taken. It stays under the field, where a toast would be gone before the code is fixed.
  const [problem, setProblem] = useState('');

  const join = (e: FormEvent) => {
    e.preventDefault();
    setChecking(true);
    setProblem('');
    joinSync(text)
      .then(() => {
        setEntering(false);
        setText('');
        toast('Sync is on');
      })
      .catch((e) => setProblem(why(e)))
      .finally(() => setChecking(false));
  };

  const copy = () =>
    navigator.clipboard.writeText(sync.code).then(
      () => toast('Copied the sync code'),
      () => toast('Could not copy. Allow clipboard access for InkNexus, or type the code on the other device', 'error'),
    );

  if (!sync.code)
    return (
      <>
        <h3 className="ghead">Sync</h3>
        <div className="group">
          <p className="credit">Keep My Series the same on your phone and computer. Turn sync on here, then enter its code on the other device.</p>
          <div className="rows">
            <button className="main" onClick={startSync}>
              Turn on sync
            </button>
            {!entering && <button onClick={() => setEntering(true)}>Use a sync code</button>}
          </div>
          {entering && (
            <form className="stack" onSubmit={join}>
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                required
                autoFocus
                aria-label="Sync code"
                placeholder="Sync code"
                autoCapitalize="characters"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
              />
              {problem && (
                <p className="hint" role="alert">
                  {problem}
                </p>
              )}
              <button className="btn ghost" disabled={checking}>
                {checking ? 'Checking…' : 'Sync with this code'}
              </button>
            </form>
          )}
        </div>
      </>
    );

  return (
    <>
      <h3 className="ghead">Sync</h3>
      <div className="group">
        <p className="credit" aria-live="polite">
          {syncStatus(sync)}
        </p>
        <p className="code">{sync.code}</p>
        <p className="credit">
          Enter this code on your other devices. A copy of your library is kept online under it, and anyone with the code can read and change it, so keep it to
          yourself.
        </p>
        <p className="credit" aria-live="polite">
          {sync.saved
            ? 'You saved this code. If you lose your devices, enter it on a new one to get your library back.'
            : 'You have not saved this code from this device yet. If you lose every synced device, your synced library cannot be opened without it.'}
        </p>
        <div className="rows">
          <button className="main" onClick={copy}>
            Copy code
          </button>
          <button onClick={saveCode}>Save code to a file</button>
          <button disabled={sync.busy} onClick={syncNow}>
            {sync.busy ? 'Syncing…' : 'Sync now'}
          </button>
          <button
            onClick={async () =>
              (await confirmStep('Change the sync code?', 'Your other devices stop syncing until you enter the new code on them.', 'Change code')) &&
              startSync()
            }
          >
            New code
          </button>
          <button
            className="danger"
            onClick={async () =>
              (await confirmStep('Turn off sync on this device?', 'Your library stays here, and your other devices keep syncing.', 'Turn off sync')) &&
              stopSync()
            }
          >
            Turn off sync
          </button>
        </div>
      </div>
    </>
  );
}
