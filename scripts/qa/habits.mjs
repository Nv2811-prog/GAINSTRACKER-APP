// HABITS, WHAT AFFECTS YOU, THE MONTH AND YEAR REVIEW, CHARTS UNDER A FINGER. node scripts/qa/habits.mjs [--width 375] [--out dir] [--v 1]
import { fileURLToPath } from 'node:url';
import { launch, open, sleep, DEFAULT_FILE } from './lib.mjs';
const A = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { A[av[i].slice(2)] = av[i + 1]; i++; }
const FX = fileURLToPath(new URL('./fixture-train.json', import.meta.url)), checks = [], errors = [];
const ok = (name, pass, info) => checks.push({ name, pass: !!pass, ...(pass ? {} : { info }) });
const page = async (id, fn) => {
  const c = await launch({ file: A.file || DEFAULT_FILE, fixture: FX, width: A.width || null });
  const shot = async (n) => { if (A.out) { await sleep(450); await c.page.screenshot({ path: `${A.out}/${n}.png` }); } };
  try { await open(c, { settle: 1000 }); await c.page.evaluate(() => { window.__sheet = () => document.getElementById('sheet').textContent; window.__app = () => document.getElementById('app').textContent; }); await fn((f, ...a) => c.page.evaluate(f, ...a), shot, c.page); } catch (e) { ok(id + ' ran', false, String(e && e.stack || e).slice(0, 500)); }
  c.log.errors.forEach((e) => errors.push(id + ': ' + e)); await c.close();
};
await Promise.all([
  page('habits', async (ev, shot) => {
    const a = await ev(() => { const none = document.querySelector('.ci'); hbAdd('Alcohol'); hbAdd('Sauna'); hbAdd('alcohol'); hbAdd('  '); hbAdd('<b>Tea</b>'); const n = hbAll().length; closeSheet(); state.tab = 'gotham'; render(); const c = document.querySelector('.ci'); return { none: !none, n, chips: [...c.querySelectorAll('.chip')].map((x) => x.textContent), html: !!c.querySelector('.chip b'), btn: c.querySelector('.btn').textContent }; });
    ok('no habits, no card; two taps add some, never twice; Home then asks about yesterday', a.none && a.n === 3 && a.chips.join() === 'Alcohol,Sauna,<b>Tea</b>' && !a.html && a.btn === 'None of these', a);
    await shot('home-habits');
    const b = await ev(() => { const k = tkKey(now() - 864e5), [al, sa] = hbAll().map((t) => t.id); document.querySelector('.ci .chip').click(); const lab = document.querySelector('.ci .btn').textContent; document.querySelector('.ci .btn').click(); const v = [tkRaw(al)[k], tkRaw(sa)[k]], gone = !document.querySelector('.ci'); document.querySelector('.tundo').click(); const back = !!document.querySelector('.ci') && tkRaw(al)[k] == null; document.querySelector('.ci .btn').click(); return { lab, v, gone, back, done: !document.querySelector('.ci') }; });
    ok('tap what fits and save: that is yes, the rest no; the card goes away and it can be undone', b.lab === 'Save' && b.v.join() === '1,0' && b.gone && b.back && b.done, b);
    const c = await ev(() => {
      const id = hbAll()[0].id, log = {}, h = {}, sl = [], day = (n) => tkKey(now() - n * 864e5), noise = (n) => ((n * 7919) % 11) - 5; state.data.trackLog = { [id]: log };
      const few = impOf(tkOf(id)).every((x) => x.d == null);
      for (let n = 1; n <= 40; n++) { const yes = n % 3 === 0; log[day(n)] = yes ? 1 : 0; h[day(n - 1)] = { u: { sl: 7 + noise(n) / 20, hrv: 60 + noise(n) - (yes ? 14 : 0), rhr: 50 + noise(n + 3) / 5 } }; sl.push({ date: new Date(tkT(day(n - 1))).toISOString(), hours: 7 + noise(n) / 20 }); }
      state.data.sleepLog = sl; hdStore({ ...hdBlank(), d: h }); const r = Object.fromEntries(impOf(tkOf(id)).map((x) => [x.o[0], x])); openTracker(id); const t = __sheet(); hbSet(1); const v1 = tkRaw(id)[tkKey(now())]; hbSet(1); const v2 = tkRaw(id)[tkKey(now())]; openImpacts(); return { few, hrv: r.hrv, rhr: r.rhr, sl: r.sl, t, v1, v2, all: __sheet() };
    });
    ok('too few days says so', c.few);
    ok('a real effect the morning after is found with its size; pure noise is called no clear difference', c.hrv.sure && c.hrv.d < -10 && c.hrv.d > -18 && !c.rhr.sure && !c.sl.sure && /−1\d ms/.test(c.t) && /No clear difference/.test(c.t), c);
    ok('today can be answered and taken back; the overview holds sleep and every habit, with a caution', c.v1 === 1 && c.v2 == null && /After 7 hours/.test(c.all) && /Alcohol/.test(c.all) && /not proof/.test(c.all), c); await shot('impacts');
    await ev(() => openTracker(hbAll()[0].id)); await shot('habit');
    const d = await ev(() => { const id = hbAll()[0].id, n = tkDays(id).length; tkRemove(id); const gone = hbAll().length; document.querySelector('.tundo').click(); state.tab = 'case'; render(); p3Open('track'); return { gone, n, back: tkDays(id).length, row: /Yes on \d+ of \d+ answered days/.test(document.getElementById('sheet').textContent), line: tkLine() }; });
    ok('a habit can be removed and brought back with every answer; Alfred reads it as yes on so many days', d.gone === 2 && d.back === d.n && d.row && /Alcohol: yes on \d+ of \d+/.test(d.line), d);
  }),
  page('review', async (ev, shot, pg) => {
    const a = await ev(() => { openReview('m'); const t = __sheet(), d = new Date(now()), ws = state.data.workouts.filter((w) => new Date(w.date).getMonth() === d.getMonth() && new Date(w.date).getFullYear() === d.getFullYear()); return { t, n: ws.length, shown: +document.querySelector('.rv .bd-now .num').textContent, bars: [...document.querySelectorAll('.rv-b b')].reduce((s, x) => s + (+x.textContent || 0), 0), sets: ws.reduce((s, w) => s + wlSets(w), 0), later: document.querySelectorAll('.rv .nv button')[1].disabled }; });
    ok('the month: sessions, weeks, gains, muscles and facts, and the counts add up', a.n === a.shown && a.bars === a.n && /October 2026/.test(a.t) && /at this point/.test(a.t) && /Strongest gains/.test(a.t) && /Where the sets went/.test(a.t) && a.later && a.t.includes(a.sets + 'Sets'), { ...a, t: a.t.slice(0, 400) }); await shot('review-month');
    const b = await ev(() => { const g = rvGains(rvIn(state.data.workouts, rvSpan('m', 0)), rvSpan('m', 0))[0], rows = exerciseRows(g.name, g.gym), s = rvSpan('m', 0)[0].getTime(), inP = rows.filter((r) => new Date(r.date).getTime() >= s), was = rows.filter((r) => new Date(r.date).getTime() < s); return { g, best: Math.max(...inP.map((r) => r.e1rm)), base: was.length ? Math.max(...was.map((r) => r.e1rm)) : inP[0].e1rm }; });
    ok('a gain is the best of the period against the best before it, in the same gym', b.g.best === b.best && b.g.base === b.base && b.g.pct > 0, b);
    const c = await ev(() => { rvGo('m', -1); const p = document.querySelector('.rv-h h3').textContent; rvKind('y'); const t = __sheet(), n = +document.querySelector('.rv .bd-now .num').textContent, all = state.data.workouts.filter((w) => new Date(w.date).getFullYear() === new Date(now()).getFullYear()).length, btn = [...document.querySelectorAll('.rv-b button')].pop(); const lab = btn.getAttribute('aria-label'); return { p, n, all, t: t.slice(0, 200), lab }; }); await shot('review-year');
    ok('one month back, then the whole year with every workout in it', c.p === 'September 2026' && c.n === c.all && /2026/.test(c.t), c);
    const d = await ev(() => { [...document.querySelectorAll('.rv-b button')].pop().click(); const m = document.querySelector('.rv-h h3').textContent; rvGo('y', -1); const empty = __sheet(); return { m, empty }; });
    ok('a month bar opens that month; an empty year says so', d.m === 'October 2026' && /No workouts in 2025/.test(d.empty), d);
    const e = await ev(() => { closeSheet(); state.data.bwLog = [80, 81, 82].map((kg, i) => ({ kg, date: new Date(now() - (2 - i) * 7 * 864e5).toISOString() })); state.tab = 'suit'; render(); p3Open('body'); const s = document.querySelector('svg.bd-w[data-scrub]'); return { s: !!s, n: document.querySelectorAll('svg[data-scrub]').length }; }); await sleep(500); await ev(() => document.querySelector('svg.bd-w[data-scrub]').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(200);
    const f = await ev(() => { const s = document.querySelector('svg.bd-w[data-scrub]'), b = s.getBoundingClientRect(); return { x: b.right - 12, y: b.top + 40 }; }); await pg.mouse.move(f.x, f.y); await pg.mouse.down(); const l = await ev(() => (document.querySelector('.scr text') || {}).textContent); await pg.mouse.up();
    ok('the bodyweight chart answers a finger too', /^82\.0 kg · this week$/.test(l) && e.n >= 1, { l, e });
  }),
  page('swipe', async (ev, shot, pg) => {
    await ev(() => { __qa.startLogging(1); scrollTo(0, 0); }); await sleep(700);
    const at = () => ev(() => ({ i: activeExIdx(), n: state.session.exercises.length })), box = (sel) => ev((q) => { const b = document.querySelector(q).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, sel);
    const swipe = async (from, dx, dy = 0) => { await pg.touchscreen.touchStart(from.x, from.y); for (const k of [.4, .8, 1]) await pg.touchscreen.touchMove(from.x + dx * k, from.y + dy * k); await pg.touchscreen.touchEnd(); await sleep(350); };
    const s0 = await at(); await swipe(await box('.lg2-xh h2'), -140); const s1 = await at(); await swipe(await box('.lg2-xh h2'), 140); const s2 = await at(); await swipe(await box('.lg2-xh h2'), -40); const s3 = await at(); await swipe(await box('.lg2-xh h2'), -120, 90); const s4 = await at(); await swipe(await box('.lg2-hero input'), -140); const s5 = await at();
    const sheet = await ev(() => document.getElementById('sheet').classList.contains('on'));
    ok('swipe left for the next lift, right for the one before; short, slanted and number-field moves do nothing and nothing opens', s1.i === s0.i + 1 && s2.i === s0.i && s3.i === s0.i && s4.i === s0.i && s5.i === s0.i && !sheet, { s0, s1, s2, s3, s4, s5, sheet });
    const e = await ev(() => { state.session.exercises[1]._skip = 'x'; focusEx(0); document.activeElement.blur(); scrollTo({ top: 0, behavior: 'instant' }); return state.session.exercises.length; }); await sleep(300); await swipe(await box('.lg2-xh h2'), -140); const s6 = await at(); await ev((n) => focusEx(n - 1), e); await sleep(300); await swipe(await box('.lg2-xh h2'), -140); const s7 = await at();
    ok('a skipped lift is passed over and the last lift is the end', s6.i === 2 && s7.i === e - 1, { s6, s7, e });
  }),
]);
const failed = checks.filter((c) => !c.pass);
console.log(JSON.stringify({ passed: checks.length - failed.length, ...(A.v ? { names: checks.map((c) => (c.pass ? 'ok  ' : 'FAIL ') + c.name) } : {}), failed, consoleErrors: errors }, null, 1));
process.exit(failed.length || errors.length ? 1 : 0);
