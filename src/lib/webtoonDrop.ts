import { useEffect } from 'react';
import type { Toast } from '../context';
import { why } from './api';
import { useSync } from './deviceSync';
import { importWebtoonList, parseWebtoonList } from './webtoon';

/**
 * The Webtoon drop box (api/webtoon.js). With sync on, the bookmarklet leaves its list there instead of opening
 * InkNexus in a Safari tab, and the app takes the list when it opens or comes back, on whichever synced device is first.
 */
const API = '/api/webtoon';

/** The drop code for a sync code, as api/webtoon.js makes it: the bookmarklet carries this, never the sync code. */
export async function dropCode(code: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`inknexus-webtoon-drop:${code}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
}

/** The list waiting in the drop box for sync code `code`, taken out of it, or null when there is none. Throws, saying why, when the drop box cannot be asked. */
export async function takeDrop(code: string): Promise<unknown> {
  let r: Response;
  try {
    r = await fetch(API, { headers: { Authorization: `Bearer ${code}` }, referrerPolicy: 'same-origin', cache: 'no-store' });
  } catch {
    // Offline: sync says so in Settings, and the list waits for the next visit.
    return null;
  }
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()) || 'try again later'}`);
  const a: unknown = await r.json().catch(() => null);
  return a && typeof a === 'object' && 'list' in a ? a.list : null;
}

/** While sync is on, import a Webtoon list from the drop box when the app opens and each time it comes back. */
export function useWebtoonDrop(toast: Toast) {
  const { code } = useSync();
  useEffect(() => {
    if (!code) return;
    let taking = false;
    const check = () => {
      if (taking || document.visibilityState !== 'visible') return;
      taking = true;
      takeDrop(code)
        .then((list) => list && importWebtoonList(parseWebtoonList(list), toast))
        .catch((e) => toast(`Could not check for a list sent from webtoons.com (${why(e)})`, 'error'))
        .finally(() => (taking = false));
    };
    check();
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [code, toast]);
}
