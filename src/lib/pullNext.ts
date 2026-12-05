import { useEffect, useRef, useState } from 'react';

/** How far the pages rise, in px, when pulling up at the end of a chapter to open the next one. */
export const PULL = 80;

/** How far the pages have risen for a finger that went down at `from` and is now at `y`: half as far as it moved up, up to PULL. */
export function pullBy(from: number, y: number): number {
  return Math.min(PULL, Math.max(0, (from - y) / 2));
}

/**
 * Pulling up at the end of the pages calls `go`, as in webtoon apps: the pages rise by up to PULL px, and a full pull
 * opens the next chapter, or keeps reading after a preview. Only a finger pulls, so auto scroll stops at the end.
 * Nothing pulls while `go` is undefined. Gives how far the pages have risen.
 */
export function usePullNext(go: (() => void) | undefined): number {
  const [pulled, setPulled] = useState(0);
  // The latest `go`, so the listeners stay put while it changes from render to render.
  const goRef = useRef(go);
  goRef.current = go;
  const pulls = !!go;
  useEffect(() => {
    if (!pulls) return;
    let from: number | null = null;
    // Once a pull has gone through, the same finger pulls no more, even where the reader stays open.
    let pulledOnce = false;
    const atEnd = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const move = (e: TouchEvent) => {
      if (pulledOnce) return;
      if (e.touches.length !== 1 || (from === null && !atEnd())) {
        // Only a pull that started needs undoing; most moves are plain scrolling and change nothing.
        if (from !== null) setPulled(0);
        from = null;
        return;
      }
      const y = e.touches[0]!.clientY;
      from ??= y;
      const d = pullBy(from, y);
      setPulled(d);
      if (d < PULL) return;
      from = null;
      pulledOnce = true;
      goRef.current?.();
    };
    // The page's own bounce is off only while a finger is down, so a pull moves nothing but the pages, while a flick
    // that glides into the end after the finger lifts still bounces as everywhere else on iPhone.
    const hold = (on: boolean) => document.documentElement.classList.toggle('touching', on);
    const touch = () => hold(true);
    const release = () => {
      from = null;
      pulledOnce = false;
      hold(false);
      setPulled(0);
    };
    addEventListener('touchstart', touch, { passive: true });
    addEventListener('touchmove', move, { passive: true });
    addEventListener('touchend', release, { passive: true });
    addEventListener('touchcancel', release, { passive: true });
    return () => {
      hold(false);
      // Keeping reading after a preview stops the pull with the finger still down, so the pages settle back here.
      setPulled(0);
      removeEventListener('touchstart', touch);
      removeEventListener('touchmove', move);
      removeEventListener('touchend', release);
      removeEventListener('touchcancel', release);
    };
  }, [pulls]);
  return pulled;
}
