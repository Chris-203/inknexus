import * as asking from './ask';
import { pasteChapterLink } from './pasteLink';
import { getState, replaceState } from './store';
import type { Series } from './types';

const url = 'https://toonily.com/webtoon/s/';
const x: Series = { id: 'a', title: 'A', cover: '', md: null, al: null, links: [{ label: 'Toonily', url }], last: 3, t: 0 };

/** The clipboard holding one item, as `data` by type. */
function clipboard(data: Record<string, string>) {
  const item = { types: Object.keys(data), getType: async (type: string) => new Blob([data[type]!]) };
  vi.stubGlobal('navigator', { clipboard: { read: async () => [item] } });
}

/** The clipboard holding `text`. */
function copied(text: string) {
  clipboard({ 'text/plain': text });
}

/** Paste with a stand-in for the sheet, which answers `/s/chapter-8/`. */
async function pasteBySheet() {
  const ask = vi.spyOn(asking, 'askText').mockResolvedValue(`${url}chapter-8/`);
  const to = await pasteChapterLink('a', 0, vi.fn());
  expect(ask).toHaveBeenCalledOnce();
  return to;
}

beforeEach(() => replaceState({ lib: [x] }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('pasteChapterLink', () => {
  it('sets the chapter and pattern from the copied link, and gives the chapter to open', async () => {
    copied(` ${url}chapter-12/ `);
    const toast = vi.fn();
    expect(await pasteChapterLink('a', 0, toast)).toEqual({ url: `${url}chapter-12/`, num: 12 });
    expect(getState().lib[0]).toMatchObject({ last: 12, links: [{ url, tpl: `${url}chapter-{n}/`, resume: `${url}chapter-12/`, rn: 12 }] });
    expect(toast).toHaveBeenCalledWith('Now on chapter 12', 'update');
  });
  it("reads a link from iPhone's Copy Link, which has no text", async () => {
    clipboard({ 'text/uri-list': `${url}chapter-12/` });
    expect(await pasteChapterLink('a', 0, vi.fn())).toEqual({ url: `${url}chapter-12/`, num: 12 });
  });
  it('takes the link over the text copied with it, such as its title', async () => {
    clipboard({ 'text/plain': 'Next chapter', 'text/uri-list': `${url}chapter-12/` });
    expect(await pasteChapterLink('a', 0, vi.fn())).toMatchObject({ num: 12 });
  });
  it('asks for the link in a sheet when the clipboard is empty or cannot be read', async () => {
    clipboard({ 'image/png': '' });
    expect(await pasteBySheet()).toMatchObject({ num: 8 });
    vi.restoreAllMocks();
    vi.stubGlobal('navigator', { clipboard: { read: () => Promise.reject(new Error('NotAllowedError')) } });
    expect(await pasteBySheet()).toMatchObject({ num: 8 });
    vi.restoreAllMocks();
    // Without a secure connection there is no clipboard at all.
    vi.stubGlobal('navigator', {});
    expect(await pasteBySheet()).toMatchObject({ num: 8 });
  });
  it('gives null, says so and changes nothing when the link has no chapter number', async () => {
    copied(url);
    const toast = vi.fn();
    expect(await pasteChapterLink('a', 0, toast)).toBeNull();
    expect(getState().lib[0]).toBe(x);
    expect(toast).toHaveBeenCalledWith(expect.stringContaining('No chapter number found'), 'error');
  });
  it('gives null for a series that is gone', async () => {
    copied(`${url}chapter-12/`);
    expect(await pasteChapterLink('b', 0, vi.fn())).toBeNull();
  });
});
