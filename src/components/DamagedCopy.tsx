import { confirmStep } from '../lib/ask';
import { deleteDamaged, saveDamaged, useHasDamaged } from '../lib/backup';

/** Says that the saved library could not be read, with the copy kept of it to save as a file or delete. Nothing when there is no such copy. */
export function DamagedCopy() {
  if (!useHasDamaged()) return null;
  return (
    <div className="group">
      <p className="credit">
        Your saved library could not be read, so My Series started empty. The damaged copy is kept on this device. To get your series back, import a backup, or
        use your sync code in Settings. Without either, save the copy, since your series may still be in it.
      </p>
      <div className="rows">
        <button onClick={saveDamaged}>Save damaged copy</button>
        <button
          className="danger"
          onClick={async () =>
            (await confirmStep('Delete the damaged copy?', 'Series that are only in this copy cannot be brought back.', 'Delete copy')) && deleteDamaged()
          }
        >
          Delete damaged copy
        </button>
      </div>
    </div>
  );
}
