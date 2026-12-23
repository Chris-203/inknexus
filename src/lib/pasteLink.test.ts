import { pasteChapterLink } from './pasteLink';
import { getState, replaceState } from './store';
import type { Series } from './types';

const url = 'https://toonily.com/webtoon/s/';
const x: Series = { id: 'a', title: 'A', cover: '', md: null, al: null, links: [{ label: 'Toonily', url }], last: 3, t: 0 };

/** The clipboard holding `text`. */
function copied(text: string) {
  vi.stubGlobal('navigator', { clipboard: { readText: async () => text } });
}

beforeEach(() => replaceState({ lib: [x] }));
afterEach(() => vi.unstubAllGlobals());

describe('pasteChapterLink', () => {
  it('sets the chapter and pattern from the copied link, and gives the chapter to open', async () => {
    copied(` ${url}chapter-12/ `);
    const toast = vi.fn();
    expect(await pasteChapterLink('a', 0, toast)).toEqual({ url: `${url}chapter-12/`, num: 12 });
    expect(getState().lib[0]).toMatchObject({ last: 12, links: [{ url, tpl: `${url}chapter-{n}/`, resume: `${url}chapter-12/`, rn: 12 }] });
    expect(toast).toHaveBeenCalledWith('Now on chapter 12', 'update');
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
