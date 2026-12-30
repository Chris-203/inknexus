// Helpers shared by the relays in api/. Vercel does not deploy files starting with _ as functions.

// MangaDex requires an honest User-Agent on every request.
const USER_AGENT = 'InkNexus/1.0';

function send(res, status, body, headers = {}) {
  res.statusCode = status;
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  if (!res.getHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-store');
  res.end(body);
}

function hostOf(v) {
  if (!v) return '';
  try {
    return new URL(v).host.toLowerCase();
  } catch {
    return '';
  }
}

// Only pages on this same site may use the relay.
function sameSite(req) {
  const h = req.headers;
  if (h['sec-fetch-site'] === 'same-origin') return true;
  const self = String(h['x-forwarded-host'] || h.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  if (!self) return false;
  return hostOf(h.origin) === self || hostOf(h.referer) === self;
}

// The https URL in `raw`, or null when it is anything else or carries a user name or password.
function httpsUrl(raw) {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' && !u.username && !u.password ? u : null;
  } catch {
    return null;
  }
}

// Whether a fetch failed because it ran out of time.
function timedOut(e) {
  return e?.name === 'TimeoutError' || e?.name === 'AbortError';
}

// The answer when a request to MangaDex failed or was not answered in time.
function mangadexFailed(e) {
  return timedOut(e) ? [504, 'MangaDex did not answer in time'] : [502, 'Could not reach MangaDex'];
}

module.exports = { USER_AGENT, send, sameSite, httpsUrl, timedOut, mangadexFailed };
