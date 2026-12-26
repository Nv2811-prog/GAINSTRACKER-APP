// RING AND WATCH (GP:DEVICES): the app → the real bridge on this Mac → stand-ins for Garmin and Ultrahuman. node scripts/qa/devices.mjs [--width 375] [--out dir] [--v 1]
import http from 'node:http';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, open, sleep, DEFAULT_FILE } from './lib.mjs';
import bridge from '../../bridge/worker.js';
import { collect } from '../../bridge/local.mjs';
import { install } from './vendors.mjs';
const A = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { A[av[i].slice(2)] = av[i + 1]; i++; }
const FX = fileURLToPath(new URL('./fixture-train.json', import.meta.url)), fx = JSON.parse(fs.readFileSync(FX, 'utf8')), checks = [], errors = [];
const ok = (name, pass, info) => checks.push({ name, pass: !!pass, ...(pass ? {} : { info }) });
const PASSCODE = 'a-long-test-passcode-123', env = { PASSCODE, GARMIN_KEY: 'g-key', ULTRAHUMAN_TOKEN: 'u-token' };
const data = fx.data || JSON.parse(fx.storage.gt_data), w0 = data.workouts.find((w) => w.duration > 600), end = new Date(w0.date).getTime(), gmt = (t) => new Date(t).toISOString().slice(0, 19).replace('T', ' ');
const acts = [{ activityId: 11, activityName: 'Strength', startTimeGMT: gmt(end - w0.duration * 1000 + 120e3), duration: w0.duration - 200, activityType: { typeKey: 'strength_training' }, averageHR: 117.6, maxHR: 161, calories: 402 },
  { activityId: 12, activityName: 'Walk <b>x</b>', startTimeGMT: gmt(fx.now - 26 * 36e5), duration: 2400, activityType: { typeKey: 'walking' }, averageHR: 95, maxHR: 120, calories: 150 }];
