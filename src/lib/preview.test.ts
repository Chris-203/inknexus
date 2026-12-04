import { previewLength, previewSeries } from './preview';
import { findSeries, fromResult, getState, replaceState } from './store';
import type { SearchResult } from './types';

const md: SearchResult = { src: 'md', ref: 'abc', title: 'Tower', desc: '', cover: 'c.jpg', al: 7, links: [{ label: 'Site', url: 'https://example.com' }] };

describe('previewLength', () => {
  it('shows the first half of the pages', () => {
    expect(previewLength(40)).toBe(20);
  });
  it('rounds an odd count up', () => {
    expect(previewLength(41)).toBe(21);
  });
  it('shows a one-page chapter whole', () => {
    expect(previewLength(1)).toBe(1);
  });
});

describe('fromResult', () => {
  it('takes a MangaDex result with the AniList id MangaDex links to', () => {
    expect(fromResult(md)).toEqual({ title: 'Tower', cover: 'c.jpg', md: 'abc', al: 7, links: md.links });
  });
  it('takes an AniList result by its AniList id, with no MangaDex id', () => {
    expect(fromResult({ src: 'al', ref: 12, title: 'Tower', desc: '', cover: '' })).toEqual({ title: 'Tower', cover: '', md: null, al: 12, links: [] });
  });
});

describe('previewSeries', () => {
  beforeEach(() => replaceState({ lib: [] }));
  it('reads the result from MangaDex', () => {
    const x = previewSeries(md);
    expect(x).toMatchObject({ title: 'Tower', md: 'abc', al: 7, last: 0 });
  });
  it('gives the same result the same id each time', () => {
    expect(previewSeries(md).id).toBe(previewSeries(md).id);
  });
  it('is not added to My Series', () => {
    const x = previewSeries(md);
    expect(findSeries(x.id)).toBeUndefined();
    expect(getState().lib).toEqual([]);
  });
});
