// EXERCISE BROWSER + LIFT SETTINGS (2026-12-25). node scripts/qa/lifts.mjs [--width 375] [--out dir] [--v 1]
//   swap     every lift for the muscle, part / equipment / assist / order filters, "Just tonight" keeps the plan, Undo
//   picker   the same filters when adding a lift, favourites first, Recent
//   prefs    weight step, rep range, rest, warm-ups, pinned note: stored per lift and used by the suggestion, the ± buttons, the timer and the plan
import { fileURLToPath } from 'node:url';
import { launch, open, sleep, DEFAULT_FILE } from './lib.mjs';
const A = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { A[av[i].slice(2)] = av[i + 1]; i++; }
const FX = fileURLToPath(new URL('./fixture-train.json', import.meta.url)), checks = [], errors = [];
const ok = (name, pass, info) => checks.push({ name, pass: !!pass, ...(pass ? {} : { info }) });
const page = async (id, fn) => {
  const c = await launch({ file: A.file || DEFAULT_FILE, fixture: FX, width: A.width || null });
  const shot = async (n) => { if (A.out) { await sleep(350); await c.page.screenshot({ path: `${A.out}/${n}.png` }); } };
  try { await open(c, { settle: 1200 }); await fn((f, ...a) => c.page.evaluate(f, ...a), c.page, shot); } catch (e) { ok(id + ' ran', false, String(e && e.stack || e).slice(0, 500)); }
  c.log.errors.forEach((e) => errors.push(id + ': ' + e)); await c.close();
};
const swap = async (ev, P, shot) => {
  const r = await ev(() => { __qa.startLogging(0); const n = state.session.exercises[0].name; openSwap(0); const m = exFor(n).p[0], all = EXDB.filter((e) => e.n !== n && e.p.includes(m) && exBrandShown(e, '') && !state.session.exercises.some((x) => x.name === e.n));
    const names = () => [...document.querySelectorAll('#swap-list .px-n')].map((e) => e.textContent); const shown = names(); return { n, m, want: all.length, shown: shown.length, why: document.querySelector('#swap-list .px-w')?.textContent || '', over: document.documentElement.scrollWidth }; });
  ok('swap lists every lift for the same muscle, with the reason it fits', r.shown === r.want && r.shown > 5 && r.why.length > 3, r); await shot('swap');
  const f = await ev(() => { const N = () => [...document.querySelectorAll('#swap-list .px-n')].map((e) => e.textContent), all = N().length, m = state._swapPrim, pt = SUBG[m][0][0]; xfSet('part', pt); const a = N(), okA = a.every((n) => exSub(exFor(n), m).includes(pt)); xfSet('part', pt);
    const eq = GYM_EQUIP.map((x) => x[0]).find((k) => EXDB.some((e) => e.eq === k && e.p.includes(m))); xfSet('eq', eq); const b = N(), okB = b.every((n) => exFor(n).eq === eq); xfSet('eq', eq); const back = N().length; [...document.querySelectorAll('.px-sort .chip')][0]?.click(); const wide = N().length;
    xfSet('sort', 'az'); const z = N(); const az = z.join() === z.slice().sort((x, y) => x.localeCompare(y)).join(); return { all, a: a.length, okA, b: b.length, okB, back, wide, az }; });
  ok('muscle part, equipment, "that assist" and A–Z all work on the list', f.okA && f.a && f.a < f.all && f.okB && f.b && f.back === f.all && f.wide > f.all && f.az, f);
  const t = await ev(async () => { const sp = state.data.splits.find((s) => s.id === state.session.srcSplit), day = sp.days[state.session.srcDay], plan = day.exercises.join(), from = state.session.exercises[0].name; openSwap(0); [...document.querySelectorAll('.px-scope .chip')][1].click(); const to = document.querySelector('#swap-list .px-n').textContent; document.querySelector('#swap-list .px-add').click(); await new Promise((z) => setTimeout(z, 400));
    const a = { now: state.session.exercises[0].name, same: day.exercises.join() === plan, ask: state._sheetKind === 'swapscope' && document.getElementById('sheet').classList.contains('on') }; addExerciseToSession('Cable Crunch'); const b = day.exercises.includes(from) && !day.exercises.includes(to); return { from, to, ...a, b }; });
  ok('"Just tonight" swaps the session only; the plan keeps the old lift, also after later edits', t.now === t.to && t.same && !t.ask && t.b, t);
  const u = await ev(() => { __qa.clear(); state.session = null; startWorkout(state.data.activeSplitId, 0); const from = state.session.exercises[0].name, to = EXDB.find((e) => e.p.includes(exFor(from).p[0]) && !state.session.exercises.some((x) => x.name === e.n)).n; swapExercise(0, to, 'tonight'); document.querySelector('#toast button, .toast button')?.click(); return { from, now: state.session.exercises[0].name, x: state.session.exercises[0]._extra, g: (state.session._gone || []).length }; });
  ok('Undo puts the old lift and its plan slot back', u.from === u.now && !u.x && !u.g, u);
};
const picker = async (ev, P, shot) => {
  const r = await ev(() => { const N = () => [...document.querySelectorAll('#ex-list .px-n')].map((e) => e.textContent); openPicker(); pickMuscle('back'); const all = N(), fav = all[all.length - 1]; xfFav(fav); const first = N().slice(0, 1)[0]; xfSet('only', 'fav'); const f = N(); xfSet('only', 'fav'); pickMuscle('all'); xfSet('only', 'recent'); const rec = N(), use = xfUse(); xfSet('only', 'recent');
    return { fav, first, f, rec: rec.length, okRec: rec.every((n) => use.has(exKey(n))), desc: rec.every((n, i) => !i || use.get(exKey(rec[i - 1])).t >= use.get(exKey(n)).t), stored: liftPref(fav).fav }; });
  ok('a star puts a lift first and in Favourites', r.stored === 1 && r.first === r.fav && r.f.join() === r.fav, r);
  ok('Recent lists the lifts done here lately, newest first', r.rec > 3 && r.okRec && r.desc, r);
  await ev(() => pickMuscle('chest')); await shot('picker');
  const c = await ev(async () => { let got = ''; openPicker(false, { cb: (n) => { got = n; }, back: () => {}, muscle: 'biceps' }); const m = document.querySelector('#ex-musc .on').dataset.m; document.querySelector('#ex-list .px-add').click(); await new Promise((z) => setTimeout(z, 100)); return { m, got, p: exFor(got).p }; });
  ok('a picker opened for a muscle starts there and hands the lift back', c.m === 'biceps' && c.p.includes('biceps'), c);
};
const prefs = async (ev, P, shot) => {
  const r = await ev(() => { __qa.startLogging(0); const e = state.session.exercises[0], n = e.name; e.plan = { s: 3, r: '5–8' }; const old58 = progressionFrom(n, { w: 60, r: 8 }).w; e.plan = { s: 3, r: '5–10' }; const base = progressionFrom(n, { w: 60, r: 10 }, 0);
    setLiftPref(n, { step: 1.25 }); const st = progressionFrom(n, { w: 60, r: 10 }, 0); setLiftPref(n, { rest: 210 }); const rest = lgRestSecs(e, { type: 'NRM' }), rx = lgRx(n).tgt; openLiftPrefs(n); return { n, old58, base: base && base.w, st: st && st.w, rest, rx }; });
  ok('the weight step you choose is the weight that is added; an old 5–8 plan still waits for 10', r.base === 65 && r.old58 === 60 && r.st === 61.25, r);
  ok('the rest you choose runs the timer', r.rest === 210 && r.rx === 210, r); await shot('prefs');
  const p = await ev(() => { const n = state._lp.n, sp = state.data.splits.find((s) => s.id === state.data.activeSplitId), had = splitDaysWith(sp, n).map(({ d }) => ghSetsOf(d, n)); lpReps('4–6'); const days = splitDaysWith(sp, n), all = days.every(({ d }) => d.plan[n].r === '4–6'), sets = days.map(({ d }) => ghSetsOf(d, n)).join() === had.join(); const up = progressionFrom(n, { w: 100, r: 6 }, 0), no = progressionFrom(n, { w: 100, r: 5 }, 0), top = repTop(n); lpReps('5–10'); const keep = progressionFrom(n, { w: 100, r: 9 }, 0), go = progressionFrom(n, { w: 100, r: 10 }, 0); return { days: days.length, all, sets, up, no, top, keep, go }; });
  ok('a rep range goes to every plan day with the lift and keeps its sets', p.days > 0 && p.all && p.sets, p);
  ok('a 4–6 lift adds weight at 6 and restarts at 4; 5–10 still waits for 10', p.top === 6 && p.up.w > 100 && p.up.r === 4 && p.no.w === 100 && p.keep.w === 100 && p.go.w > 100, p);
  const q = await ev(() => { const n = state._lp.n; lpWarm(2); lpPin('Seat 4, elbows low'); lpSet('fav', 1); const w = warmCountOf(n); lpBack(); const card = document.querySelector('.lg2-hero')?.textContent || ''; const nud = [...document.querySelectorAll('.lg2-hero button')].map((b) => b.getAttribute('aria-label') || b.textContent).join('|'); const j = JSON.parse(localStorage.gt_data); return { w, pin: card.includes('Seat 4, elbows low'), nud: /1\.25/.test(nud + card), stored: j.liftPrefs[exKey(n)] }; });
  ok('warm-ups, pinned note and step show on the workout card and are saved', q.w === 2 && q.pin && q.nud && q.stored.pin && q.stored.fav === 1, q); await shot('pinned');
  const z = await ev(() => { const n = state.session.exercises[0].name; ['step', 'rest', 'r', 'fav', 'pin'].forEach((k) => setLiftPref(n, { [k]: null })); return { left: Object.keys(state.data.liftPrefs), f: [fmtKg(61.25), fmtKg(72.5), fmtKg(33.333), fmtKg(80)], rr: [repRange('4-6'), repRange('8 to 12'), repRange('9-3'), repRange('x')] }; });
  ok('back on automatic nothing is left behind; quarter kilos print exactly', !z.left.length && z.f.join() === '61.25,72.5,33.3,80' && z.rr.join() === '4–6,8–12,,', z);
  const d = await ev(async () => { const n = state.session.exercises[0].name; lgExMenu(0); const menu = [...document.querySelectorAll('#sheet button, #sheet [role=button]')].find((b) => /Lift settings/.test(b.textContent)); menu.click(); await new Promise((r) => setTimeout(r, 200)); const a = state._sheetKind === 'lp' && state._lp.n === n; closeSheet(); openExDetail(n); await new Promise((r) => setTimeout(r, 200)); const row = [...document.querySelectorAll('#sheet .gh-row, #sheet button')].find((b) => /Lift settings/.test(b.textContent)); row.click(); await new Promise((r) => setTimeout(r, 200)); const b = state._sheetKind === 'lp'; lpBack(); return { a, b, back: /Lift settings/.test(document.getElementById('sheet').textContent) }; });
  ok('the settings open from the lift menu and from the lift page, and go back there', d.a && d.b && d.back, d);
};
await Promise.all([page('swap', swap), page('picker', picker), page('prefs', prefs)]);
const failed = checks.filter((c) => !c.pass);
console.log(JSON.stringify({ passed: checks.length - failed.length, ...(A.v ? { names: checks.map((c) => (c.pass ? 'ok  ' : 'FAIL ') + c.name) } : {}), failed, consoleErrors: errors }, null, 1));
process.exit(failed.length || errors.length ? 1 : 0);
