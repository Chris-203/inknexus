import { chapterLink, host, isWebUrl, linkFrom, linkName, movedLink, movedName, parseChUrl, relink, stepChapter } from './links';
// What the original single-file app's parseChUrl returned for these links, recorded before it was removed.
import legacy from './fixtures/parseChUrl-legacy.json';

describe('parseChUrl', () => {
  it('reads the chapter number and learns the URL pattern', () => {
    expect(parseChUrl('https://toonily.com/webtoon/my-series/chapter-102/')).toEqual({
      num: 102,
      tpl: 'https://toonily.com/webtoon/my-series/chapter-{n}/',
      series: 'https://toonily.com/webtoon/my-series',
      idPrefixed: false,
    });
  });
  it('reads decimal chapters', () => {
    expect(parseChUrl('https://toonily.com/webtoon/my-series/chapter-102-5/')?.num).toBe(102.5);
  });
  it('gives no pattern when the site puts an id before the chapter', () => {
    const r = parseChUrl('https://comix.to/title/abcd-some-series/12345-chapter-7');
    expect(r?.num).toBe(7);
    expect(r?.idPrefixed).toBe(true);
    expect(r?.tpl).toBe('');
  });
  it('returns null without a chapter number or a valid URL', () => {
    expect(parseChUrl('https://example.com/no-number-here/')).toBeNull();
    expect(parseChUrl('not a url')).toBeNull();
    expect(parseChUrl('javascript:alert(1)//chapter-2')).toBeNull();
  });
  it('reads Webtoon episode links by episode_no, in long and short form', () => {
    const want = {
      num: 567,
      tpl: 'https://www.webtoons.com/viewer?titleNo=95&episodeNo={n}',
      series: 'https://www.webtoons.com/episodeList?titleNo=95',
      idPrefixed: false,
    };
    expect(parseChUrl('https://www.webtoons.com/en/fantasy/tower-of-god/season-3-ep-150/viewer?title_no=95&episode_no=567')).toEqual(want);
    expect(parseChUrl('https://www.webtoons.com/viewer?titleNo=95&episodeNo=567')).toEqual(want);
    expect(parseChUrl('https://m.webtoons.com/viewer?titleNo=95&episodeNo=3')?.tpl).toBe('https://m.webtoons.com/viewer?titleNo=95&episodeNo={n}');
  });
  it('returns null for a Webtoon link without an episode', () => {
    expect(parseChUrl('https://www.webtoons.com/en/fantasy/tower-of-god/list?title_no=95')).toBeNull();
    expect(parseChUrl('https://www.webtoons.com/viewer?titleNo=95&episodeNo=abc')).toBeNull();
  });
  it('matches the original implementation on every sample link', () => {
    expect(legacy.length).toBe(12);
    for (const [u, want] of legacy as [string, unknown][]) expect(parseChUrl(u), u).toEqual(want);
  });
});

describe('link sources', () => {
  it('isWebUrl allows http and https only', () => {
    expect(isWebUrl('https://a.example/x')).toBe(true);
    expect(isWebUrl('http://a.example')).toBe(true);
    expect(isWebUrl('javascript:alert(1)')).toBe(false);
    expect(isWebUrl('data:text/html,hi')).toBe(false);
    expect(isWebUrl('')).toBe(false);
  });
  it('linkFrom builds a link source from a chapter link', () => {
    expect(linkFrom(' https://toonily.com/webtoon/s/chapter-7/ ', ' Toonily ')?.link).toEqual({
      label: 'Toonily',
      url: 'https://toonily.com/webtoon/s/chapter-7/',
      tpl: 'https://toonily.com/webtoon/s/chapter-{n}/',
      resume: 'https://toonily.com/webtoon/s/chapter-7/',
      rn: 7,
    });
  });
  it('linkFrom gives a Webtoon episode link a pattern, so Continue follows − and +', () => {
    const l = linkFrom('https://www.webtoons.com/viewer?titleNo=6135&episodeNo=12', 'Webtoon')!.link;
    expect(l).toMatchObject({ tpl: 'https://www.webtoons.com/viewer?titleNo=6135&episodeNo={n}', rn: 12 });
    expect(chapterLink(l.tpl!, 13)).toBe('https://www.webtoons.com/viewer?titleNo=6135&episodeNo=13');
  });
  it('linkFrom keeps the series page for sites with an id before the chapter', () => {
    expect(linkFrom('https://comix.to/title/abcd-s/12345-chapter-7', '')?.link).toMatchObject({ url: 'https://comix.to/title/abcd-s', tpl: '', rn: 7 });
  });
  it('linkFrom takes a series link without a chapter, and refuses non-web links', () => {
    expect(linkFrom('https://tapas.io/series/x', '')).toEqual({ r: null, link: { label: '', url: 'https://tapas.io/series/x', tpl: '', resume: '', rn: 0 } });
    expect(linkFrom('javascript:alert(1)', '')).toBeNull();
  });
  it('stepChapter moves to the next or previous whole chapter', () => {
    expect(stepChapter(12, 1)).toBe(13);
    expect(stepChapter(12.5, 1)).toBe(13);
    expect(stepChapter(12, -1)).toBe(11);
    expect(stepChapter(12.5, -1)).toBe(12);
    expect(stepChapter(0, -1)).toBe(0);
  });
});

