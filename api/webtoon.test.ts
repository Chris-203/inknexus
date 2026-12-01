import { createHash } from 'node:crypto';
import { Readable } from 'node:stream';
import handler from './webtoon.js';

const { dropCode, MAX_BYTES } = handler as unknown as { dropCode: (code: string) => string; MAX_BYTES: number };

const CODE = 'ABCDE-FGHJK-LMNPQ-RSTUV';
const DROP = dropCode(CODE);
const LIST = [['https://www.webtoons.com/en/x/a/ep-3/viewer?title_no=1&episode_no=3', 'A “quoted” title', 'Ep. 3']];
const SITE = 'https://m.webtoons.com';

/** What Redis holds: values by key, with no expiry. */
let redis: Map<string, string | number>;
/** Every command sent to Upstash. */
let sent: unknown[][];

/** Upstash's REST API with the scripts of webtoon.js done in JavaScript: count the request, then drop or take the list. */
async function upstash(_url: string, init: RequestInit) {
  const command = JSON.parse(String(init.body)) as [string, string, number, string, string, string, number, number, string | number, number?];
  sent.push(command);
  const [, script, , rate, list, known, seconds, limit, arg] = command;
  const n = ((redis.get(rate) as number) || 0) + 1;
  redis.set(rate, n);
  if (n > limit) return Response.json({ result: ['limit', seconds] });
  if (script.includes("'EXISTS'")) {
    if (!redis.has(known)) return Response.json({ result: ['unknown'] });
    redis.set(list, String(arg));
    return Response.json({ result: ['ok'] });
  }
  redis.set(known, '1');
  const was = redis.get(list) ?? null;
  redis.delete(list);
  return Response.json({ result: ['ok', was] });
}

