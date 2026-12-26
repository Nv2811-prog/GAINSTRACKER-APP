// Stand-ins for Garmin and Ultrahuman, shaped after Garmin's OpenAPI file and Ultrahuman's published samples (no real account, no network).
// install({now, garminKey, ultraToken, fail}) replaces globalThis.fetch for those two hosts and counts the calls; everything else throws.
const DAY = 864e5;
const key = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const at = (k) => new Date(k + 'T12:00').getTime();
const wave = (k, a) => Math.round(a * Math.sin(at(k) / DAY * 1.7));          // the same day always gives the same number
const span = (a, b) => { const out = []; for (let t = at(a); key(t) <= b; t += DAY) out.push(key(t)); return out; };
const json = (x, status = 200) => new Response(status === 204 ? null : JSON.stringify(x), { status, headers: { 'Content-Type': 'application/json' } });

export function install({ now, garminKey = 'g-key', ultraToken = 'u-token', fail = {}, acts = [], ultraShape = 'metrics', garminNights = true }) {
  const calls = [], today = key(now), state = { fail, calls, tokens: 0, live: new Set() };
  const past = (k) => k <= today;
  const real = globalThis.fetch;
  globalThis.fetch = async (url, o = {}) => {
    const u = new URL(typeof url === 'string' ? url : url.url), h = new Headers(o.headers), p = u.pathname, q = (n) => u.searchParams.get(n);
    calls.push({ host: u.host, path: p, auth: h.get('authorization') });
    if (u.host === 'personal.connectapi.garmin.com') {
      if (p.endsWith('/personal-api-key/token')) {
        if (o.method !== 'POST' || h.get('authorization') !== `ApiKey ${garminKey}` || state.fail.garminKey) return json({}, 401);
        const access_token = 'jwt-' + ++state.tokens; state.live.add(access_token); return json({ access_token, expires_in: 86400 });
      }
      if (!state.live.has((h.get('authorization') || '').replace('Bearer ', ''))) return json({}, 401);
      if (state.fail.garmin) return json({ message: 'secret detail' }, state.fail.garmin);
      if (p.includes('dailySleepSummariesByDate')) {
        return json(!garminNights ? [] : span(q('startDate'), q('endDate')).filter(past).map((k) => ({ calendarDate: k, sleepTimeSeconds: 26400 + wave(k, 40) * 60, deepSleepSeconds: 5400, lightSleepSeconds: 15000, remSleepSeconds: 6000, awakeSleepSeconds: 900,
          sleepStartTimestampLocal: Date.parse(k + 'T00:00Z') - 50 * 6e4, sleepEndTimestampLocal: Date.parse(k + 'T06:50Z') + wave(k, 9) * 6e4, sleepScores: { overall: { value: 78, qualifierKey: 'GOOD' } }, sleepNeed: { actual: 490, baseline: 480 } })));
      }
      const hrv = /hrv\/daily\/([\d-]+)\/([\d-]+)/.exec(p);
      if (hrv) return garminNights ? json({ hrvSummaries: span(hrv[1], hrv[2]).filter(past).map((k) => ({ calendarDate: k, lastNightAvg: 44 + wave(k, 4), weeklyAvg: 44, status: 'BALANCED' })) }) : json(null, 204);
      if (p.includes('/v2/dailysummaries')) return json({ data: span(q('startDate'), q('endDate')).filter(past).map((k) => ({ calendarDate: k, movement: { steps: { value: 8400 + wave(k, 2000), goal: 8000 } }, heartRate: { restingValue: 50 + wave(k, 2) }, stress: { avgLevel: 31 + wave(k, 8) }, bodyBattery: { maxValue: 82, minValue: 17 } })) });
      if (p.includes('/activities/search')) return json(acts.filter((a) => a.startTimeGMT.slice(0, 10) >= q('startDate') && a.startTimeGMT.slice(0, 10) <= q('endDate')));
      const file = /download-service\/files\/activity\/(\d+)$/.exec(p); if (file) return new Response(new Uint8Array([80, 75, 3, 4, +file[1] % 256]), { status: 200, headers: { 'Content-Type': 'application/zip' } });
      return json({}, 404);
    }
    if (u.host === 'partner.ultrahuman.com') {
      if (h.get('authorization') !== ultraToken) return json({ data: null, error: 'No token provided', status: 401 }, 401);
      if (state.fail.ultra) return json({ error: 'secret detail' }, state.fail.ultra);
      const k = q('date'), low = k === today && state.fail.lowDay, wake = Math.round(new Date(k + 'T07:05').getTime() / 1000), hr = low ? 34 : 58 + wave(k, 5), rhr = low ? 61 : 51 + wave(k, 2);
      if (!past(k)) return json({ data: { metrics: {} }, status: 200 });
      const mins = 440 + wave(k, 35);
      if (ultraShape === 'metrics') return json({ status: 200, error: null, data: { latest_time_zone: 'Europe/Copenhagen', metrics: { [k]: [
        { type: 'sleep', object: { bedtime_start: wake - 480 * 60, bedtime_end: wake, sleep_score: { score: 84 }, total_sleep: { minutes: mins }, deep_sleep: { minutes: 95 }, rem_sleep: { minutes: 110 }, light_sleep: { minutes: mins - 205 } } },
        { type: 'avg_sleep_hrv', object: { value: hr } }, { type: 'sleep_rhr', object: { value: rhr } }, { type: 'steps', object: { total: 9000, values: [{ timestamp: 1, value: 9000 }] } }, { type: 'recovery_index', object: { value: 77 } }] } } });
      return json({ status: 200, data: { latest_time_zone: 'Europe/Copenhagen', metric_data: [
        { type: 'Sleep', object: { bedtime_start: wake - 480 * 60, bedtime_end: wake, quick_metrics: [{ type: 'total_sleep', value: mins * 60 }], sleep_stages: [{ type: 'deep_sleep', stage_time: 5700 }, { type: 'rem_sleep', stage_time: 6600 }], score_trend: { day_avg: 84 } } },
        { type: 'hrv', object: { avg: hr } }, { type: 'night_rhr', object: { avg: rhr } }, { type: 'steps', object: { total: 9000 } }, { type: 'dynamic_recovery', object: { score: 77 } }] } });
    }
    throw new Error('unexpected address in a test: ' + u.host);
  };
  return Object.assign(state, { restore: () => { globalThis.fetch = real; }, key });
}
