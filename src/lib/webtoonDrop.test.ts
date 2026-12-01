import { createHash } from 'node:crypto';
import { dropCode, takeDrop } from './webtoonDrop';

/** dropCode() in api/webtoon.js, which api/webtoon.test.ts checks against the same rule. */
function serverDrop(code: string) {
  return createHash('sha256').update(`inknexus-webtoon-drop:${code}`).digest('hex').slice(0, 32);
}

const CODE = 'ABCDE-FGHJK-LMNPQ-RSTUV';

afterEach(() => vi.unstubAllGlobals());

describe('dropCode', () => {
  it('is the drop code api/webtoon.js makes for the same sync code', async () => {
    expect(await dropCode(CODE)).toBe(serverDrop(CODE));
    expect(await dropCode('ZZZZZ-ZZZZZ-ZZZZZ-ZZZZZ')).toBe(serverDrop('ZZZZZ-ZZZZZ-ZZZZZ-ZZZZZ'));
  });
});

describe('takeDrop', () => {
  it('asks with the sync code and gives back the list, or null when there is none', async () => {
    const fetch = vi.fn(async () => Response.json({ list: [['a']] }));
    vi.stubGlobal('fetch', fetch);
    expect(await takeDrop(CODE)).toEqual([['a']]);
    expect(fetch).toHaveBeenCalledWith('/api/webtoon', expect.objectContaining({ headers: { Authorization: `Bearer ${CODE}` } }));
    vi.stubGlobal('fetch', async () => Response.json({ list: null }));
    expect(await takeDrop(CODE)).toBeNull();
    // A site without the function answers with a page.
    vi.stubGlobal('fetch', async () => new Response('<!doctype html>'));
    expect(await takeDrop(CODE)).toBeNull();
  });
  it('waits for the next visit when offline', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('Load failed');
    });
    expect(await takeDrop(CODE)).toBeNull();
  });
  it('says what failed when the drop box refuses', async () => {
    vi.stubGlobal('fetch', async () => new Response('Too many requests: wait a minute and try again', { status: 429 }));
    await expect(takeDrop(CODE)).rejects.toThrow('HTTP 429: Too many requests: wait a minute and try again');
  });
});
