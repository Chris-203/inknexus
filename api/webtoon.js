// Vercel Function: the Webtoon drop box at /api/webtoon, kept in the same Upstash Redis store as api/sync.js.
// The bookmarklet on webtoons.com drops a reading list here, and the app takes it on its next visit, so a list sent from
// Safari reaches InkNexus on the Home Screen without pasting.
//   POST /api/webtoon from https://www.webtoons.com or https://m.webtoons.com, with "Authorization: Bearer <drop code>"
//   and the list as a JSON array, keeps the list for a day, replacing one not yet taken. Answers {"ok": true}.
//   GET /api/webtoon, same-site only, with "Authorization: Bearer <sync code>", answers {"list": [...]} or
//   {"list": null}, and removes the list.
// The drop code is a hash of the sync code (dropCode() below, and in src/lib/webtoonDrop.ts), so the bookmarklet, which
// runs inside webtoons.com's page, never holds the sync code: a drop code can leave a list but never read or change the
// library. A drop code is taken only after the app has asked for its list in the last 90 days, so an old bookmarklet
// is told to be copied again. Lists are kept under a hash of the drop code, never the code itself, and never read here.

const { send, sameSite } = require('./_relay');
const { COUNT, hash, store, run, bodyOf, rateKey, storeFailed } = require('./_store');

const SITES = ['https://www.webtoons.com', 'https://m.webtoons.com'];
const MAX_BYTES = 512 * 1024;
const RATE_LIMIT = 60;
const RATE_SECONDS = 60;
const KEEP_SECONDS = 24 * 3600;
const KNOWN_SECONDS = 90 * 24 * 3600;

// KEYS[2] is the list and KEYS[3] notes that the app has asked for it.
const DROP = `${COUNT}
if redis.call('EXISTS', KEYS[3]) == 0 then return {'unknown'} end
redis.call('SET', KEYS[2], ARGV[3], 'EX', ARGV[4])
return {'ok'}
`;
const TAKE = `${COUNT}
redis.call('SET', KEYS[3], '1', 'EX', ARGV[3])
local list = redis.call('GET', KEYS[2])
redis.call('DEL', KEYS[2])
return {'ok', list}
`;

/** The drop code for a sync code: what the bookmarklet carries in place of the sync code. */
function dropCode(code) {
  return hash(`inknexus-webtoon-drop:${code}`).slice(0, 32);
}

function codeOf(req) {
  return /^Bearer ([\w-]{20,128})$/.exec(req.headers.authorization || '')?.[1];
}

function keysOf(req, drop) {
  const at = hash(drop);
  return [rateKey(req), `webtoon:${at}`, `webtoon-known:${at}`];
}

// Run a script. Returns its result, or what to answer instead when the store is missing, failing or over the rate limit.
async function runIn(script, keys, args) {
  const at = store();
  if (!at) return { refused: [503, 'Sync is not set up: add Upstash Redis to the Vercel project under Storage, connected to this environment'] };
  let result;
  try {
    result = await run(at, script, keys, [RATE_SECONDS, RATE_LIMIT, ...args]);
  } catch (e) {
    console.error('webtoon:', e);
    return { refused: storeFailed(e) };
  }
  if (result[0] === 'limit') return { refused: [429, 'Too many requests: wait a minute and try again'], wait: Math.max(1, result[1]) };
  return { result };
}

function refuse(res, { refused, wait }, headers = {}) {
  send(res, ...refused, wait ? { ...headers, 'Retry-After': String(wait) } : headers);
}

async function drop(req, res, origin) {
  const cors = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' };
  const code = codeOf(req);
  if (!code) return send(res, 401, 'The bookmarklet has no drop code: copy it again from Import from Webtoon in InkNexus', cors);
  const text = await bodyOf(req, MAX_BYTES);
  if (text === null) return send(res, 413, `List too large: the drop box holds up to ${MAX_BYTES / 1024} KB`, cors);
  let list;
  try {
    list = JSON.parse(text);
  } catch {
    list = null;
  }
  if (!Array.isArray(list)) return send(res, 400, 'Bad request: send the list as a JSON array', cors);
  const r = await runIn(DROP, keysOf(req, code), [JSON.stringify(list), KEEP_SECONDS]);
  if (r.refused) return refuse(res, r, cors);
  if (r.result[0] === 'unknown')
    return send(res, 404, 'This bookmarklet is out of date: in InkNexus, open Import from Webtoon and copy the bookmarklet again', cors);
  send(res, 200, '{"ok":true}', { ...cors, 'Content-Type': 'application/json' });
}

async function take(req, res) {
  if (!sameSite(req)) return send(res, 403, 'Forbidden: same-site requests only');
  const code = codeOf(req);
  if (!code) return send(res, 401, 'Sync code missing or not valid: send "Authorization: Bearer <code>"');
  const r = await runIn(TAKE, keysOf(req, dropCode(code)), [KNOWN_SECONDS]);
  if (r.refused) return refuse(res, r);
  // The list is already JSON text, so it goes out as it came in.
  send(res, 200, `{"list":${r.result[1] || 'null'}}`, { 'Content-Type': 'application/json' });
}

module.exports = async function handler(req, res) {
  const origin = SITES.find((s) => s === req.headers.origin);
  if (req.method === 'OPTIONS') {
    if (!origin) return send(res, 403, 'Forbidden: only webtoons.com may send a list');
    return send(res, 204, '', {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '600',
      Vary: 'Origin',
    });
  }
  if (req.method === 'POST') return origin ? drop(req, res, origin) : send(res, 403, 'Forbidden: only webtoons.com may send a list');
  if (req.method === 'GET') return take(req, res);
  send(res, 405, 'Method not allowed: GET, POST and OPTIONS only', { Allow: 'GET, POST, OPTIONS' });
};

module.exports.dropCode = dropCode;
module.exports.MAX_BYTES = MAX_BYTES;
