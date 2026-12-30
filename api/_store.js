// What the functions that keep data in Upstash Redis share. Vercel does not deploy files starting with _ as functions.

const { createHash } = require('node:crypto');
const { timedOut } = require('./_relay');

const TIMEOUT_MS = 10000;

// The start of every script: count the request against its IP address (KEYS[1]), at most ARGV[2] in ARGV[1] seconds.
const COUNT = `
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
if n > tonumber(ARGV[2]) then return {'limit', redis.call('TTL', KEYS[1])} end
`;

function hash(s) {
  return createHash('sha256').update(s).digest('hex');
}

// The code in a request's "Authorization: Bearer <code>", or undefined when it has none that is valid.
function codeOf(req) {
  return /^Bearer ([\w-]{20,128})$/.exec(req.headers.authorization || '')?.[1];
}

// The answer when store() gives null.
const NOT_SET_UP = [503, 'Sync is not set up: add Upstash Redis to the Vercel project under Storage, connected to this environment'];

// Where Upstash Redis is, from the variables its Vercel integration adds, or null before it is added.
function store() {
  const e = process.env;
  const url = e.KV_REST_API_URL || e.UPSTASH_REDIS_REST_URL;
  const token = e.KV_REST_API_TOKEN || e.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

// Run a script in Upstash Redis over its REST API.
async function run({ url, token }, script, keys, args) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(['EVAL', script, keys.length, ...keys, ...args]),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!r.ok) throw new Error(`Upstash answered HTTP ${r.status}: ${await r.text()}`);
  return (await r.json()).result;
}

// The request body as text, or null when it is larger than `max` bytes.
// Read from 'data' events, which Vercel's body helpers replay after reading the body themselves.
function bodyOf(req, max) {
  if (Number(req.headers['content-length']) > max) return null;
  return new Promise((resolve) => {
    const parts = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size <= max) parts.push(c);
    });
    req.on('end', () => resolve(size > max ? null : Buffer.concat(parts).toString()));
    // A body cut off part way fails as JSON in the caller.
    req.on('error', () => resolve(''));
  });
}

// The key that counts a request against its IP address. Vercel sets these headers itself, so a page cannot pick its own address.
function rateKey(req) {
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '')
    .split(',')[0]
    .trim();
  return `rate:${hash(ip)}`;
}

// The answer when the store failed or did not answer in time.
function storeFailed(e) {
  return timedOut(e) ? [504, 'The sync store did not answer in time, try again later'] : [502, 'Could not reach the sync store, try again later'];
}

module.exports = { COUNT, NOT_SET_UP, hash, codeOf, store, run, bodyOf, rateKey, storeFailed };
