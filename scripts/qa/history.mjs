import { fileURLToPath } from 'node:url';
// WORKOUT LOG (GP:LOG): open any logged workout, edit sets / lifts / date / gym, delete, repeat, add to plan; records, volume, muscles and totals follow; Undo is exact.
// node scripts/qa/history.mjs [--v 1] [--width 375] [--out dir]
import fs from 'node:fs';
import path from 'node:path';
import { launch, open, sleep, DEFAULT_FILE } from './lib.mjs';
const A = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { A[av[i].slice(2)] = av[i + 1]; i++; }
const ctx = await launch({ file: A.file || DEFAULT_FILE, fixture: fileURLToPath(new URL('./fixture-train.json', import.meta.url)), width: A.width || null });
const P = ctx.page, checks = [], ok = (name, pass, info) => checks.push({ name, pass: !!pass, ...(pass ? {} : { info }) }), ev = (f, ...a) => P.evaluate(f, ...a);
if (A.out) fs.mkdirSync(A.out, { recursive: true });
const shot = (n) => (A.out ? sleep(350).then(() => P.screenshot({ path: path.join(A.out, n + '.png') })) : null);
const wide = () => ev(() => { const s = document.getElementById('sheet'); return s.scrollWidth <= s.clientWidth + 1; });
const undo = () => ev(() => { const u = document.querySelector('#toast .tundo'); if (u) u.click(); return !!u; });
try {
  await open(ctx, { settle: 1400 });
  const CP = 'Plate-Loaded Chest Press';
  /* one real workout from today, through the app's own Finish, holding a record */
  const made = await ev((CP) => { __qa.startLogging(0); const ses = state.session, e = ses.exercises.find((x) => x.name === CP); e.sets = [{ w: '40', r: '12', type: 'W', done: true }, { w: '150', r: '8', type: 'NRM', done: true, rpe: '1', pr: 'e1rm' }, { w: '140', r: '8', type: 'F', done: true }]; ses.exercises = [e]; window.__before = { pr: JSON.stringify(state.data.prs[CP]), vol: state.data.u.totalVolume, n: state.data.workouts.length, chest: state.data.muscleVol.chest, xp: state.data.u.xp, tw: state.data.u.totalWorkouts }; finishWorkout(); __qa.clear(); state.step = null; go('case'); const w = state.data.workouts[0]; return { k: wkKey(w), prs: w.prs, orm: state.data.prs[CP].orm }; }, CP);
  ok('a finished workout holds its record', made.prs.includes(CP) && Math.abs(made.orm - 190) < 0.1, made);
  await ev((k) => { save(); window.__snap = localStorage.gt_data; openWorkout(k); }, made.k); await sleep(200);
  const v = await ev(() => { const s = document.getElementById('sheet'); return { sets: s.querySelectorAll('.wl-s').length, warm: s.querySelector('.wl-s.w b').textContent, one: s.querySelector('.wl-s:not(.w)').textContent, crown: !!s.querySelector('.wl-s .gi') }; });
  ok('the sheet shows every set: warm-up, kilos × reps, RIR and the crown', v.sets === 3 && /40 kg × 12/.test(v.warm) && /150 kg × 8/.test(v.one) && /RIR 1/.test(v.one) && v.crown, v);
  await shot('view'); ok('view fits the screen', await wide());
  /* edit: 150 was a typo for 100 */
  await ev(() => wlEdit()); await sleep(200); await shot('edit'); ok('edit fits the screen', await wide());
  const e1 = await ev((CP) => { const s = document.getElementById('sheet'), rows = s.querySelectorAll('.wl-e'), w = rows[1].querySelector('input'); w.value = '100,5'; w.dispatchEvent(new Event('input')); const w2 = rows[2].querySelector('input'); w2.value = '60'; w2.dispatchEvent(new Event('input')); wlSetAdd(0); wlSave(); const d = state.data, W = d.workouts[0], hist = Math.max(...d.workouts.filter((x) => gymOf(x) === gymOf(W)).flatMap((x) => (x.exercises || []).filter((e) => e.name === CP).map((e) => bestOfSets(exFor(CP), e.sets).orm)));
    return { sets: W.exercises[0].sets.length, w: W.exercises[0].sets[1].w, orm: d.prs[CP].orm, hist, prs: W.prs, vol: W.totalVol, dv: Math.round(d.u.totalVolume - __before.vol), chest: Math.round(d.muscleVol.chest - __before.chest), kept: JSON.parse(localStorage.gt_data).workouts[0].exercises[0].sets.length }; }, CP);
  ok('a corrected weight (100,5) is saved, with the added set', e1.sets === 4 && e1.kept === 4 && e1.w === '100.5', e1);
  ok('the record falls back to what the history supports, volume and muscle totals follow', Math.abs(e1.orm - e1.hist) < 0.02 && e1.orm < 180 && e1.vol === e1.dv && e1.vol === Math.round(480 + 804 + 480 + 480) && e1.chest === 804 + 480 + 480, e1);
  await undo(); await sleep(150);
  ok('Undo brings the workout back exactly', await ev(() => { save(); return localStorage.gt_data === window.__snap && state.data.prs === state.data.prsByGym[activeGymName()]; }));
  /* delete */
  await ev((k) => { openWorkout(k); wlDelete(); }, made.k); await sleep(150);
  const del = await ev((CP) => { const d = state.data, b = __before; return { n: d.workouts.length === b.n, pr: Math.abs(d.prs[CP].orm - JSON.parse(b.pr).orm) < 0.02, vol: Math.round(d.u.totalVolume) === Math.round(b.vol), chest: Math.round(d.muscleVol.chest) === Math.round(b.chest), xp: d.u.xp === b.xp, tw: d.u.totalWorkouts === b.tw }; }, CP);
  ok('deleting takes out the record, volume, XP and count it gave', Object.values(del).every(Boolean), del);
  await undo(); await sleep(150);
  ok('Undo restores a deleted workout exactly', await ev(() => { save(); return localStorage.gt_data === window.__snap; }));
  /* date, lift add / remove, empty guard */
  const m = await ev((k) => { openWorkout(k); wlEdit(); const y = new Date(Date.now() - 40 * 864e5); wlField('date', wlLocal(y)); wlLiftAdd(); const picker = !!document.getElementById('ex-list'); pickAdd('Leg Extension'); const back = document.querySelectorAll('.wl-x.ed').length; const i = document.querySelectorAll('.wl-x.ed')[1].querySelectorAll('input'); i[0].value = '50'; i[0].dispatchEvent(new Event('input')); i[1].value = '10'; i[1].dispatchEvent(new Event('input')); wlSave(); const at = state.data.workouts.findIndex((w) => wkKey(w) === k), dates = state.data.workouts.map((w) => +new Date(w.date)); return { picker, back, at, sorted: dates.every((t, i) => !i || dates[i - 1] >= t), lifts: state.data.workouts[at].exercises.map((e) => e.name), last: state.data.u.lastTrainedDate === state.data.workouts[0].date }; }, made.k);
  ok('a lift can be added through the picker and the date moved: history stays in order', m.picker && m.back === 2 && m.at > 0 && m.sorted && m.lifts.includes('Leg Extension') && m.last, m);
  await undo();
  const g = await ev((k) => { openWorkout(k); wlEdit(); wlLiftDel(0); wlSave(); const t = document.getElementById('toast').textContent, still = wkFind(k).exercises.length; wlCancel(); wlEdit(); wlLiftAdd(); pickerClose(); return { t, still, back: !!document.querySelector('.wl-meta') }; }, made.k);
  ok('an empty workout is refused, and closing the picker returns to the edit', g.still === 1 && g.back, g);
  /* log list, search, back */
  const l = await ev(() => { openWorkoutLog(); const all = document.querySelectorAll('#wl-list .gh-row').length, q = document.getElementById('wl-q'); q.value = 'leg press'; q.dispatchEvent(new Event('input')); const some = wlHits(), n = document.querySelectorAll('#wl-list .gh-row').length; document.querySelector('#wl-list .gh-row').click(); const one = !!document.querySelector('.wl-st'); wlBack(); return { all, n, hit: some.every((w) => /leg press/i.test(JSON.stringify(w))), one, back: !!document.getElementById('wl-list'), q: document.getElementById('wl-q').value }; });
  ok('the log lists, searches by lift, opens a workout and comes back with the search kept', l.all > 5 && l.n > 0 && l.n < l.all && l.hit && l.one && l.back && l.q === 'leg press', l);
  await shot('log'); ok('the log fits the screen', await wide());
  /* add to plan, repeat */
  const pl = await ev((k) => { const sp = state.data.splits.find((s) => s.id === state.data.activeSplitId), was = JSON.stringify(sp.days), n = sp.days.length; wkToPlan(k); const day = sp.days[n], r = { n: sp.days.length === n + 1, sets: day && day.plan[day.exercises[0]].s }; document.querySelector('#toast .tundo').click(); r.undo = JSON.stringify(sp.days) === was; repeatWorkout(k); r.ses = state.session.exercises.map((e) => e.sets.map((s) => s.type).join('')).join('|'); r.done = state.session.exercises.some((e) => e.sets.some((s) => s.done)); r.step = state.step; endSession(); return r; }, made.k);
  ok('a workout can become a plan day (Undo) and be repeated tonight with empty sets', pl.n && pl.sets === 2 && pl.undo && pl.ses === 'WNRMF' && !pl.done && pl.step === 'readiness', pl);
  const cal = await ev(() => { go('case'); const row = [...document.querySelectorAll('#p3-cal .gh-row')].some((x) => /All workouts/.test(x.textContent)); dayDetail(new Date(state.data.workouts[0].date).toDateString()); const one = !!document.querySelector('.wl-st, #sheet .gh-list'); openExDetail('Plate-Loaded Chest Press'); document.querySelector('#sheet .p3-hr').click(); const opened = !!document.querySelector('.wl-st'); wlBack(); return { row, one, opened, back: !!document.querySelector('.p3-xd') }; });
  ok('reached from the calendar, a lift\'s history row and Search', cal.row && cal.one && cal.opened && cal.back, cal);
} catch (e) { checks.push({ name: 'fatal', pass: false, info: String(e && e.stack || e).slice(0, 700) }); }
const failed = checks.filter((c) => !c.pass);
console.log(JSON.stringify({ passed: checks.length - failed.length, ...(A.v ? { names: checks.map((c) => (c.pass ? 'ok  ' : 'FAIL ') + c.name) } : {}), failed, consoleErrors: ctx.log.errors }, null, 1));
await ctx.close();
process.exit(failed.length || ctx.log.errors.length ? 1 : 0);
