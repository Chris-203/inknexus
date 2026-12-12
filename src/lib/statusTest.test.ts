import { NO_TEST, getStatusTest, setStatusTest } from './statusTest';

const memory = new Map<string, string>();
const vars = new Map<string, string>();
const classes = new Set<string>();
type Box = { id: string; style: Record<string, string>; classList: { toggle: (c: string, on: boolean) => void; has: (c: string) => boolean } };
let box: Box | null;

function fakeBox(): Box {
  const own = new Set<string>();
  return {
    id: '',
    style: {},
    classList: { toggle: (c, on) => void (on ? own.add(c) : own.delete(c)), has: (c) => own.has(c) },
  };
}

beforeEach(() => {
  memory.clear();
  vars.clear();
  classes.clear();
  box = null;
  vi.stubGlobal('localStorage', { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => void memory.set(k, v) });
  vi.stubGlobal('document', {
    documentElement: {
      style: { setProperty: (k: string, v: string) => void vars.set(k, v), removeProperty: (k: string) => void vars.delete(k) },
      classList: { toggle: (c: string, on: boolean) => void (on ? classes.add(c) : classes.delete(c)) },
    },
    getElementById: () => box,
    createElement: () => ({ ...fakeBox(), setAttribute: () => {}, remove: () => (box = null) }),
    body: { append: (el: Box) => (box = el) },
  });
  setStatusTest(NO_TEST);
});
afterEach(() => vi.unstubAllGlobals());

describe('status bar test', () => {
  it('is off until set, and leaves bad or removed saved values as the app has them', () => {
    expect(getStatusTest()).toEqual(NO_TEST);
    memory.set('inknexus-status-test', 'not json');
    expect(getStatusTest()).toEqual(NO_TEST);
    memory.set('inknexus-status-test', JSON.stringify({ box: '500', color: 'pink', header: 7, site: 16 }));
    expect(getStatusTest()).toEqual({ ...NO_TEST, site: 16 });
  });

  it('saves a change and keeps the other settings', () => {
    setStatusTest({ box: '24', color: 'red' });
    setStatusTest({ header: 32 });
    expect(getStatusTest()).toEqual({ ...NO_TEST, box: '24', color: 'red', header: 32 });
  });

  it('moves the headers and the site view, and puts them back on Normal', () => {
    setStatusTest({ header: 0, site: 8 });
    expect(vars.get('--blur-edge')).toBe('0px');
    expect(vars.get('--site-top')).toBe('calc(env(safe-area-inset-top, 0px) + 8px)');
    setStatusTest({ header: null, site: null });
    expect(vars.size).toBe(0);
  });

  it('draws a short box over the app or behind it, and a full screen box always behind', () => {
    setStatusTest({ box: '8', from: 'below', layer: 'over', color: 'black' });
    expect(box?.style).toMatchObject({ top: 'env(safe-area-inset-top, 0px)', height: '8px', bottom: '', background: '#000' });
    expect(box?.classList.has('behind')).toBe(false);
    expect(classes.has('sbbehind')).toBe(false);

    setStatusTest({ box: 'full', from: 'top', color: 'theme' });
    expect(box?.style).toMatchObject({ top: '0px', height: '', bottom: '0px', background: 'var(--bg)' });
    expect(box?.classList.has('behind')).toBe(true);
    expect(classes.has('sbbehind')).toBe(true);

    setStatusTest({ box: 'off' });
    expect(box).toBeNull();
    expect(classes.has('sbbehind')).toBe(false);
  });
});
