import { useSyncExternalStore } from 'react';
import { createChanges } from './changes';
import { readJson, writeJson } from './storage';

// Whether the reader's pages start at the very top, under the status bar, kept on this device only (not in backups).
const KEY = 'inknexus-reader-under-status-bar';
const changes = createChanges();

/** On unless turned off. */
export function pagesUnderStatusBar(): boolean {
  return readJson(KEY) !== false;
}

export function usePagesUnderStatusBar(): boolean {
  return useSyncExternalStore(changes.subscribe, pagesUnderStatusBar);
}

export function setPagesUnderStatusBar(on: boolean) {
  writeJson(KEY, on);
  changes.emit();
}
