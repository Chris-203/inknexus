import { pagesUnderStatusBar, setPagesUnderStatusBar } from './readerTop';

const memory = new Map<string, string>();
beforeEach(() => {
  memory.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => void memory.set(k, v) });
});
afterEach(() => vi.unstubAllGlobals());

describe('reader pages under the status bar', () => {
  it('is on until turned off, and a bad saved value leaves it on', () => {
    expect(pagesUnderStatusBar()).toBe(true);
    memory.set('inknexus-reader-under-status-bar', 'not json');
    expect(pagesUnderStatusBar()).toBe(true);
  });
  it('turns off and back on', () => {
    setPagesUnderStatusBar(false);
    expect(pagesUnderStatusBar()).toBe(false);
    setPagesUnderStatusBar(true);
    expect(pagesUnderStatusBar()).toBe(true);
  });
});
