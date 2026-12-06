import { describe, expect, it } from 'vitest';
import { onScreen } from './launch';

const box = (left: number, top: number, w: number, h: number) => ({ left, top, right: left + w, bottom: top + h });

describe('onScreen', () => {
  it('counts a box inside or partly inside the window', () => {
    expect(onScreen(box(10, 10, 100, 150), 390, 844)).toBe(true);
    expect(onScreen(box(300, 800, 100, 150), 390, 844)).toBe(true);
    expect(onScreen(box(-50, -50, 100, 150), 390, 844)).toBe(true);
  });

  it('leaves out a box below, beside or above the window', () => {
    expect(onScreen(box(10, 844, 100, 150), 390, 844)).toBe(false);
    expect(onScreen(box(390, 10, 100, 150), 390, 844)).toBe(false);
    expect(onScreen(box(-100, 10, 100, 150), 390, 844)).toBe(false);
    expect(onScreen(box(10, -150, 100, 150), 390, 844)).toBe(false);
  });

  it('leaves out a box with no size, as a hidden image has', () => {
    expect(onScreen(box(0, 0, 0, 0), 390, 844)).toBe(false);
  });
});