const V = install({ now: fx.now, acts });
const srv = http.createServer(async (q, r) => { const x = await bridge.fetch(new Request('http://b' + q.url, { method: q.method, headers: { Authorization: q.headers.authorization || '' } }), env); r.writeHead(x.status, Object.fromEntries(x.headers)); r.end(Buffer.from(await x.arrayBuffer())); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const HOST = `http://127.0.0.1:${srv.address().port}`;
const page = async (id, fn) => {
  const c = await launch({ file: A.file || DEFAULT_FILE, fixture: FX, width: A.width || null });
  const shot = async (n) => { if (A.out) { await sleep(450); await c.page.screenshot({ path: `${A.out}/${n}.png` }); } };
  try {
    await open(c, { settle: 1000 });
    await c.page.evaluate((H) => { const f = window.fetch; window.fetch = (u, o) => f(String(u).replace('https://bridge.test', H), o); window.__said = []; const say = window.toast; window.toast = (m) => { __said.push(String(m)); say(m); }; window.__t = () => __said.splice(0).pop() || ''; window.__sheet = () => document.getElementById('sheet').textContent; }, HOST);
    await fn((f, ...a) => c.page.evaluate(f, ...a), shot, c.page);
  } catch (e) { ok(id + ' ran', false, String(e && e.stack || e).slice(0, 500)); }
  c.log.errors.forEach((e) => { if (!/status of 50[23]|status of 401|ERR_|Failed to load resource/.test(e)) errors.push(id + ': ' + e); }); await c.close();
};
const link = (pass) => { localStorage.setItem('gt_bridge', JSON.stringify({ url: 'https://bridge.test', pass })); };

await page('connect', async (ev, shot) => {
  const a = await ev(() => { openInfirmary(); const inf = document.getElementById('app').textContent; openDevices(); const p = document.getElementById('hd-pass').value; return { inf: /Connect your ring or watch/.test(inf), steps: document.querySelectorAll('#sheet .hd-step').length, p, leak: JSON.stringify(state.data).includes(p) || (localStorage.getItem('gt_data') || '').includes(p) }; });
  ok('with no device the Infirmary offers to connect; the passcode is made for you and stays out of your data', a.inf && a.steps === 3 && /^[0-9a-f]{32}$/.test(a.p) && !a.leak, a); await shot('devices-setup');
  const b = await ev(async (P) => {
    const go = async (u, p) => { document.getElementById('hd-url').value = u; document.getElementById('hd-pass').value = p; await hdConnect(); return __t(); };
    const none = await go('', P), plain = await go('http://bridge.test', P), wrong = await go('bridge.test/', 'wrong-passcode-wrong'), typed = document.getElementById('hd-url').value, on0 = hdOn() && !!hdBridge().url;
    const good = await go('bridge.test/', P); for (let i = 0; i < 100 && (state._hdBusy || !Object.keys(hdAll().at).length); i++) await new Promise((r) => setTimeout(r, 100));
    return { none, plain, wrong, typed, on0, good, on: hdOn(), url: hdBridge().url, busy: state._hdBusy, err: hdAll().err, n: Object.keys(hdAll().d).length, at: Object.keys(hdAll().at).sort().join() };
  }, PASSCODE);
  ok('a missing or unsafe address and a wrong passcode are explained and nothing typed is lost', /starts with https/.test(b.none) && /starts with https/.test(b.plain) && /passcode is not the one/.test(b.wrong) && b.typed === 'bridge.test/' && !b.on0, b);
  ok('the right ones connect and fetch about three months at once from both devices', b.on && b.url === 'https://bridge.test' && !b.busy && !Object.keys(b.err).length && b.n >= 90 && b.at === 'g,u', b); await shot('devices-on');
});

await page('numbers', async (ev, shot, pg) => {
  const today = new Date(fx.now), mineAgo = 3;
  const a = await ev(async (P, link, ago) => {
    eval('(' + link + ')')(P); const d0 = patrolReadiness(), t = new Date(now() - ago * 864e5); state.data.sleepLog = [{ date: t.toISOString(), hours: 5.5, quality: 2 }]; save(); const okk = await hdSync(false), k = tkKey(now()), h = hdAll();
    const mine = state.data.sleepLog.find((s) => qlDayKey(new Date(s.date)) === tkKey(t.getTime())), r = patrolReadiness(), one = h.d[k];
    return { okk, one, mine, n: state.data.sleepLog.length, r, d0, src: [hdSrc('hrv'), hdSrc('sl'), hdSrc('st'), hdSrc('str')].join(), sl: sleepToday(), norm: hdNorm('hrv', k), store: JSON.stringify(state.data).match(/"hrv"|"rhr"|bridge\.test|a-long-test/g), card: JSON.stringify(myPatrolCard()).match(/sleep|hrv|rhr|stress|pulse|steps/gi), bt: hdBedtime() };
  }, PASSCODE, String(link), mineAgo);
  ok('one sync fills both devices for today: sleep, stages, HRV, pulse, steps, stress, Body Battery, recovery', a.okk && a.one.u.sl > 6 && a.one.u.hrv > 40 && a.one.u.dp === 95 && a.one.u.rec === 77 && a.one.g.bb === 82 && a.one.g.str > 10 && a.one.g.nd > 8, a.one);
  ok('the ring counts at night and the watch by day, never mixed', a.src === 'u,u,g,g' && a.norm && a.norm.avg > 52 && a.norm.avg < 64, { s: a.src, n: a.norm });
  ok('measured nights reach the sleep log; the night you typed yourself is untouched', a.n > 60 && a.mine.hours === 5.5 && !a.mine.src && a.sl.src === 'u', { n: a.n, m: a.mine });
  ok('Readiness counts the sleep and a small part HRV and pulse', a.r.sleepKnown && a.r.body > 40 && a.r.body <= 100 && !a.d0.sleepKnown && a.d0.body == null, { r: a.r, d: a.d0 });
  ok('no HRV, pulse, address or passcode in your main data (so none in backups or the cloud), and none on the card your allies see', !a.store && !a.card, [a.store, a.card]);
  ok('tonight\'s bedtime fits your need and your usual wake-up', a.bt && a.bt.up > 400 && a.bt.up < 450 && Math.abs(((a.bt.up - a.bt.at + 1440) % 1440) - Math.round(a.bt.need * 60)) <= 1, a.bt);
  const b = await ev(() => { closeSheet(); state.subpage = null; state.tab = 'gotham'; render(); const chips = [...document.querySelectorAll('.gh-drv .gh-chip')].map((x) => x.textContent); openInfirmary(); const t = document.getElementById('app').textContent; return { chips, night: /Last night/.test(t) && /Deep/.test(t) && /Be asleep by, for 8h/.test(t), rows: document.querySelectorAll('.hd-r').length, wide: document.documentElement.scrollWidth - innerWidth }; });
  ok('Home shows hours slept and HRV; the Infirmary shows the night and six signals', b.chips.some((c) => /^Sleep\dh \d\dm/.test(c)) && b.chips.some((c) => /^HRV\d\d/.test(c)) && b.night && b.rows === 6 && b.wide <= 0, b); await shot('infirmary');
  await ev(() => { state.subpage = null; state.tab = 'gotham'; render(); scrollTo(0, 0); }); await shot('home-chips');
  await ev(() => { openSignal('hrv'); }); await sleep(500);
  const c = await ev(() => { const t = __sheet(); const s = document.querySelector('#sheet svg[data-scrub]'), b = s.getBoundingClientRect(); return { t, pts: JSON.parse(s.dataset.scrub).length, x: b.left + b.width * .5, y: b.top + b.height * .5, band: !!document.querySelector('.hd-band') }; });
  await pg.mouse.move(c.x, c.y); await pg.mouse.down(); const l1 = await ev(() => (document.querySelector('.scr text') || {}).textContent); await pg.mouse.move(c.x + 90, c.y); const l2 = await ev(() => (document.querySelector('.scr text') || {}).textContent); await shot('signal'); await pg.mouse.up();
  ok('a signal shows its chart, your normal and both devices; a finger on the chart reads any day', /Your normal/.test(c.t) && /Ring \d+/.test(c.t) && /Garmin \d+/.test(c.t) && c.pts === 30 && c.band && /ms · /.test(l1) && l2 !== l1, { l1, l2, p: c.pts });
  const d = await ev(() => { hdSpan(90); const n = JSON.parse(document.querySelector('#sheet svg[data-scrub]').dataset.scrub).length; hdPickNight('g'); const g = hdVal('hrv', tkKey(now())), s = hdSrc('sl'), sl = sleepToday(); hdPickNight('u'); return { n, g, s, sl: sl.src, back: hdSrc('hrv') }; });
  ok('90 days open in place, and choosing the other device moves every night number to it', d.n > 55 && d.g < 50 && d.s === 'g' && d.sl === 'g' && d.back === 'u', d);
  const e = await ev(() => { const w = state.data.workouts.find((x) => x.duration > 600); openWorkout(wkKey(w)); const t = __sheet(); closeSheet(); return { t: /Avg pulse 118/.test(t) && /Max pulse 161/.test(t) && /402 kcal/.test(t), other: hdActFor(state.data.workouts[state.data.workouts.length - 1]) }; });
  ok('the watch\'s heart rate sits on the workout it was recorded in, and on no other', e.t && !e.other, e);
  const f = await ev(async () => {
    tkAdd(0); const id = state._tk.id, k = tkKey(now()), auto = tkLog(id)[k], raw = Object.keys(tkRaw(id)).length, t0 = __sheet(); tkPut(id, k, 12345); const typed = tkLog(id)[k], raws = Object.keys(tkRaw(id)).length; tkDel(k); const back = tkLog(id)[k]; closeSheet(); __qa.clear();
    tkAdd(1); const cid = state._tk.id, cardio = Object.values(tkLog(cid)); closeSheet(); const no = tkLine(), noB = hdLine(); state.data.u.hdAlfred = true; const yes = tkLine(), yesB = hdLine(); state.data.u.hdAlfred = false; return { auto, raw, t0: /fills itself/.test(t0), typed, raws, back, cardio, no, noB, yes, yesB };
  });
  ok('Steps and Cardio trackers fill themselves; a number you type wins, and removing it brings the device back', f.auto > 5000 && f.raw === 0 && f.t0 && f.typed === 12345 && f.raws === 1 && f.back === f.auto && f.cardio.length === 1 && f.cardio[0] === 40, f);
  ok('Alfred gets nothing measured until you say yes', f.no === '' && f.noB === '' && /Steps: /.test(f.yes) && /BODY TODAY/.test(f.yesB) && /slept \dh/.test(f.yesB) && /own normal/.test(f.yesB), f);
  const g = await ev(async () => { openInfirmary(); state._sl = { h: 6, q: 2 }; pickSleep('q', 2); const m = sleepToday(), t = document.getElementById('app').textContent; state._hdTry = 0; await hdSync(false); const still = sleepToday(); hdUseDevice(); const dev = sleepToday(); return { m: m.hours, src: m.src, says: /Ring says/.test(t), still: still.hours, dev: dev.src }; });
  ok('a night you correct stays yours through the next sync, and one tap takes the ring\'s number back', g.m === 6 && !g.src && g.says && g.still === 6 && g.dev === 'u', g);
  V.fail.lowDay = true; const h = await ev(async () => { const r0 = patrolReadiness(); await hdSync(false); state.subpage = null; state.tab = 'gotham'; const cur = currentPlanDay(), tip = hdBody(); render(); return { b0: r0.body, r0: r0.score, b1: patrolReadiness().body, r1: patrolReadiness().score, z: tip.z, chip: [...document.querySelectorAll('.gh-chip')].map((x) => x.textContent).join('|'), coach: document.querySelector('.gh-coach').textContent }; }); V.fail.lowDay = false;
  ok('a bad morning lowers Readiness a little and shows as low, and no weight changes', h.b1 < h.b0 && h.r1 < h.r0 && h.r0 - h.r1 <= 12 && /HRV34low/.test(h.chip) && h.z > 1, h); await shot('home-low');
  V.fail.garminKey = true; V.live.clear(); V.fail.ultra = 429; const i = await ev(async () => { const n = Object.keys(hdAll().d).length; await hdSync(true); const msg = __t(); openDevices(); return { msg, t: __sheet(), same: Object.keys(hdAll().d).length === n }; }); await shot('devices-error'); V.fail.garminKey = false; V.fail.ultra = 0;
  ok('an expired key and a busy server are said in plain words, and every number is still there', /refused the key|slow down/.test(i.msg) && /Garmin refused the key/.test(i.t) && /asks us to slow down/.test(i.t) && i.same, i);
  const j = await ev(() => { hdDisconnect(); const off = hdOn(), n = Object.keys(hdAll().d).length; document.querySelector('.tundo').click(); const pass = hdBridge().pass; hdDisconnect(); const kept = hdPass() === pass; document.querySelector('.tundo').click(); return { off, n, on: hdOn(), kept }; });
  ok('disconnecting keeps the numbers and can be undone', !j.off && j.n > 80 && j.on && j.kept, j);
  void today;
});

const copy = JSON.stringify((await collect({ GARMIN_KEY: 'g-key', ULTRAHUMAN_TOKEN: 'u-token' }, 10, fx.now)).out);
const other = install({ now: fx.now, ultraShape: 'metric_data' }), partner = JSON.stringify((await collect({ ULTRAHUMAN_TOKEN: 'u-token' }, 2, fx.now)).out); void other;
await page('paste', async (ev, shot) => {
  const a = await ev(() => { const k = tkKey(now()), P = (t) => { try { return hdParse(t); } catch (e) { return e.message; } }, one = (t) => P(t)[0][1][k];
    return { da: one('Søvn: 7,4 t\nHRV 58,3\nHvilepuls 51\nSkridt 8.412'), hm: one('sleep 7:24\npulse 49'), sec: one('sleep 26640'), min: one('sleep 444 min'), day: P('2026-01-05\nsleep 8\nhrv 60')[0][1], junk: P('hello there'), wild: P('hrv 9000'), cut: P('{"gains":1,"g":'), alien: P('{"a":1}'), empty: P('  ') }; });
  ok('Shortcut lines work with Danish words and numbers, clock times, minutes and seconds', a.da.sl === 7.4 && a.da.hrv === 58 && a.da.rhr === 51 && a.da.st === 8412 && a.hm.sl === 7.4 && a.sec.sl === 7.4 && a.min.sl === 7.4 && a.day['2026-01-05'].sl === 8, a);
  ok('junk, impossible numbers and half a copy are refused with a reason', [a.junk, a.wild].every((x) => /One per line/.test(x)) && /not complete/.test(a.cut) && /not a copy from/.test(a.alien) && /nothing to paste/.test(a.empty), a);
  const b = await ev((c1, c2) => { const r = hdTake(c1), n = Object.keys(hdAll().d).length, s = sleepToday().src; hdStore(hdBlank()); hdTake(c2); const u = Object.values(hdAll().d).pop().u; hdTake('sleep 7.1'); openHdGuide(); return { r, n, s, u, a: hdAll().d[tkKey(now())].a }; }, copy, partner);
  ok('the Mac copy brings both devices, and Ultrahuman\'s other data shape reads the same', b.r && b.n === 10 && b.s === 'u' && b.u.sl > 6 && b.u.dp === 95 && b.u.rm === 110 && b.u.hrv > 40 && b.u.rhr > 40 && b.u.ss === 84 && b.u.rec === 77 && b.a.sl === 7.1, b); await shot('guide');
  const c = await ev(async () => { closeSheet(); const w = state.data.workouts.length; hdForget(); await new Promise((r) => setTimeout(r, 50)); const btn = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Delete'); btn.click(); await new Promise((r) => setTimeout(r, 100)); return { n: Object.keys(hdAll().d).length, w: state.data.workouts.length === w, sl: state.data.sleepLog.length }; });
  ok('deleting the device numbers asks first and leaves workouts and the sleep log', c.n === 0 && c.w && c.sl > 0, c);
});
srv.close(); V.restore();
const failed = checks.filter((c) => !c.pass);
console.log(JSON.stringify({ passed: checks.length - failed.length, ...(A.v ? { names: checks.map((c) => (c.pass ? 'ok  ' : 'FAIL ') + c.name) } : {}), failed, consoleErrors: errors }, null, 1));
process.exit(failed.length || errors.length ? 1 : 0);
