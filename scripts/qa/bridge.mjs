// THE BRIDGE (bridge/worker.js, bridge/local.mjs) against stand-ins for Garmin and Ultrahuman. node scripts/qa/bridge.mjs
import bridge from '../../bridge/worker.js';
import { collect } from '../../bridge/local.mjs';
import { install } from './vendors.mjs';
const checks = [], ok = (name, pass, info) => checks.push({ name, pass: !!pass, ...(pass ? {} : { info }) });
const PASSCODE = 'a-long-test-passcode-123', env = { PASSCODE, GARMIN_KEY: 'g-key', ULTRAHUMAN_TOKEN: 'u-token' }, now = new Date('2026-11-20T09:00').getTime();
const ask = async (path, o = {}, e = env) => { const r = await bridge.fetch(new Request('https://b.example' + path, { headers: { Authorization: 'Bearer ' + PASSCODE }, ...o }), e), t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* checked by the caller */ } return { s: r.status, j, t, h: r.headers }; };
const V = install({ now }), D = '?from=2026-11-18&to=2026-11-20';

const pre = await ask('/g/sleep', { method: 'OPTIONS', headers: {} });
ok('the browser may ask from any page, but only with GET and the passcode header', pre.s === 204 && pre.h.get('access-control-allow-origin') === '*' && pre.h.get('access-control-allow-headers') === 'authorization', pre.s);
const none = await ask('/g/sleep' + D, { headers: {} }), wrong = await ask('/g/sleep' + D, { headers: { Authorization: 'Bearer nope' } }), near = await ask('/g/sleep' + D, { headers: { Authorization: 'Bearer ' + PASSCODE.slice(0, -1) } });
ok('no passcode, a wrong one or an almost right one gets nothing, and no vendor is called', [none, wrong, near].every((r) => r.s === 401 && r.j.error === 'passcode') && V.calls.length === 0, [none, wrong, near]);
ok('a bridge without a passcode, or with a short one, is closed', (await ask('/', {}, { GARMIN_KEY: 'x' })).j.error === 'setup' && (await ask('/', { headers: { Authorization: 'Bearer short' } }, { PASSCODE: 'short' })).j.error === 'setup');
const hi = await ask('/'); ok('it says which keys it holds, never the keys', hi.j.garmin === true && hi.j.ultrahuman === true && !/g-key|u-token/.test(hi.t), hi);
const bad = await Promise.all(['/', '/g/sleep', '/g/sleep?from=2026-11-18&to=x', '/g/hrv?from=../../x&to=2026-11-20', '/g/other' + D, '/constructor' + D, '/u/day?from=2026-11-18%26email=a'].map((p) => ask(p))), post = await ask('/g/sleep' + D, { method: 'POST' });
ok('only the five fixed lookups with real dates, and only reading', bad.slice(1).every((r) => [400, 404].includes(r.s)) && post.s === 405 && V.calls.length === 0, bad.map((r) => r.s));
const four = await Promise.all(['sleep', 'hrv', 'day', 'act'].map((p) => ask(`/g/${p}${D}`)));
ok('the four Garmin lookups share one 24-hour token and come through untouched', four.every((r) => r.s === 200) && four[0].j.length === 3 && four[1].j.hrvSummaries.length === 3 && four[2].j.data[0].movement.steps.value > 0 && Array.isArray(four[3].j) && V.tokens === 1, { t: V.tokens, s: four.map((r) => r.s) });
const file = await bridge.fetch(new Request('https://b.example/g/file?id=77', { headers: { Authorization: 'Bearer ' + PASSCODE } }), env), bytes = new Uint8Array(await file.arrayBuffer()), badId = await Promise.all(['', '?id=', '?id=../../x', '?id=7a', '?id=' + '9'.repeat(30)].map((x) => ask('/g/file' + x))), noKey = await ask('/g/file?id=77', {}, { PASSCODE }), shut = await ask('/g/file?id=77', { headers: {} });
ok('one workout file comes through byte for byte; only a plain number is accepted as its id', file.status === 200 && bytes.length === 5 && bytes[4] === 77 && file.headers.get('cache-control') === 'no-store' && badId.every((r) => r.s === 400) && noKey.s === 409 && shut.s === 401, { s: file.status, b: badId.map((r) => r.s) });
const u = await ask('/u/day?from=2026-11-20'); ok('Ultrahuman gets the bare token and one day', u.s === 200 && u.j.data.metrics['2026-11-20'].length === 5 && V.calls.at(-1).auth === 'u-token', u.s);
V.live.clear(); const again = await ask('/g/sleep' + D); ok('a token Garmin withdrew early is replaced once, by itself', again.s === 200 && V.tokens === 2, V.tokens);
V.fail.garmin = 429; V.fail.ultra = 500; const [busy, down] = [await ask('/g/day' + D), await ask('/u/day?from=2026-11-20')];
ok('trouble at the other end becomes one word, never their text', busy.s === 502 && busy.j.error === 'busy' && down.j.error === 'down' && !/secret/.test(busy.t + down.t), [busy, down]);
V.fail.garmin = V.fail.ultra = 0; const oldKey = await ask('/g/day' + D, {}, { ...env, GARMIN_KEY: 'expired' }), unset = await ask('/u/day?from=2026-11-20', {}, { PASSCODE, GARMIN_KEY: 'g-key' }), okAgain = await ask('/g/day' + D);
ok('an expired key says so, a missing key says so, and a good key works right after', oldKey.j.error === 'key' && unset.j.error === 'unset' && okAgain.s === 200, [oldKey, unset, okAgain.s]);
const empty = install({ now, garminNights: false }), noHrv = await ask('/g/hrv' + D, {}, { ...env, GARMIN_KEY: 'g-key' }); ok('no data is an empty answer, not an error', noHrv.s === 200 && noHrv.j === null, noHrv); empty.restore();
install({ now }); const got = await collect({ GARMIN_KEY: 'g-key', ULTRAHUMAN_TOKEN: 'u-token' }, 45, now);
ok('the Mac script fetches 45 days in Garmin windows and one ring day at a time, without the minute curves', !got.errors.length && got.out.gains === 1 && got.out.g.sleep.flat().length === 45 && got.out.u.length === 45 && got.out.u[0].day === '2026-11-20' && !/"values"/.test(JSON.stringify(got.out)) && !/g-key|u-token/.test(JSON.stringify(got.out)), { e: got.errors, n: got.out.g.sleep.flat().length });
const half = await collect({ GARMIN_KEY: 'wrong', ULTRAHUMAN_TOKEN: 'u-token' }, 3, now); ok('one bad key does not stop the other device', half.out.u.length === 3 && half.errors.length === 4 && /key/.test(half.errors[0]), half.errors);

const failed = checks.filter((c) => !c.pass);
console.log(JSON.stringify({ passed: checks.length - failed.length, failed }, null, 1)); process.exit(failed.length ? 1 : 0);
