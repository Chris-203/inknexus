import { saveFile } from './saveFile';

const file = new File(['x'], 'x.txt', { type: 'text/plain' });
const click = vi.fn();

/** A browser with or without a touch screen, whose share sheet does what `share` does. */
function browser(touch: boolean, share: () => Promise<void>) {
  const nav = { canShare: () => true, share: vi.fn(share) };
  vi.stubGlobal('matchMedia', () => ({ matches: touch }));
  vi.stubGlobal('navigator', nav);
  vi.stubGlobal('document', { createElement: () => ({ click, remove() {} }), body: { append() {} } });
  return nav;
}

beforeEach(() => {
  click.mockClear();
  vi.useFakeTimers();
});
afterEach(() => {
  vi.runAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('saveFile', () => {
  it('shares the file on a phone', async () => {
    const nav = browser(true, async () => {});
    expect(await saveFile(file)).toBe(true);
    expect(nav.share).toHaveBeenCalledWith({ files: [file] });
    expect(click).not.toHaveBeenCalled();
  });
  it('says nothing was saved when the share sheet is closed', async () => {
    browser(true, () => Promise.reject(new DOMException('closed', 'AbortError')));
    expect(await saveFile(file)).toBe(false);
    expect(click).not.toHaveBeenCalled();
  });
  it('downloads when sharing fails', async () => {
    browser(true, () => Promise.reject(new DOMException('refused', 'NotAllowedError')));
    expect(await saveFile(file)).toBe(true);
    expect(click).toHaveBeenCalledOnce();
  });
  it('downloads on a computer, without a share menu', async () => {
    const nav = browser(false, async () => {});
    expect(await saveFile(file)).toBe(true);
    expect(nav.share).not.toHaveBeenCalled();
    expect(click).toHaveBeenCalledOnce();
  });
});