describe('sites that moved', () => {
  it('movedLink puts Comix links on comix.li, patterns included', () => {
    expect(movedLink('https://comix.to/title/abcd-s/12345-chapter-7')).toBe('https://comix.li/title/abcd-s/12345-chapter-7');
    expect(movedLink('https://www.Comix.to/title/abcd-s')).toBe('https://comix.li/title/abcd-s');
    expect(movedLink('https://comix.to')).toBe('https://comix.li');
    expect(movedLink('https://comix.to/s/chapter-{n}')).toBe('https://comix.li/s/chapter-{n}');
  });
  it('movedLink leaves other sites, look-alike hosts and empty links alone', () => {
    for (const u of [
      'https://comix.li/title/x',
      'https://comix.st/title/x',
      'https://comix.ws/title/x',
      'https://notcomix.to/x',
      'https://comix.to.example/x',
      'https://a.example/?u=https://comix.to/',
      '',
    ])
      expect(movedLink(u)).toBe(u);
  });
  it('movedName renames a source named after the old domain only', () => {
    expect(movedName('comix.to')).toBe('comix.li');
    expect(movedName(' Comix.TO ')).toBe('comix.li');
    for (const n of ['Comix', '', 'my comix.to'] as const) expect(movedName(n)).toBe(n);
  });
  it('relink moves a source to the address of a pasted chapter link', () => {
    const l = { label: 'Comix', url: 'https://comix.to/title/2x32-s', tpl: '', resume: 'https://comix.to/title/2x32-s/1-chapter-172', rn: 172 };
    expect(relink(l, 'https://comix.li/title/2x32-disastrous-necromancer/6066604-chapter-173')?.link).toEqual({
      label: 'Comix',
      url: 'https://comix.li/title/2x32-disastrous-necromancer',
      tpl: '',
      resume: 'https://comix.li/title/2x32-disastrous-necromancer/6066604-chapter-173',
      rn: 173,
    });
  });
  it('relink keeps the series page on the same site, and takes the new one on another', () => {
    const l = { label: '', url: 'https://toonily.com/webtoon/s/', tpl: 'https://toonily.com/webtoon/s/chapter-{n}/', resume: '', rn: 3 };
    expect(relink(l, 'https://toonily.com/webtoon/s/chapter-9/')?.link).toMatchObject({ url: 'https://toonily.com/webtoon/s/', rn: 9 });
    expect(relink(l, 'https://toonily.net/webtoon/s/chapter-9/')?.link).toMatchObject({
      url: 'https://toonily.net/webtoon/s',
      tpl: 'https://toonily.net/webtoon/s/chapter-{n}/',
    });
  });
  it('relink gives null without a chapter number', () => {
    expect(relink({ label: '', url: 'https://comix.li/title/x' }, 'https://comix.li/title/x')).toBeNull();
    expect(relink({ label: '', url: 'https://comix.li/title/x' }, 'not a link')).toBeNull();
  });
});

describe('helpers', () => {
  it('host drops www and survives bad input', () => {
    expect(host('https://www.tapas.io/x')).toBe('tapas.io');
    expect(host('nope')).toBe('Link');
  });
  it('linkName prefers the label, then the site', () => {
    expect(linkName({ label: 'Tapas', url: 'https://tapas.io/x' })).toBe('Tapas');
    expect(linkName({ label: '', url: 'https://www.tapas.io/x' })).toBe('tapas.io');
  });
  it('chapterLink fills the chapter number into a pattern', () => expect(chapterLink('https://s.example/ch-{n}', 13)).toBe('https://s.example/ch-13'));
});
