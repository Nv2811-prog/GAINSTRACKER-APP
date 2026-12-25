// SUPERSETS · DO LATER · FIT TO TIME (2026-12-25). node scripts/qa/supersets.mjs [--width 375] [--out dir] [--v 1]
//   pair    two lifts run as one round: no rest inside it, one rest after it, saved on the plan day, "Just today" keeps it out of the plan
//   later   a taken machine moves to the end tonight, the plan keeps its order
//   fit     tonight is made to fit the minutes you have: supersets first, then the cheapest sets; loads and plan never change; Undo
import { fileURLToPath } from 'node:url';
import { launch, open, sleep, DEFAULT_FILE } from './lib.mjs';
const A = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { A[av[i].slice(2)] = av[i + 1]; i++; }
const FX = fileURLToPath(new URL('./fixture-train.json', import.meta.url)), checks = [], errors = [];
const ok = (name, pass, info) => checks.push({ name, pass: !!pass, ...(pass ? {} : { info }) });
const page = async (id, fn) => {
  const c = await launch({ file: A.file || DEFAULT_FILE, fixture: FX, width: A.width || null });
  const shot = async (n) => { if (A.out) { await sleep(400); await c.page.screenshot({ path: `${A.out}/${n}.png` }); } };
  try { await open(c, { settle: 1200 }); await fn((f, ...a) => c.page.evaluate(f, ...a), c.page, shot); } catch (e) { ok(id + ' ran', false, String(e && e.stack || e).slice(0, 500)); }
  c.log.errors.forEach((e) => errors.push(id + ': ' + e)); await c.close();
};
await Promise.all([
  page('pair', async (ev, P, shot) => {
    const r = await ev(() => { __qa.startLogging(0); const s = state.session, a = s.exercises[0].name; openPair(0); const rows = [...document.querySelectorAll('#sheet .gh-row')].map((x) => x.textContent), first = rows[0]; const j = s.exercises.findIndex((x) => first.includes(x.name)); return { a, first, j, fit: ssFit(exFor(a), exFor(s.exercises[j].name)) }; });
    ok('the pair sheet offers the opposite muscle first', r.fit === 2 && /Opposite muscle/.test(r.first), r); await shot('pair');
    const p = await ev((j) => { const s = state.session, b = s.exercises[j].name, day = sesDay(), before = ghDayStats(day).min, plan0 = JSON.stringify(day.plan), n = Object.keys(day.plan).map((k) => day.plan[k].s).join(); ssPair(0, j); return { b, next: s.exercises[1].name === b, g: s.exercises[0].group && s.exercises[0].group === s.exercises[1].group, plan: day.plan[b].g === s.exercises[0].group, sets: Object.keys(JSON.parse(plan0)).map((k) => day.plan[k].s).join() === n, order: day.exercises[1] === b, faster: ghDayStats(day).min <= before, strip: document.querySelectorAll('.ss-bar .ss-b').length, up: document.querySelector('.lg2-nx .eb').textContent }; }, r.j);
    ok('pairing puts them side by side, saves the pair on the plan day and changes no set', p.next && p.g && p.plan && p.sets && p.order && p.strip === 2 && /no rest/.test(p.up), p); await shot('superset');
    const t = await ev(() => { const s = state.session, tick = () => { const ei = activeExIdx(), si = lgActIdx(s.exercises[ei]); toggleDone(ei, si); __qa.clear(); return { from: ei, to: activeExIdx(), rest: !!state.restRunning, secs: state._restTotal }; }; s.exercises.forEach((e) => { e.sets = e.sets.filter((x) => x.type !== 'W'); }); const a = tick(), b = tick(); return { a, b, want: Math.max(lgRestSecs(s.exercises[0], null), lgRestSecs(s.exercises[1], null)) }; });
    ok('set 1 jumps to the partner with no rest; after the round the longest rest runs and lift 1 is up again', t.a.from === 0 && t.a.to === 1 && !t.a.rest && t.b.to === 0 && t.b.rest && t.b.secs === t.want, t);
    const w = await ev(() => { const sp = state.data.activeSplitId, di = state.session.srcDay; state.session = null; clearSavedSession(); startWorkout(sp, di); const g = state.session.exercises.map((e) => e.group || ''); ssUnpair(0); const day = sesDay(); return { again: g[0] && g[0] === g[1] && !g[2], off: !state.session.exercises.some((e) => e.group) && !Object.values(day.plan).some((x) => x.g) }; });
    ok('the pair is ready next time, and splitting it clears the plan too', w.again && w.off, w);
    const j = await ev(async () => { state.session = null; clearSavedSession(); startWorkout(state.data.activeSplitId, 0); const day = sesDay(), was = JSON.stringify([day.exercises, day.plan]); ssPair(0, 3); await new Promise((z) => setTimeout(z, 60)); document.querySelector('#toast .tundo').click(); return { same: JSON.stringify([day.exercises, day.plan]) === was, tonight: ssMates(state.session, 0).length }; });
    ok('"Just today" keeps the pair tonight and the plan as it was', j.same && j.tonight === 2, j);
    const e = await ev(() => { const sp = state.data.splits.find((s) => s.id === state.data.activeSplitId); state.session = null; clearSavedSession(); state.step = null; gmPair(sp.id, 0, 0); const d = sp.days[0], [a, b] = d.exercises, on = d.plan[a].g && d.plan[a].g === d.plan[b].g; gmPair(sp.id, 0, 0); const d2 = state.data.splits.find((s) => s.id === sp.id).days[0]; return { on, off: !d2.plan[a].g && !d2.plan[b].g }; });
    ok('the plan editor can pair a lift with the next one, and undo it', e.on && e.off, e);
  }),
  page('later', async (ev) => {
    const r = await ev(async () => { __qa.startLogging(0); const s = state.session, day = sesDay(), plan = day.exercises.join(), a = s.exercises[0].name, b = s.exercises[1].name; lgDefer(0); const last = s.exercises[s.exercises.length - 1].name, now1 = s.exercises[activeExIdx()].name; syncSessionToSplit(); const same = day.exercises.join() === plan; document.querySelector('#toast .tundo').click(); return { last: last === a, next: now1 === b, same, back: s.exercises[0].name === a }; });
    ok('Do later tonight moves the lift to the end, opens the next one and leaves the plan alone; Undo works', r.last && r.next && r.same && r.back, r);
  }),
  page('fit', async (ev, P, shot) => {
    const r = await ev(() => { __qa.startLogging(0); const s = state.session, day = sesDay(), plan = JSON.stringify([day.exercises, day.plan]), t0 = sesStats(s), out = {}; [60, 50, 40, 30, 25].forEach((m) => { const f = fitPlan(s, m); out[m] = { sec: Math.round(f.sec / 60), sets: f.L.reduce((a, x) => a + x.n, 0), pairs: f.pairs.length, out: f.out.length }; }); const snap = JSON.stringify(s.exercises.map((e) => [e.name, e.sets.length, e.group])); openFit(40); return { t0, out, untouched: snap === JSON.stringify(s.exercises.map((e) => [e.name, e.sets.length, e.group])), txt: document.getElementById('sheet').textContent.slice(0, 500), planSame: plan === JSON.stringify([day.exercises, day.plan]) }; });
    const o = r.out; ok('every proposal fits its minutes, less time never means more sets, and nothing is written before you say so', [60, 50, 40, 30, 25].every((m) => o[m].sec <= m + 1) && o[60].sets >= o[50].sets && o[50].sets >= o[40].sets && o[40].sets >= o[30].sets && o[30].sets >= o[25].sets && r.untouched, r);
    ok('supersets come before any set is cut', o[50].pairs > 0 && (o[50].sets === r.t0.sets || o[50].pairs >= 2), r.out); await shot('fit');
    const a = await ev(async () => { const s = state.session, day = sesDay(), plan = JSON.stringify([day.exercises, day.plan]), w = JSON.stringify(s.exercises.map((e) => [e.name, e.sets.map((x) => [x.w, x.r, x.prevW])])); fitApply(); const min = Math.round(sesStats(s).sec / 60), skip = s.exercises.filter((e) => e._skip).map((e) => e._skip); lgChanged(activeExIdx()); syncSessionToSplit(); const same = JSON.stringify(day.exercises) === JSON.stringify(JSON.parse(plan)[0]); return { min, skip, same }; });
    ok('Use this: the session now fits, lifts left out say why, the plan keeps its lifts', a.min <= 41 && a.skip.every((x) => x === 'Short on time') && a.same, a); await shot('fitted');
    const u = await ev(async () => { state.session = null; clearSavedSession(); startWorkout(state.data.activeSplitId, 0); const s = state.session, snap = () => JSON.stringify(s.exercises.map((e) => [e.name, e.sets.length, e.group || '', e._skip || ''])), was = snap(), day = sesDay(), pl = JSON.stringify(day.plan); openFit(25); fitApply(); const mid = snap(); const sets = JSON.stringify(day.plan) === pl; document.querySelector('#toast .tundo').click(); return { ch: mid !== was, back: snap() === was, sets, readiness: state.step }; });
    ok('from the readiness screen too; Undo restores everything and the plan targets never moved', u.ch && u.back && u.sets, u);
  }),
]);
const failed = checks.filter((c) => !c.pass);
console.log(JSON.stringify({ passed: checks.length - failed.length, ...(A.v ? { names: checks.map((c) => (c.pass ? 'ok  ' : 'FAIL ') + c.name) } : {}), failed, consoleErrors: errors }, null, 1));
process.exit(failed.length || errors.length ? 1 : 0);
