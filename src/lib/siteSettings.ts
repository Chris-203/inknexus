import { useSyncExternalStore } from 'react';
import { createChanges } from './changes';
import { isObj, readJson, writeJson } from './storage';

// Per-site settings for link-only sources, kept on this device only (never in the library or backups).
const BROWSER_KEY = 'inknexus-open-in-browser';
const UNDER_BAR_KEY = 'inknexus-frame-under-status-bar';
const ZOOM_KEY = 'inknexus-frame-zoom';
const CONTROLS_KEY = 'inknexus-frame-controls';
export const ZOOM_STEPS = [1, 1.25, 1.5, 1.75, 2];
const changes = createChanges();

/** The sites listed under `key`, for settings that are on for some sites. */
function sitesIn(key: string): string[] {
  const v = readJson(key);
  return Array.isArray(v) ? v.filter((h): h is string => typeof h === 'string') : [];
}

function setSiteIn(key: string, site: string, on: boolean) {
  writeJson(key, [...sitesIn(key).filter((h) => h !== site), ...(on ? [site] : [])]);
  changes.emit();
}

/** Sites to open in the browser instead of in the app: ones that block being shown in the app, or that iPhone Safari zooms the whole app over. */
export function opensInBrowser(site: string): boolean {
  return sitesIn(BROWSER_KEY).includes(site);
}

export function useOpensInBrowser(site: string): boolean {
  return useSyncExternalStore(changes.subscribe, () => opensInBrowser(site));
}

export function setOpensInBrowser(site: string, on: boolean) {
  setSiteIn(BROWSER_KEY, site, on);
}

/** Sites the site view runs up under the status bar in the Home Screen app, ones that leave room for it themselves; others start below it. */
export function runsUnderStatusBar(site: string): boolean {
  return sitesIn(UNDER_BAR_KEY).includes(site);
}

export function useRunsUnderStatusBar(site: string): boolean {
  return useSyncExternalStore(changes.subscribe, () => runsUnderStatusBar(site));
}

export function setRunsUnderStatusBar(site: string, on: boolean) {
  setSiteIn(UNDER_BAR_KEY, site, on);
}

/** The site view's zoom for a site: 100% unless set. */
export function getFrameZoom(site: string): number {
  const all = readJson(ZOOM_KEY);
  const z = isObj(all) ? all[site] : undefined;
  return typeof z === 'number' && ZOOM_STEPS.includes(z) ? z : 1;
}

export function setFrameZoom(site: string, z: number) {
  const all = readJson(ZOOM_KEY);
  writeJson(ZOOM_KEY, { ...(isObj(all) ? all : {}), [site]: z });
}

/** Where the site view's controls sit: on the left or right edge, and `y` of the way down the room they have (0 at the top). */
export type ControlsSpot = { left: boolean; y: number };

/** Where the site view's controls were moved to on a site: top right unless moved. */
export function getControlsSpot(site: string): ControlsSpot {
  const all = readJson(CONTROLS_KEY);
  const c = isObj(all) ? all[site] : undefined;
  return isObj(c) && typeof c.left === 'boolean' && typeof c.y === 'number' && c.y >= 0 && c.y <= 1 ? { left: c.left, y: c.y } : { left: false, y: 0 };
}

export function setControlsSpot(site: string, c: ControlsSpot) {
  const all = readJson(CONTROLS_KEY);
  writeJson(CONTROLS_KEY, { ...(isObj(all) ? all : {}), [site]: c });
}

/** The zoom step `d` steps away from `z` (-1 smaller, 1 bigger), staying within 100%–200%. */
export function stepZoom(z: number, d: number): number {
  return stepIn(ZOOM_STEPS, z, d);
}

/** The value `d` places away from `v` in `steps`, stopping at either end. */
export function stepIn(steps: number[], v: number, d: number): number {
  const i = steps.indexOf(v) + d;
  return steps[Math.min(steps.length - 1, Math.max(0, i))]!;
}
