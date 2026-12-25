import { bookmarkedLink, chapterBookmark, seriesAt, takeBookmark } from './chapterBookmark';
import type { ToastAction } from '../context';
import { getState, replaceState } from './store';
import type { Link, Series } from './types';

const series = (id: string, ...links: Link[]): Series => ({ id, title: id, cover: '', md: null, al: null, links, last: 3, t: 0 });
const nested = series('nested', { label: '', url: 'https://asurascans.com/comics/solo-hero/' });
const flat = series('flat', { label: '', url: 'https://thunder.example/' }, { label: '', url: 'https://thunder.example/manga/solo-hero-returns/' });
const flatShort = series('flatShort', { label: '', url: 'https://thunder.example/manga/solo-hero/' });
const comix = series('comix', { label: '', url: 'https://comix.li/title/2x32-necromancer' });
const webtoon = series('webtoon', { label: '', url: 'https://www.webtoons.com/en/fantasy/a/list?title_no=95' });
const lib = [nested, flat, flatShort, comix, webtoon];

describe('chapterBookmark', () => {
  it('opens the app with the address of the page it runs on', () => {
    const b = chapterBookmark('https://app.example');
    expect(b.startsWith('javascript:')).toBe(true);
    expect(b).not.toMatch(/[\n#%]/);
    const page = 'https://site.example/a/chapter-5?x=1&y=é#top';
    const location = { href: page };
    new Function('location', b.slice('javascript:'.length))(location);
    expect(location.href.startsWith('https://app.example/#chapter=')).toBe(true);
    expect(bookmarkedLink(new URL(location.href).hash)).toBe(page);
  });
  it('is not read from other addresses, and a broken one holds no link', () => {
    expect(bookmarkedLink('')).toBeNull();
    expect(bookmarkedLink('#webtoon=%5B%5D')).toBeNull();
    expect(bookmarkedLink('#chapter=%E0%A4%A')).toBe('');
  });
});

describe('seriesAt', () => {
  it.each([
    ['https://asurascans.com/comics/solo-hero/chapter/12', { id: 'nested', i: 0 }],
    ['https://www.asurascans.com/comics/solo-hero/chapter-12/', { id: 'nested', i: 0 }],
    ['https://thunder.example/solo-hero-returns-chapter-12/', { id: 'flat', i: 1 }],
    ['https://thunder.example/solo-hero-chapter-12/', { id: 'flatShort', i: 0 }],
    ['https://comix.li/title/2x32-necromancer/6066604-chapter-173', { id: 'comix', i: 0 }],
    ['https://m.webtoons.com/en/fantasy/a/ep-5/viewer?title_no=95&episode_no=5', { id: 'webtoon', i: 0 }],
  ])('finds the series of %s', (u, at) => {
    expect(seriesAt(lib, u)).toEqual(at);
  });
  it.each([
    'https://asurascans.com/comics/solo-hero-2/chapter/12',
    'https://other.example/comics/solo-hero/chapter/12',
    'https://thunder.example/chapter-12/',
    'https://www.webtoons.com/en/fantasy/b/ep-5/viewer?title_no=96&episode_no=5',
    'not a link',
  ])('finds none for %s', (u) => {
    expect(seriesAt(lib, u)).toBeNull();
  });
  it('goes by the saved chapter link too, and not by a part other series share', () => {
    const saved = series('a', { label: '', url: 'https://x.example/s/one', resume: 'https://x.example/read/one/en/chapter-4' });
    expect(seriesAt([saved], 'https://x.example/read/one/en/chapter-5')).toEqual({ id: 'a', i: 0 });
    expect(seriesAt([saved], 'https://x.example/read/two/en/chapter-5')).toBeNull();
  });
});

describe('takeBookmark', () => {
  beforeEach(() => replaceState({ lib }));

  it('sets the chapter and link of the series, and Undo puts both back', async () => {
    const toast = vi.fn();
    const u = 'https://comix.li/title/2x32-necromancer/6066604-chapter-173';
    expect(await takeBookmark(u, toast)).toBe('comix');
    const now = () => getState().lib.find((x) => x.id === 'comix');
    expect(now()).toMatchObject({ last: 173, links: [{ resume: u, rn: 173 }] });
    const undo: ToastAction = toast.mock.calls[0]![2];
    undo.run();
    expect(now()).toMatchObject({ last: 3, links: comix.links });
  });
  it('says what to do when the page is not a chapter or the series is not in the library', async () => {
    const toast = vi.fn();
    expect(await takeBookmark('https://comix.li/title/2x32-necromancer', toast)).toBeNull();
    expect(toast).toHaveBeenLastCalledWith(expect.stringContaining('No chapter number'), 'error');
    expect(await takeBookmark('https://comix.li/title/zzzz-other/6066604-chapter-1', toast)).toBeNull();
    expect(toast).toHaveBeenLastCalledWith(expect.stringContaining('No series here has that link'), 'error');
    expect(getState().lib).toBe(lib);
  });
});
