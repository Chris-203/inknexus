import { DAMAGED_KEY, loadState, newSeries, parseBackup, readObj, saveState, STORAGE_KEY, toState, writeJson } from './storage';

const MDID = '32d76d19-8a05-4db0-9fc2-e0b0648fe9d0';

const fakeStore = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};

describe('storage', () => {
  it('uses the old longstrip key so existing libraries keep loading', () => expect(STORAGE_KEY).toBe('longstrip'));
  it('loads a saved library unchanged', () => {
    const lib = [
      {
        id: 'a',
        title: 'T',
        cover: '',
        md: MDID,
        al: null,
        links: [{ label: 'Site', url: 'https://site.example/s', tpl: 'https://site.example/s/ch-{n}', resume: '', rn: 0 }],
        last: 3,
        t: 1,
      },
    ];
    const st = fakeStore({ longstrip: JSON.stringify({ lib, sort: 'asc' }) });
    expect(loadState(st)).toEqual({ lib, sort: 'asc' });
  });
  it('starts empty when nothing is saved or the data is unreadable', () => {
    expect(loadState(fakeStore())).toEqual({ lib: [] });
    expect(loadState(fakeStore({ longstrip: '{oops' }))).toEqual({ lib: [] });
  });
  it('sets a library it cannot read aside, so a later save does not overwrite it', () => {
    for (const text of ['{oops', '{"lib":7}', '[1]']) {
      const st = fakeStore({ longstrip: text });
      expect(loadState(st)).toEqual({ lib: [] });
      saveState({ lib: [] }, st);
      expect(st.m.get(DAMAGED_KEY)).toBe(text);
      expect(loadState(st)).toEqual({ lib: [] });
      expect(st.m.get(DAMAGED_KEY)).toBe(text);
    }
  });
  it('sets nothing aside when nothing was saved or the library is readable', () => {
    for (const text of ['', 'null', '{"lib":[]}']) {
      const st = fakeStore({ longstrip: text });
      loadState(st);
      expect(st.m.has(DAMAGED_KEY)).toBe(false);
    }
  });
  it('leaves an unreadable library where it is when it cannot be moved', () => {
    const st = fakeStore({ longstrip: '{oops' });
    const setItem = (k: string, v: string) => {
      if (k === DAMAGED_KEY) throw new DOMException('full', 'QuotaExceededError');
      st.setItem(k, v);
    };
    expect(loadState({ ...st, setItem })).toEqual({ lib: [] });
    expect(st.m.get('longstrip')).toBe('{oops');
  });
  it('still opens when storage refuses to be read or written', () => {
    const refuse = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    expect(loadState({ getItem: refuse, setItem: refuse })).toEqual({ lib: [] });
    expect(loadState({ getItem: () => '{oops', setItem: refuse })).toEqual({ lib: [] });
  });
  it('drops a worker address left by an old #proxy= link and saves', () => {
    const st = fakeStore({ longstrip: JSON.stringify({ lib: [], proxy: 'https://x.workers.dev' }) });
    expect(loadState(st)).toEqual({ lib: [] });
    expect(JSON.parse(st.m.get('longstrip')!)).toEqual({ lib: [] });
  });
  it('saves under the same key', () => {
    const st = fakeStore();
    saveState({ lib: [] }, st);
    expect(st.m.get('longstrip')).toBe('{"lib":[]}');
  });
  it('parseBackup accepts a backup and rejects anything else', () => {
    expect(parseBackup('{"lib":[],"proxy":"x"}')).toEqual({ lib: [] });
    expect(() => parseBackup('{"items":[]}')).toThrow();
    expect(() => parseBackup('not json')).toThrow();
  });
  it('cleans up a backup instead of letting bad fields break the app', () => {
    const s = parseBackup(
      JSON.stringify({
        lib: [
          {
            id: 'a',
            title: 'T',
            last: '12',
            md: 'not-an-id',
            cover: 'javascript:x',
            links: [{ url: 'javascript:alert(1)' }, { label: 'ok', url: 'https://ok.example' }],
          },
          { title: 'No links field' },
          'junk',
        ],
        sort: 'sideways',
      }),
    );
    expect(s.sort).toBeUndefined();
    expect(s.lib).toHaveLength(2);
    expect(s.lib[0]).toMatchObject({ id: 'a', title: 'T', last: 0, md: null, cover: '', links: [{ label: 'ok', url: 'https://ok.example' }] });
    expect(s.lib[1]).toMatchObject({ title: 'No links field', links: [], last: 0 });
    expect(s.lib[1]!.id).toBeTruthy();
  });
  it('moves saved Comix links from comix.to to comix.li', () => {
    const l = { label: 'comix.to', url: 'https://comix.to/title/x', tpl: '', resume: 'https://comix.to/title/x/1-chapter-4', rn: 4 };
    expect(toState({ lib: [{ id: 'a', title: 'A', links: [l] }] })!.lib[0]!.links).toEqual([
      { label: 'comix.li', url: 'https://comix.li/title/x', tpl: '', resume: 'https://comix.li/title/x/1-chapter-4', rn: 4 },
    ]);
  });
  it('keeps a Webtoon genre and author as short text, and drops anything else', () => {
    const lib = [
      { id: 'a', title: 'A', genre: ' Drama ', author: 'Some Author' },
      { id: 'b', title: 'B', genre: 7, author: '   ' },
      { id: 'c', title: 'C', genre: 'x'.repeat(300) },
    ];
    expect(toState({ lib })!.lib.map((x) => [x.genre, x.author])).toEqual([
      ['Drama', 'Some Author'],
      [undefined, undefined],
      ['x'.repeat(100), undefined],
    ]);
  });

  it('keeps a known shelf from saved data and drops anything else', () => {
    const shelves = ['plan', 'done', 'drop', 'reading', 'archived', 3];
    const s = parseBackup(JSON.stringify({ lib: shelves.map((shelf, i) => ({ id: String(i), title: 'T', shelf })) }));
    expect(s.lib.map((x) => x.shelf)).toEqual(['plan', 'done', 'drop', undefined, undefined, undefined]);
  });
  it('keeps a saved AniList ranking, and drops one without an AniList id or ranks list', () => {
    const info = { al: 7, at: 5, score: 84, lists: 120, ranks: ['#1 Most popular all time', 3] };
    const s = parseBackup(
      JSON.stringify({
        lib: [
          { title: 'A', info },
          { title: 'B', info: { ...info, al: 'x' } },
          { title: 'C', info: { al: 7 } },
          { title: 'D', info: { ...info, score: null } },
        ],
      }),
    );
    expect(s.lib.map((x) => x.info)).toEqual([
      { al: 7, at: 5, score: 84, lists: 120, ranks: ['#1 Most popular all time'] },
      undefined,
      undefined,
      { al: 7, at: 5, score: null, lists: 120, ranks: ['#1 Most popular all time'] },
    ]);
  });
  it('newSeries fills defaults', () => {
    const s = newSeries({ title: 'T' });
    expect(s).toMatchObject({ title: 'T', cover: '', md: null, al: null, links: [], last: 0 });
    expect(s.id).toBeTruthy();
  });
  it('writeJson says whether the value was saved', () => {
    const st = fakeStore();
    expect(writeJson('k', [1], st)).toBe(true);
    expect(st.m.get('k')).toBe('[1]');
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError');
      },
    };
    expect(writeJson('k', [1], full)).toBe(false);
    expect(saveState({ lib: [] }, full)).toBe(false);
  });
});

describe('writeJson with storage blocked', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('says the value was not saved', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(writeJson('k', [1])).toBe(false);
  });
});

describe('readObj', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('gives the saved object, or an empty one for anything else', () => {
    vi.stubGlobal('localStorage', fakeStore({ a: '{"x":1}', list: '[1]', text: '"x"', bad: '{oops' }));
    expect(readObj('a')).toEqual({ x: 1 });
    for (const k of ['list', 'text', 'bad', 'none']) expect(readObj(k)).toEqual({});
  });
});
