import { useSyncExternalStore } from 'react';
import { createChanges } from './changes';
import { isObj, readJson, writeJson } from './storage';

// Settings for trying out, on a real iPhone, what stops iOS 26's blur under the status bar of a Home Screen app: a solid
// box at the top, and how far below the status bar the headers and the site view start. Kept on this device only.
const KEY = 'inknexus-status-test';

/** How tall the box is: off, a height in px, half the screen or the whole screen. */
export const BOX_SIZES = ['off', '2', '8', '24', '60', 'half', 'full'] as const;
export const BOX_COLORS = { theme: 'var(--bg)', black: '#000', white: '#fff', red: '#e00' } as const;
/** Headers' and the floating controls' start below the status bar, in px; null is the app's own (24 in the Home Screen app, else 0). */
export const HEADER_STARTS = [null, 0, 8, 16, 24, 32, 40, 48] as const;
/** The site view's start below the status bar, in px; null runs the site under the status bar, as the app does. */
export const SITE_STARTS = [null, 0, 8, 16, 24, 32] as const;

export type StatusTest = {
  box: (typeof BOX_SIZES)[number];
  /** Whether the box starts at the very top, under the status bar, or just below it. */
  from: 'top' | 'below';
  color: keyof typeof BOX_COLORS;
  /** Over the app (only for the short boxes), or behind it as the page's background. */
  layer: 'over' | 'behind';
  header: (typeof HEADER_STARTS)[number];
  site: (typeof SITE_STARTS)[number];
};

export const NO_TEST: StatusTest = { box: 'off', from: 'top', color: 'theme', layer: 'behind', header: null, site: null };
const changes = createChanges();

function pick<T>(options: readonly T[], value: unknown, fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

/** The saved settings, each one that is missing or no longer offered left as the app has it. */
export function getStatusTest(): StatusTest {
  const v = readJson(KEY);
  if (!isObj(v)) return NO_TEST;
  return {
    box: pick(BOX_SIZES, v.box, NO_TEST.box),
    from: pick(['top', 'below'] as const, v.from, NO_TEST.from),
    color: pick(Object.keys(BOX_COLORS) as (keyof typeof BOX_COLORS)[], v.color, NO_TEST.color),
    layer: pick(['over', 'behind'] as const, v.layer, NO_TEST.layer),
    header: pick(HEADER_STARTS, v.header, NO_TEST.header),
    site: pick(SITE_STARTS, v.site, NO_TEST.site),
  };
}

// useSyncExternalStore needs the same object back until something changes.
let current = getStatusTest();

export function useStatusTest(): StatusTest {
  return useSyncExternalStore(changes.subscribe, () => current);
}

/** Change some of the settings, save them and show them at once. */
export function setStatusTest(change: Partial<StatusTest>) {
  current = { ...current, ...change };
  writeJson(KEY, current);
  applyStatusTest();
  changes.emit();
}

/** Whether a box this size sits over the app. Half and whole screen boxes always sit behind it, so the app stays in sight. */
function boxIsOver(t: StatusTest): boolean {
  return t.layer === 'over' && t.box !== 'half' && t.box !== 'full';
}

/** Show the settings on the page: the box, and the starts as the CSS variables styles.css places things by. */
export function applyStatusTest() {
  const t = current;
  const root = document.documentElement;
  if (t.header === null) root.style.removeProperty('--blur-edge');
  else root.style.setProperty('--blur-edge', `${t.header}px`);
  if (t.site === null) root.style.removeProperty('--site-top');
  else root.style.setProperty('--site-top', `calc(env(safe-area-inset-top, 0px) + ${t.site}px)`);

  let box = document.getElementById('sbtest');
  const behind = t.box !== 'off' && !boxIsOver(t);
  root.classList.toggle('sbbehind', behind);
  if (t.box === 'off') return box?.remove();
  if (!box) {
    box = document.createElement('div');
    box.id = 'sbtest';
    box.setAttribute('aria-hidden', 'true');
    document.body.append(box);
  }
  box.style.top = t.from === 'top' ? '0px' : 'env(safe-area-inset-top, 0px)';
  box.style.height = t.box === 'full' ? '' : t.box === 'half' ? '50dvh' : `${t.box}px`;
  box.style.bottom = t.box === 'full' ? '0px' : '';
  box.style.background = BOX_COLORS[t.color];
  box.classList.toggle('behind', behind);
}
