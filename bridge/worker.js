/* GainsTracker bridge: a tiny read-only relay for your own Garmin and Ultrahuman data (Cloudflare Workers, free plan).
   Garmin and Ultrahuman do not let a web app call them directly, so the app asks this relay and the relay asks them.
   - Your keys live only here, as secrets: PASSCODE, GARMIN_KEY, ULTRAHUMAN_TOKEN. They are never sent to the app, logged or stored.
   - Every data request needs the passcode. Only the lookups in ROUTES exist, all of them read-only.
   - Nothing is saved: an answer goes straight through to your phone.
   Setup: bridge/README.md. Tests: node scripts/qa/bridge.mjs */
const GARMIN = 'https://personal.connectapi.garmin.com';
const ULTRA = 'https://partner.ultrahuman.com';
const MIN_PASSCODE = 20;
const TOKEN_MS = 20 * 36e5;       // a Garmin access token lives 24 hours
const TIMEOUT_MS = 20000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ACTIVITY_LIMIT = 200;

const ROUTES = {
  '/g/sleep': (a, b) => `${GARMIN}/sleep-service/sleep/dailySleepSummariesByDate?startDate=${a}&endDate=${b}`,
  '/g/hrv': (a, b) => `${GARMIN}/hrv-service/hrv/daily/${a}/${b}`,
  '/g/day': (a, b) => `${GARMIN}/usersummary-service/v2/dailysummaries?startDate=${a}&endDate=${b}`,
  '/g/act': (a, b) => `${GARMIN}/activitylist-service/activities/search/activities?start=0&limit=${ACTIVITY_LIMIT}&startDate=${a}&endDate=${b}`,
  '/u/day': (a) => `${ULTRA}/api/v1/partner/daily_metrics?date=${a}`,
};

/* One recorded workout as Garmin saved it (a zip with a FIT file), so the app can read the pulse curve. The id is digits only. */
const ACTIVITY_FILE = '/g/file';
const ACTIVITY_ID = /^\d{1,20}$/;

const CORS = {
  'Access-Control-Allow-Origin': '*',   // safe: there are no cookies, and nothing is answered without the passcode
  'Access-Control-Allow-Headers': 'authorization',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Max-Age': '86400',
};
const reply = (status, body) => new Response(typeof body === 'string' || body instanceof ReadableStream ? body : JSON.stringify(body), {
  status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});
const fail = (status, error) => reply(status, { error });

async function samePasscode(given, wanted) {   // compares hashes, so the time it takes says nothing about how much was right
  const hash = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([hash(given), hash(wanted)]);
  return a.reduce((diff, x, i) => diff | (x ^ b[i]), 0) === 0;
}

let token = null;   // {key, at, value: Promise}: shared by the requests that land on this instance
async function newGarminToken(key) {
  const r = await fetch(`${GARMIN}/personalapitoken-service/personal-api/personal-api-key/token`, {
    method: 'POST', headers: { Authorization: `ApiKey ${key}`, Accept: '*/*' }, signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!r.ok) throw Object.assign(new Error('garmin token'), { status: r.status });
  const value = (await r.json()).access_token;
  if (!value) throw Object.assign(new Error('garmin token'), { status: 502 });
  return value;
}
function garminToken(key) {
  if (!token || token.key !== key || Date.now() - token.at > TOKEN_MS) {
    const mine = { key, at: Date.now(), value: newGarminToken(key) };
    mine.value.catch(() => { if (token === mine) token = null; });
    token = mine;
  }
  return token.value;
}

const get = (url, authorization, accept = 'application/json') => fetch(url, { headers: { Authorization: authorization, Accept: accept }, signal: AbortSignal.timeout(TIMEOUT_MS) });
async function fromGarmin(url, key, accept) {
  const first = await get(url, `Bearer ${await garminToken(key)}`, accept);
  if (first.status !== 401) return first;
  token = null;   // the token was withdrawn early: one fresh try
  return get(url, `Bearer ${await garminToken(key)}`, accept);
}
async function activityFile(id, key) {
  const r = await fromGarmin(`${GARMIN}/download-service/files/activity/${id}`, key, '*/*');
  if (!r.ok) return fail(502, reason(r.status));
  return new Response(r.body, { status: 200, headers: { ...CORS, 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' } });
}

/* What went wrong, in a word the app can explain: key = refused or expired, busy = too many requests, down = everything else. */
const reason = (status) => (status === 401 || status === 403 ? 'key' : status === 429 ? 'busy' : 'down');

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method !== 'GET') return fail(405, 'method');
    if (!env.PASSCODE || env.PASSCODE.length < MIN_PASSCODE) return fail(503, 'setup');
    const given = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    if (!(await samePasscode(given, env.PASSCODE))) return fail(401, 'passcode');

    const { pathname, searchParams } = new URL(request.url);
    if (pathname === '/') return reply(200, { ok: true, garmin: !!env.GARMIN_KEY, ultrahuman: !!env.ULTRAHUMAN_TOKEN });
    if (pathname === ACTIVITY_FILE) {
      const id = searchParams.get('id') || '';
      if (!ACTIVITY_ID.test(id)) return fail(400, 'id');
      if (!env.GARMIN_KEY) return fail(409, 'unset');
      try { return await activityFile(id, env.GARMIN_KEY); } catch (e) { return fail(502, reason(e && e.status)); }
    }
    const route = Object.hasOwn(ROUTES, pathname) ? ROUTES[pathname] : null;
    if (!route) return fail(404, 'route');
    const from = searchParams.get('from') || '', to = searchParams.get('to') || from;
    if (!DAY.test(from) || !DAY.test(to)) return fail(400, 'dates');

    const isGarmin = pathname.startsWith('/g/'), key = isGarmin ? env.GARMIN_KEY : env.ULTRAHUMAN_TOKEN;
    if (!key) return fail(409, 'unset');
    try {
      const r = await (isGarmin ? fromGarmin(route(from, to), key) : get(route(from, to), key));
      if (r.status === 204) return reply(200, 'null');
      return r.ok ? reply(200, r.body) : fail(502, reason(r.status));
    } catch (e) {
      return fail(502, reason(e && e.status));
    }
  },
};
