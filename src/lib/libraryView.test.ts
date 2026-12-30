import { leadOf, libraryShelf, libraryView, setLibraryShelf, setLibraryView, shelfName, shelfOf } from './libraryView';

const memory = new Map<string, string>();
beforeEach(() => {
  memory.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => void memory.set(k, v) });
});
afterEach(() => vi.unstubAllGlobals());

describe('library view', () => {
  it('is cards until the list is chosen, and a bad saved value keeps cards', () => {
    expect(libraryView()).toBe('cards');
    memory.set('inknexus-library-view', 'not json');
    expect(libraryView()).toBe('cards');
    memory.set('inknexus-library-view', '"grid"');
    expect(libraryView()).toBe('cards');
  });
  it('switches to the list and back', () => {
    setLibraryView('list');
    expect(libraryView()).toBe('list');
    setLibraryView('cards');
    expect(libraryView()).toBe('cards');
  });
});

describe('library shelf', () => {
  it('is Reading until another shelf is chosen, and a bad saved value keeps Reading', () => {
    expect(libraryShelf()).toBe('reading');
    memory.set('inknexus-library-shelf', '"archived"');
    expect(libraryShelf()).toBe('reading');
  });
  it('switches shelves', () => {
    setLibraryShelf('done');
    expect(libraryShelf()).toBe('done');
    setLibraryShelf('reading');
    expect(libraryShelf()).toBe('reading');
  });
  it('can open Downloaded', () => {
    setLibraryShelf('downloads');
    expect(libraryShelf()).toBe('downloads');
    setLibraryShelf('reading');
  });
  it('puts a series with no shelf on Reading', () => {
    const x = { id: 'a', title: 'T', cover: '', md: null, al: null, links: [], last: 0, t: 0 };
    expect(shelfOf(x)).toBe('reading');
    expect(shelfOf({ ...x, shelf: 'plan' })).toBe('plan');
  });
});

describe('shelf name', () => {
  it('is the name its tab shows', () => {
    expect(shelfName('reading')).toBe('Reading');
    expect(shelfName('plan')).toBe('Plan to read');
    expect(shelfName('drop')).toBe('Dropped');
  });
});

describe('lead series', () => {
  const x = { id: 'a', title: 'T', cover: '', md: null, al: null, links: [], last: 0, t: 0 };
  it('is the first one started, not one just added', () => {
    const read = { ...x, id: 'b', last: 7 };
    expect(leadOf([x, read, { ...x, id: 'c', last: 3 }])).toBe(read);
  });
  it('counts a first chapter left part way as started', () => {
    memory.set('inknexus-reader-spots', '{"a":{"n":1,"i":2,"f":0}}');
    expect(leadOf([x, { ...x, id: 'b', last: 7 }])).toBe(x);
  });
  it('is none when nothing is started', () => {
    expect(leadOf([x])).toBeUndefined();
    expect(leadOf([])).toBeUndefined();
  });
});
