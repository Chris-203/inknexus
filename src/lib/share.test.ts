import { sharePage, shareUrl } from './share';
import type { Series } from './types';

const x: Series = { id: 'a', title: 'A', cover: '', md: 'm1', al: null, links: [{ label: 'Site', url: 'https://example.com/a' }], last: 0, t: 0 };

describe('shareUrl', () => {
  it("is MangaDex's title page when MangaDex is the shown source", () => {
    expect(shareUrl(x)).toBe('https://mangadex.org/title/m1');
  });
  it("is the link source's page when that is the shown source", () => {
    expect(shareUrl({ ...x, src: 'l0' })).toBe('https://example.com/a');
    expect(shareUrl({ ...x, mdh: true })).toBe('https://example.com/a');
  });
  it('is none when every source is hidden or there are none', () => {
    expect(shareUrl({ ...x, mdh: true, links: [] })).toBeUndefined();
    expect(shareUrl({ ...x, md: null, links: [] })).toBeUndefined();
  });
});

describe('sharePage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('opens the share sheet with the title and page', async () => {
    const share = vi.fn(async () => {});
    vi.stubGlobal('navigator', { share });
    const toast = vi.fn();
    await sharePage('A', 'https://example.com/a/5', toast);
    expect(share).toHaveBeenCalledWith({ title: 'A', url: 'https://example.com/a/5' });
    expect(toast).not.toHaveBeenCalled();
  });
  it('says nothing when the share sheet is closed, and says what failed otherwise', async () => {
    const toast = vi.fn();
    vi.stubGlobal('navigator', { share: async () => Promise.reject(new DOMException('', 'AbortError')) });
    await sharePage('A', 'https://example.com/a', toast);
    expect(toast).not.toHaveBeenCalled();
    vi.stubGlobal('navigator', { share: async () => Promise.reject(new DOMException('Not allowed', 'NotAllowedError')) });
    await sharePage('A', 'https://example.com/a', toast);
    expect(toast).toHaveBeenCalledWith(expect.stringContaining('Could not share'), 'error');
  });
  it('copies the title and page where there is no share sheet', async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const toast = vi.fn();
    await sharePage('A', 'https://example.com/a', toast);
    expect(writeText).toHaveBeenCalledWith('A https://example.com/a');
    expect(toast).toHaveBeenCalledWith('Copied the link');
  });
  it('says how to fix a refused copy', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: async () => Promise.reject(new Error('denied')) } });
    const toast = vi.fn();
    await sharePage('A', 'https://example.com/a', toast);
    expect(toast).toHaveBeenCalledWith(expect.stringContaining('Allow clipboard access'), 'error');
  });
});
