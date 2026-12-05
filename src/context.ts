import { createContext, useContext } from 'react';
import type { SearchResult } from './lib/types';
import type { Filter, Sort } from './lib/searchResults';

export type View =
  | { name: 'library' }
  | { name: 'search' }
  | { name: 'details'; o: SearchResult }
  /** `info` unfolds the series' More info, for the hold menu's More info. */
  | { name: 'series'; id: string; info?: boolean }
  | { name: 'reader'; id: string; n: number }
  /** The first half of chapter `n` of a Browse result that is not in My Series yet. */
  | { name: 'preview'; o: SearchResult; n: number }
  | { name: 'frame'; id: string; i: number; ch: number; url: string };

export interface SearchState {
  /** The title searched for, or '' while browsing. */
  q: string;
  res: SearchResult[] | null;
  /** The MangaDex genre browsed (null for all genres) and its order. */
  tag: string | null;
  sort: Sort;
  /** Browse filters, kept while searching by title. */
  filter: Filter;
}

/** What `toast()` shows: a routine reading update, an error, or (left out) a confirmation or notice. */
export type ToastKind = 'update' | 'error';
/** A button on a toast, such as Undo. */
export interface ToastAction {
  label: string;
  run: () => void;
}
export type Toast = (message: string, kind?: ToastKind, action?: ToastAction) => void;

export interface AppApi {
  /** Go to a view. `replace` swaps the current history entry, for moving chapter to chapter. */
  navigate: (v: View, replace?: boolean) => void;
  /** The in-app back button: step back through history when there is an app view behind, otherwise go to `fallback`. */
  goBack: (fallback: View) => void;
  /** Show a message for a moment. `'update'` marks a routine reading update, which Settings can turn off; `'error'` marks a failure, shown apart from other messages. `action` adds a button, such as Undo. */
  toast: Toast;
  /** Open the file picker to import a backup. */
  importBackup: () => void;
  /** Search or browse results, kept while you open a series and come back. */
  search: SearchState;
  setSearch: (s: SearchState) => void;
}

export const AppContext = createContext<AppApi | null>(null);

export function useApp(): AppApi {
  const a = useContext(AppContext);
  if (!a) throw new Error('useApp outside AppContext');
  return a;
}
