import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { isOldBuild, leaveOldBuild } from './freshBuild';

const page = (name: string) => `<script type="module" crossorigin src="/assets/${name}.js"></script>`;
const reload = vi.fn();

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => kept.set(k, v),
    removeItem: (k: string) => kept.delete(k),
  });
  vi.stubGlobal('location', { reload });
  reload.mockClear();
});
afterEach(() => vi.unstubAllGlobals());

const serve = (html: string, status = 200) => vi.stubGlobal('fetch', async () => new Response(html, { status }));

test('a build is old when the page lists another script', () => {
  expect(isOldBuild(page('index-new'), '/assets/index-old.js')).toBe(true);
  expect(isOldBuild(page('index-new'), '/assets/index-new.js')).toBe(false);
  expect(isOldBuild('<p>Sign in to this Wi-Fi</p>', '/assets/index-old.js')).toBe(false);
});

test('an old build reloads once, and again only after a current one ran', async () => {
  serve(page('index-new'));
  await leaveOldBuild('/assets/index-old.js');
  await leaveOldBuild('/assets/index-old.js');
  expect(reload).toHaveBeenCalledTimes(1);
  await leaveOldBuild('/assets/index-new.js');
  await leaveOldBuild('/assets/index-old.js');
  expect(reload).toHaveBeenCalledTimes(2);
});

test('nothing reloads offline or when the site answers with an error', async () => {
  serve(page('index-new'), 500);
  await leaveOldBuild('/assets/index-old.js');
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline')));
  await leaveOldBuild('/assets/index-old.js');
  expect(reload).not.toHaveBeenCalled();
});
