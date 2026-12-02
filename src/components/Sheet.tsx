import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { swipeEnd } from '../lib/swipe';

/** Closing state for a Sheet: close() plays its slide-out, then calls onClose. Call close() wherever the sheet closes so every way out animates. */
export function useSheet(onClose: () => void) {
  const [closing, setClosing] = useState(false);
  return { closing, close: () => setClosing(true), onClose };
}

/** For a dialog: focus moves into `ref` when it opens and back to what opened it when it closes, and Escape calls `onClose` while focus is in it. */
export function useDialogFocus(ref: RefObject<HTMLElement | null>, onClose: () => void) {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    // Only the dialog with focus closes, so Escape on a sheet over the Settings drawer leaves the drawer open.
    const k = (e: KeyboardEvent) => e.key === 'Escape' && ref.current?.contains(document.activeElement) && close.current();
    addEventListener('keydown', k);
    return () => {
      removeEventListener('keydown', k);
      if (opener?.isConnected) opener.focus();
    };
  }, []);
}

/**
 * Lets a bottom sheet be pulled down to close, as on iPhone: a drag down from its grabber, or from anywhere while its
 * content is scrolled to the top, moves it with the finger; let go far or fast enough and it closes, otherwise it slides back.
 */
function useDragToClose(ref: RefObject<HTMLElement | null>, on: boolean, close: () => void) {
  const latest = useRef(close);
  latest.current = close;

  useEffect(() => {
    const el = ref.current;
    if (!on || !el) return;
    let g: { y: number; t: number; grab: boolean; dy: number; v: number; drag: boolean | null } | null = null;
    const move = (dy: number, ms: number) => {
      el.style.transition = ms ? `transform ${ms}ms ease` : 'none';
      el.style.transform = dy ? `translateY(${dy}px)` : '';
    };

    const start = (e: TouchEvent) => {
      const t = e.touches[0]!;
      g = e.touches.length === 1 ? { y: t.clientY, t: e.timeStamp, grab: !!(e.target as Element).closest('.grabbar'), dy: 0, v: 0, drag: null } : null;
    };
    const follow = (e: TouchEvent) => {
      if (!g) return;
      const dy = e.touches[0]!.clientY - g.y;
      // Decided on the first move, while it can still stop the content from scrolling or bouncing: a drag down from the top moves the sheet, anything else scrolls.
      g.drag ??= dy > 0 && (g.grab || el.scrollTop <= 0);
      if (!g.drag) return;
      if (e.cancelable) e.preventDefault();
      g.v = (dy - g.dy) / Math.max(1, e.timeStamp - g.t);
      g.t = e.timeStamp;
      g.dy = Math.max(0, dy);
      move(g.dy, 0);
    };
    const end = (e: TouchEvent) => {
      if (!g?.drag || e.touches.length) return;
      const { dy, v } = g;
      g = null;
      // The slide-down starts from where the finger left the sheet.
      if (e.type === 'touchend' && dy && swipeEnd(dy, v, el.offsetHeight) === 1) latest.current();
      else move(0, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200);
    };

    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', follow, { passive: false });
    el.addEventListener('touchend', end, { passive: true });
    el.addEventListener('touchcancel', end, { passive: true });
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', follow);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, [on]);
}

/**
 * Bottom sheet dialog, with `full` one that fills the screen, or with `drawer` a panel from the right edge: it slides in, focus moves into it, Escape or a tap outside closes it, and focus returns to what opened it.
 * A bottom sheet has a grabber at its top: pull it down to close it, or tap the grabber, which is its Close button for screen readers and keyboards.
 */
export function Sheet({
  label,
  sheet,
  drawer,
  full,
  children,
}: {
  label: string;
  sheet: ReturnType<typeof useSheet>;
  drawer?: boolean;
  full?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const bottom = !drawer && !full;
  useDialogFocus(ref, sheet.close);
  useDragToClose(ref, bottom, sheet.close);

  return (
    <div id="modal" className={`on${drawer ? ' side' : ''}${sheet.closing ? ' closing' : ''}`} onClick={(e) => e.target === e.currentTarget && sheet.close()}>
      <div
        ref={ref}
        className={`sheet${drawer ? ' drawer' : ''}${full ? ' full' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        // the sheet's own slide-out has ended, not an animation inside it
        onAnimationEnd={(e) => sheet.closing && e.target === e.currentTarget && sheet.onClose()}
      >
        {bottom && (
          <div className="grabbar">
            <button className="grab" aria-label="Close" onClick={sheet.close} />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
