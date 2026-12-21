import {
  getControlsSpot,
  getFrameZoom,
  opensInBrowser,
  runsUnderStatusBar,
  setControlsSpot,
  setFrameZoom,
  setOpensInBrowser,
  setRunsUnderStatusBar,
  stepZoom,
} from './siteSettings';

const memory = new Map<string, string>();
beforeEach(() => {
  memory.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => void memory.set(k, v) });
});
afterEach(() => vi.unstubAllGlobals());

describe('site settings', () => {
  it('stepZoom steps up and down through 100%–200% and stops at either end', () => {
    expect(stepZoom(1, 1)).toBe(1.25);
    expect(stepZoom(1.75, 1)).toBe(2);
    expect(stepZoom(1.5, -1)).toBe(1.25);
    expect(stepZoom(2, 1)).toBe(2);
    expect(stepZoom(1, -1)).toBe(1);
  });
  it('remembers zoom per site and ignores bad saved values', () => {
    setFrameZoom('a.example', 1.5);
    expect(getFrameZoom('a.example')).toBe(1.5);
    expect(getFrameZoom('b.example')).toBe(1);
    memory.set('inknexus-frame-zoom', JSON.stringify({ 'a.example': 9 }));
    expect(getFrameZoom('a.example')).toBe(1);
  });
  it('turns open-in-browser on and off per site', () => {
    setOpensInBrowser('a.example', true);
    expect(opensInBrowser('a.example')).toBe(true);
    expect(opensInBrowser('b.example')).toBe(false);
    setOpensInBrowser('a.example', false);
    expect(opensInBrowser('a.example')).toBe(false);
  });
  it('runs a site under the status bar only once turned on, apart from open-in-browser', () => {
    expect(runsUnderStatusBar('a.example')).toBe(false);
    setRunsUnderStatusBar('a.example', true);
    setOpensInBrowser('b.example', true);
    expect(runsUnderStatusBar('a.example')).toBe(true);
    expect(runsUnderStatusBar('b.example')).toBe(false);
    expect(opensInBrowser('a.example')).toBe(false);
    setRunsUnderStatusBar('a.example', false);
    expect(runsUnderStatusBar('a.example')).toBe(false);
    memory.set('inknexus-frame-under-status-bar', JSON.stringify({ 'a.example': true }));
    expect(runsUnderStatusBar('a.example')).toBe(false);
  });
  it('remembers where the controls were moved per site and ignores bad saved values', () => {
    expect(getControlsSpot('a.example')).toEqual({ left: false, y: 0 });
    setControlsSpot('a.example', { left: true, y: 0.5 });
    expect(getControlsSpot('a.example')).toEqual({ left: true, y: 0.5 });
    expect(getControlsSpot('b.example')).toEqual({ left: false, y: 0 });
    memory.set('inknexus-frame-controls', JSON.stringify({ 'a.example': { left: true, y: 3 }, 'b.example': { left: 'yes', y: 0 } }));
    expect(getControlsSpot('a.example')).toEqual({ left: false, y: 0 });
    expect(getControlsSpot('b.example')).toEqual({ left: false, y: 0 });
  });
});
