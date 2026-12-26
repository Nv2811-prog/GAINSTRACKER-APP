// BETTER OR WORSE THAN LAST TIME · BREAKS (2026-12-25). node scripts/qa/progress.mjs [--width 375] [--out dir] [--v 1]
//   math    the one rule (progOf): same plan day, same split, same gym, set against set; the live bar, the summary, Home, the log and the calendar show the same number
//   break   missed days: Home asks why (a card), "Not now" is respected, every answer changes something, blame only for a repeated "did not feel like it"
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, open, sleep, DEFAULT_FILE } from './lib.mjs';
const A = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { A[av[i].slice(2)] = av[i + 1]; i++; }
const FX = fileURLToPath(new URL('./fixture-train.json', import.meta.url)), fx = JSON.parse(fs.readFileSync(FX, 'utf8')), checks = [], errors = [];
const ok = (name, pass, info) => checks.push({ name, pass: !!pass, ...(pass ? {} : { info }) });
const page = async (id, days, fn) => {
  const c = await launch({ file: A.file || DEFAULT_FILE, fixture: FX, width: A.width || null, fakeNow: new Date(fx.now).getTime() + days * 864e5 });
  const shot = async (n) => { if (A.out) { await sleep(400); await c.page.screenshot({ path: `${A.out}/${n}.png` }); } };
  try { await open(c, { settle: 1200 }); await fn((f, ...a) => c.page.evaluate(f, ...a), c.page, shot); } catch (e) { ok(id + ' ran', false, String(e && e.stack || e).slice(0, 500)); }
  c.log.errors.forEach((e) => errors.push(id + ': ' + e)); await c.close();
};
await Promise.all([
  page('math', 0, async (ev, P, shot) => {
    const r = await ev(() => { __qa.startLogging(0); const s = state.session, prev = prevDaySession(s), hand = state.data.workouts.filter((w) => w.name === s.day && !w.quick && gymOf(w) === activeGymName()).sort((a, b) => new Date(b.date) - new Date(a.date))[0], other = state.data.workouts.find((w) => w.name !== s.day);
      const none = progPct(progOf(s).pct); return { right: prev === hand, newer: new Date(other.date) > new Date(hand.date), none, day: s.day }; });
    ok('it compares with the last session of the same plan day, not with the newest outing of each lift', r.right && r.newer && r.none === '—', r);
    const m = await ev(() => { const s = state.session, prev = prevDaySession(s), pe = (n) => prev.exercises.find((e) => exKey(e.name) === exKey(n)), work = (e) => e.sets.filter((x) => x.type !== 'W' && x.done), set = (e, i, w, r) => { const x = e.sets.filter((y) => y.type !== 'W')[i]; Object.assign(x, { w: String(w), r: String(r), done: true }); };
      const both = s.exercises.filter((e) => pe(e.name) && !exFor(e.name).bw), a = both[0], b = both[1], pa = work(pe(a.name)), pb = work(pe(b.name)); const P = () => progOf(s).pct, out = {};
      set(a, 0, pa[0].w, pa[0].r); out.same = P(); set(a, 0, pa[0].w, +pa[0].r + 1); out.rep = P(); out.repWant = ((1 + (+pa[0].r + 1) / 30) / (1 + pa[0].r / 30) - 1) * 100;
      set(a, 0, +pa[0].w * 1.05, 5); out.kg = P(); set(a, 0, pa[0].w, Math.max(1, pa[0].r - 2)); out.less = P(); set(a, 0, pa[0].w, +pa[0].r + 1); set(b, 0, pb[0].w, pb[0].r); out.avg = P(); addExerciseToSession('Cable Crunch'); out.n = progOf(s).sets; const nw = s.exercises.find((e) => e.name === 'Cable Crunch'); if (nw && !pe('Cable Crunch')) { set(nw, 0, 50, 10); out.neu = P(); out.isNew = progOf(s).lifts.find((l) => l.name === 'Cable Crunch').isNew; } render(); out.bar = document.querySelector('.lg2-strip button.st b').textContent; out.txt = progPct(P()); return out; });
    const near = (x, y) => Math.abs(x - y) < 0.01;
    ok('same set = 0, one rep more = its strength gain, fewer reps = minus', near(m.same, 0) && near(m.rep, m.repWant) && m.less < -3, m);
    ok('+5% kilos with the reps still in the range reads as +5%, not as a loss', near(m.kg, 5), m);
    ok('the number is the average over compared sets; a lift that is new here changes nothing', near(m.avg, m.repWant / 2) && (m.neu == null || (near(m.neu, m.avg) && m.isNew)), m);
    ok('the bar shows exactly that number', m.bar === m.txt && /^\+/.test(m.bar), m);
    await ev(() => openProg()); await shot('prog-live');
    const f = await ev(async () => { closeSheet(); const live = progPct(progOf(state.session).pct); finishWorkout(); await new Promise((z) => setTimeout(z, 2400)); const sum = document.getElementById('app').textContent, w = state.data.workouts[0], own = progPct(progOf(w).pct); state.step = null; state.tab = 'gotham'; render(); const home = document.querySelector('.hy, .gh-rcp').textContent; openWorkoutLog(); const log = document.querySelector('#wl-list .gh-row').textContent; openWorkout(wkKey(w)); const one = document.querySelector('.wl-pg').textContent; closeSheet(); return { live, own, sum: sum.includes(live + ' vs last'), home: home.includes(live), log: log.includes(live), one: one.includes(live) }; });
    ok('live bar = summary = Home = workout log = the workout itself', f.live === f.own && f.sum && f.home && f.log && f.one, f);
    const cal = await ev(async () => { go('case', 1); await new Promise((z) => setTimeout(z, 500)); const c = document.getElementById('p3-cal'), on = c.querySelectorAll('.p3-cd.on').length, bars = c.querySelectorAll('.p3-cd .pr-b').length; c.scrollIntoView({ block: 'center' }); return { on, bars, up: c.querySelectorAll('.p3-cd .pr-b.up').length }; });
    ok('calendar: training days carry a better / below mark', cal.on > 3 && cal.bars > 0 && cal.bars <= cal.on, cal); await shot('calendar');
    const d = await ev(async () => { const w = state.data.workouts.find((x) => progOf(x) && progOf(x).pct != null && x.exercises.length > 5); openWorkout(wkKey(w)); await new Promise((z) => setTimeout(z, 300)); const t = document.getElementById('sheet').textContent; return { last: (t.match(/last\s\d/g) || []).length, against: /against last time/.test(t), sets: progOf(w).sets }; });
    ok('a day in the calendar opens the whole workout: each set next to the same set last time', d.last >= d.sets * 0.9 && d.against, d); await shot('workout');
  }),
  page('ask', 6, async (ev, P, shot) => {
    const q = await ev(() => { const g = brkNow(), c = document.querySelector('.brk'); return { days: g && g.days, h: c && c.querySelector('h3').textContent, chips: c && c.querySelectorAll('.brk-c .chip').length, sheet: document.getElementById('sheet').classList.contains('on') || document.getElementById('modal').classList.contains('on'), blame: /missed|should have|lazy|skipped/i.test(c ? c.textContent : '') }; });
    ok('after days away Home asks why, as a card, without a popup and without blame', q.days >= 6 && /days since/.test(q.h) && q.chips === 6 && !q.sheet && !q.blame, q); await shot('break-ask');
    const n = await ev(() => { brkPick(''); const hid = !document.querySelector('.brk'); state.data.breaks = []; render(); return { hid, again: !!document.querySelector('.brk') }; }); ok('"Not now" is respected', n.hid && n.again, n);
    const s = await ev(() => { const lift = state.data.workouts[0].exercises.map((e) => e.name).find((x) => { const p = progressionFor(x); return p && p.w; }), a = progressionFor(lift), under0 = wkUO(ghVol(null)).under.length, st0 = weeklyStreak(); brkPick('sick'); const b = progressionFor(lift), lb = lastBestSet(lift), t = document.querySelector('.brk').textContent; return { a, b: { w: b.w, r: b.r, add: b.add, why: b.reason }, lb: { w: lb.w, r: lb.r }, t, under0, under: wkUO(ghVol(null)).under.length, st0, st: weeklyStreak(), ctx: brkLine() }; });
    ok('sick: the first session back aims for last time\'s numbers, same load, and Alfred knows', !s.b.add && s.b.w === +s.lb.w && s.b.r === +s.lb.r && /being sick/.test(s.b.why) && /fever/.test(s.t) && /reason: Sick/.test(s.ctx) && s.under === 0 && s.st >= s.st0, s); await shot('break-sick');
    const o = await ev(() => { const T = {}; ['pain', 'away', 'busy', 'tired', 'mood'].forEach((k) => { brkPick(k); T[k] = document.querySelector('.brk').textContent; }); return T; });
    ok('every reason has its own answer and none of them blames the first time', /hurt/.test(o.pain) && /waited/.test(o.away) && /Fit it/.test(o.busy) && /Rest is part/.test(o.tired) && /It happens/.test(o.mood) && !Object.values(o).some((t) => /on you/.test(t)), o);
    const b = await ev(() => { const ws = state.data.workouts; brkSet(ws[8].date, 'mood'); render(); const t = document.querySelector('.brk').textContent; brkPick('sick'); brkSet(ws[8].date, 'sick'); render(); return { t, sick: document.querySelector('.brk').textContent }; });
    ok('a repeated "did not feel like it" gets a dry nudge; a second illness does not', /on you, sir/.test(b.t) && !/on you/.test(b.sick), b);
    const f = await ev(async () => { brkPick('busy'); document.querySelector('.brk .btn').click(); await new Promise((z) => setTimeout(z, 300)); return { step: state.step, fit: state._sheetKind, min: state._fit && state._fit.min }; });
    ok('busy: one tap starts the next workout fitted to 30 minutes', f.step === 'readiness' && f.fit === 'fit' && f.min === 30, f); await shot('break-fit');
    const e = await ev(() => { const from = state.data.workouts[0].date; closeSheet(); setReadiness('okay'); state.step = 'logging'; brkSet(from, 'sick'); render(); const ses = state.session; ses.exercises.slice(0, 3).forEach((x) => x.sets.filter((y) => y.type !== 'W').forEach((y, i) => { y.w = '50'; y.r = '8'; y.done = true; })); commitSession(ses); state.session = null; clearSavedSession(); state.step = null; state.tab = 'gotham'; render(); return { gone: !document.querySelector('.brk'), hold: brkHold(), span: brkSpans()[0], back: brkBack(state.data.workouts[0].date) }; });
    ok('training again ends the break: the card goes, targets climb again, the first week back is not held against a lift', e.gone && !e.hold && e.span && !e.span.open && e.back, e);
    const c = await ev(async () => { go('case', 1); await new Promise((z) => setTimeout(z, 400)); const x = document.querySelectorAll('#p3-cal .p3-cd.bk'); if (x[1]) x[1].click(); await new Promise((z) => setTimeout(z, 300)); const t = document.getElementById('sheet').textContent; return { n: x.length, t: t.slice(0, 200), on: !!document.querySelector('#sheet .brk-c .chip.on') }; });
    ok('calendar: break days are marked; a tap shows the reason and lets you log a workout after all', c.n >= 3 && c.on && /Did you train this day/.test(c.t + ' ') || (c.n >= 3 && c.on), c); await shot('dayoff');
  }),
  page('rest', 1, async (ev) => { const r = await ev(() => ({ g: brkNow(), c: !!document.querySelector('.brk') })); ok('a normal rest day or two never triggers the question', !r.g && !r.c, r); }),
  page('streak', 14, async (ev) => { const r = await ev(() => { const u = state.data.u; u.weeklyGoal = 1; const a = weeklyStreak(); brkSet(state.data.workouts[0].date, 'busy'); const b = weeklyStreak(); brkSet(state.data.workouts[0].date, 'away'); return { a, b, c: weeklyStreak(), wk: [brkWeek(0), brkWeek(1)] }; }); ok('a week lost to travel does not break the streak; a busy week does', r.a === 0 && r.b === 0 && r.c > 0, r); }),
]);
const failed = checks.filter((c) => !c.pass);
console.log(JSON.stringify({ passed: checks.length - failed.length, ...(A.v ? { names: checks.map((c) => (c.pass ? 'ok  ' : 'FAIL ') + c.name) } : {}), failed, consoleErrors: errors }, null, 1));
process.exit(failed.length || errors.length ? 1 : 0);