beforeEach(() => {
  redis = new Map();
  sent = [];
  vi.stubGlobal('fetch', upstash);
  vi.stubEnv('KV_REST_API_URL', 'https://example.upstash.io');
  vi.stubEnv('KV_REST_API_TOKEN', 'store-token');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** Call the function. A string body is sent as it is, anything else as JSON. */
async function call(method: string, code: string | null, { body, headers = {} }: { body?: unknown; headers?: Record<string, string> } = {}) {
  const text = body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body);
  const req = Object.assign(Readable.from(text ? [Buffer.from(text)] : []), {
    method,
    url: '/api/webtoon',
    headers: { 'x-real-ip': '203.0.113.7', ...(code ? { authorization: `Bearer ${code}` } : {}), ...headers },
  });
  const sentHeaders: Record<string, string> = {};
  const res = {
    statusCode: 0,
    body: '',
    setHeader: (k: string, v: string) => void (sentHeaders[k.toLowerCase()] = v),
    getHeader: (k: string) => sentHeaders[k.toLowerCase()],
    end(b: string) {
      res.body = b;
    },
  };
  await handler(req as never, res as never);
  const json = sentHeaders['content-type'] === 'application/json' ? JSON.parse(res.body) : undefined;
  return { status: res.statusCode, headers: sentHeaders, text: res.body, json };
}

/** The bookmarklet on webtoons.com leaving a list. */
function drop(body: unknown = LIST, code: string | null = DROP, origin = SITE) {
  return call('POST', code, { body, headers: { origin, 'sec-fetch-site': 'cross-site' } });
}

/** The app taking the list. */
function take(code: string | null = CODE) {
  return call('GET', code, { headers: { 'sec-fetch-site': 'same-origin' } });
}

describe('the drop code', () => {
  it('is a hash of the sync code that does not give the sync code away', () => {
    expect(DROP).toMatch(/^[0-9a-f]{32}$/);
    expect(DROP).not.toContain(CODE);
    expect(dropCode('another-sync-code-000000')).not.toBe(DROP);
    // The rule src/lib/webtoonDrop.test.ts checks the app's dropCode() against.
    expect(DROP).toBe(createHash('sha256').update(`inknexus-webtoon-drop:${CODE}`).digest('hex').slice(0, 32));
  });
});

describe('dropping and taking a list', () => {
  it('gives the app the list the bookmarklet left, once', async () => {
    expect((await take()).json).toEqual({ list: null });
    const r = await drop();
    expect(r.status).toBe(200);
    expect(r.headers['access-control-allow-origin']).toBe(SITE);
    expect((await take()).json).toEqual({ list: LIST });
    expect((await take()).json).toEqual({ list: null });
  });
  it('keeps only the newest list not yet taken', async () => {
    await take();
    await drop([['first']]);
    await drop([['second']]);
    expect((await take()).json).toEqual({ list: [['second']] });
  });
  it('tells an old bookmarklet to be copied again when the app has not asked under its code', async () => {
    const r = await drop();
    expect(r.status).toBe(404);
    expect(r.text).toMatch(/copy the bookmarklet again/);
    expect(r.headers['access-control-allow-origin']).toBe(SITE);
  });
  it('keeps the list and the codes apart, under hashes only', async () => {
    await take();
    await drop();
    const keys = [...redis.keys()].join();
    expect(keys).not.toContain(CODE);
    expect(keys).not.toContain(DROP);
    expect(redis.has('webtoon:' + createHash('sha256').update(DROP).digest('hex'))).toBe(true);
    expect(JSON.stringify(sent)).not.toContain(CODE);
  });
});

describe('who may call it', () => {
  it('lets only webtoons.com drop a list, with a preflight for its headers', async () => {
    for (const origin of ['https://www.webtoons.com', 'https://m.webtoons.com']) {
      const r = await call('OPTIONS', null, { headers: { origin } });
      expect(r.status).toBe(204);
      expect(r.headers).toMatchObject({ 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST' });
      expect(r.headers['access-control-allow-headers']).toMatch(/Authorization/);
    }
    for (const origin of ['https://evil.example', 'https://webtoons.com.evil.example', 'http://www.webtoons.com', '']) {
      expect((await call('OPTIONS', null, { headers: { origin } })).status).toBe(403);
      expect((await drop(LIST, DROP, origin)).status).toBe(403);
    }
    expect(sent).toEqual([]);
  });
  it('gives the list only to the app itself, never to webtoons.com or another site', async () => {
    const cross = { 'sec-fetch-site': 'cross-site', host: 'inknexus.example', origin: SITE };
    expect((await call('GET', CODE, { headers: cross })).status).toBe(403);
    expect(sent).toEqual([]);
  });
  it('needs a code on both sides', async () => {
    expect((await drop(LIST, null)).status).toBe(401);
    expect((await take(null)).status).toBe(401);
    expect((await take('short')).status).toBe(401);
    expect(sent).toEqual([]);
  });
  it('answers GET, POST and OPTIONS only', async () => {
    for (const m of ['PUT', 'DELETE', 'PATCH']) expect((await call(m, CODE)).status).toBe(405);
  });
});

describe('what a drop must send', () => {
  it('refuses anything but a JSON list', async () => {
    for (const body of ['', 'not json', '{}', 'null', '"text"']) {
      const r = await drop(body);
      expect(r.status).toBe(400);
      expect(r.headers['access-control-allow-origin']).toBe(SITE);
    }
    expect(sent).toEqual([]);
  });
  it('refuses a list over the size limit', async () => {
    const r = await drop([['x'.repeat(MAX_BYTES)]]);
    expect(r.status).toBe(413);
    expect(r.text).toMatch(/512 KB/);
  });
});

describe('the store', () => {
  it('says how to set it up when it is not there', async () => {
    vi.unstubAllEnvs();
    expect((await take()).status).toBe(503);
    expect((await drop()).status).toBe(503);
  });
  it('failing gives a 502 that webtoons.com can read', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', async () => new Response('nope', { status: 500 }));
    const r = await drop();
    expect(r.status).toBe(502);
    expect(r.headers['access-control-allow-origin']).toBe(SITE);
    expect((await take()).status).toBe(502);
    log.mockRestore();
  });
  it('stops an address after its requests for the minute', async () => {
    for (let i = 0; i < 60; i++) await take();
    const r = await drop();
    expect(r.status).toBe(429);
    expect(r.headers['retry-after']).toBe('60');
  });
});
