import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react';
import { getControlsSpot, setControlsSpot, type ControlsSpot } from './siteSettings';
import { pastSlop } from './swipe';

/** Space kept between the lowest control and the bottom of the screen, clear of iPhone's home bar, in px. */
const BOTTOM = 32;

/**
 * Where controls that started at `from` land when let go `dy` px lower with the finger at `x` on a screen `width` px
 * wide: on the nearer edge, and no higher than the top or lower than the `room` px they can move down.
 */
export function dropSpot(from: ControlsSpot, dy: number, room: number, x: number, width: number): ControlsSpot {
  return { left: x < width / 2, y: room > 0 ? Math.min(1, Math.max(0, from.y + dy / room)) : 0 };
}

/**
 * Lets the site view's controls be dragged out of the way of the site's own buttons, from any of their panels, and
 * remembers where they were left on each site. `lowest` is the lowest panel, which sets how far down they can go.
 * `moved` runs when a drag starts. Spread `panel` on each panel, and put `style` on the view, with the `left` class while `left` is true.
 */
export function useMoveControls(site: string, lowest: RefObject<HTMLElement | null>, moved: () => void) {
  const [spot, setSpot] = useState(() => getControlsSpot(site));
  // How far down the controls can move from the top, in px
  const [room, setRoom] = useState(0);
  // How far the finger has moved the controls while they are dragged
  const [by, setBy] = useState<{ x: number; y: number } | null>(null);
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  // The panels move with `translate`, which leaves their offsets where they would be at the top. Their bar is fixed at
  // the top of the screen, so the lowest panel's offset is its place on the screen.
  useLayoutEffect(() => {
    const measure = () => {
      const el = lowest.current;
      if (el) setRoom(Math.max(0, innerHeight - BOTTOM - el.offsetTop - el.offsetHeight));
    };
    measure();
    addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  }, [lowest]);

  const end = (e: PointerEvent<HTMLElement>) => {
    const s = start.current;
    start.current = null;
    setBy(null);
    if (!s?.moved) return;
    const c = dropSpot(spot, e.clientY - s.y, room, e.clientX, innerWidth);
    setSpot(c);
    setControlsSpot(site, c);
  };
  const panel = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      start.current = { x: e.clientX, y: e.clientY, moved: false };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const s = start.current;
      if (!s) return;
      const x = e.clientX - s.x;
      const y = e.clientY - s.y;
      if (!s.moved) {
        if (!pastSlop(x, y)) return;
        // The panel keeps the pointer, so letting go over a button does not also tap it.
        s.moved = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        moved();
      }
      setBy({ x, y });
    },
    onPointerUp: end,
    onPointerCancel: end,
  };

  const y = Math.min(room, Math.max(0, spot.y * room + (by?.y ?? 0)));
  const style = { '--fx': `${by?.x ?? 0}px`, '--fy': `${y}px` } as CSSProperties;
  return { panel, style, left: spot.left };
}
