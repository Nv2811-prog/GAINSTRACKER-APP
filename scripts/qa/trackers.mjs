// TRACKERS, YOUR OWN WEEKLY TARGETS, TAPE MEASUREMENTS (2026-12-25). node scripts/qa/trackers.mjs [--width 375] [--out dir] [--v 1]
import { fileURLToPath } from 'node:url';
import { launch, open, sleep, DEFAULT_FILE } from './lib.mjs';
const A = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { A[av[i].slice(2)] = av[i + 1]; i++; }
const FX = fileURLToPath(new URL('./fixture-train.json', import.meta.url)), checks = [], errors = [];
const ok = (name, pass, info) => checks.push({ name, pass: !!pass, ...(pass ? {} : { info }) });
const page = async (id, fn) => {
  const c = await launch({ file: A.file || DEFAULT_FILE, fixture: FX, width: A.width || null });
  const shot = async (n) => { if (A.out) { await sleep(400); await c.page.screenshot({ path: `${A.out}/${n}.png` }); } };
  try { await open(c, { settle: 1200 }); await fn((f, ...a) => c.page.evaluate(f, ...a), shot); } catch (e) { ok(id + ' ran', false, String(e && e.stack || e).slice(0, 500)); }
  c.log.errors.forEach((e) => errors.push(id + ': ' + e)); await c.close();
};
await Promise.all([
  page('trackers', async (ev, shot) => {
    const a = await ev(() => { state.tab = 'case'; render(); const empty = document.querySelector('[data-w="trackers"]').textContent; openTrackers(); const n = document.querySelectorAll('#sheet .gh-row').length; tkAdd(0); return { empty, n, sheet: document.getElementById('sheet').textContent, l: state.data.trackers.length }; });
    ok('Profile offers a tracker; a preset is added in one tap and opens ready to log', /Trackers/.test(a.empty) && /Steps and habits/.test(a.empty) && a.n === 8 && /At least 8,000 steps/.test(a.sheet) && a.l === 1, a);
    const b = await ev(() => { const i = () => document.getElementById('tk-v'); i().value = '9.200'; tkSave(); const id = state._tk.id, v = tkLog(id)[tkKey(now())], met = /Goal met/.test(document.getElementById('sheet').textContent); tkNudge(1); const nud = i().value; const y = new Date(now()); y.setDate(y.getDate() - 1); openTrackerDay(qlDayKey(y)); i().value = '6500'; tkSave(); const miss = /1,500 to go/.test(document.getElementById('sheet').textContent); i().value = 'abc'; tkSave(); return { v, met, nud, miss, days: tkDays(id).length, row: (() => { p3Open('track'); const t = document.getElementById('sheet').textContent; openTrackerDay(tkKey(now())); return t; })(), kept: JSON.parse(localStorage.getItem('gt_data')).trackLog[id] }; });
    ok('"9.200" is nine thousand, the goal is judged, a missed day can be filled in later, nonsense is refused, all of it is saved', b.v === 9200 && b.met && b.nud === '9700' && b.miss && b.days === 2 && /9,200 steps today/.test(b.row) && Object.keys(b.kept).length === 2, b);
    const c = await ev(() => { const id = state._tk.id, log = {}; state.data.workouts.map((w) => ({ w, p: progOf(w) })).filter((x) => x.p && x.p.pct != null).sort((a, b) => a.p.pct - b.p.pct).forEach(({ w }, i, all) => { const d = new Date(w.date); d.setDate(d.getDate() - 1); log[qlDayKey(d)] = i >= all.length / 2 ? 11000 + i * 10 : 5000 + i * 10; }); const n = Object.keys(log).length; state.data.trackLog = { ...state.data.trackLog, [id]: { ...log, ...tkLog(id) } }; save(); tkDraw(); return { n, l: tkLink(tkOf(id)), t: document.getElementById('sheet').textContent, svg: !!document.querySelector('#sheet svg.p3t'), line: tkLine() }; });
    ok('with enough days it says whether your workouts go better after high days, with both numbers and a caution', c.l && /go better after days with/.test(c.l.t) && /not proof/.test(c.l.tx) && c.svg && /TRACKERS: Steps: 9,200 steps today/.test(c.line), c);
    await ev(() => { openTrackerDay(tkKey(now())); __qa.clear(); }); await shot('tracker');
    const d = await ev(() => { const id = state._tk.id, n = tkDays(id).length, k = tkDays(id)[0][0]; tkDel(k); const m = tkDays(id).length; document.querySelector('.tundo').click(); const back = tkDays(id).length; tkRemove(id); const gone = state.data.trackers.length; document.querySelector('.tundo').click(); return { n, m, back, gone, again: state.data.trackers.length, log: tkDays(id).length }; });
    ok('removing an entry or a whole tracker can be undone with every number intact', d.m === d.n - 1 && d.back === d.n && d.gone === 0 && d.again === 1 && d.log === d.n, d);
    const e = await ev(() => { tkEdit(); document.getElementById('tk-n').value = 'Coffee <b>'; document.getElementById('tk-u').value = 'cups'; document.querySelectorAll('#tk-d .chip')[1].click(); document.getElementById('tk-g').value = '2'; tkEditSave(); document.getElementById('tk-v').value = '3'; tkSave(); const t = document.getElementById('sheet').textContent, z = state.data.trackers[1]; return { t, z, html: !!document.querySelector('#sheet h2 b'), over: /Over the goal/.test(t) }; });
    ok('your own tracker: name, unit, "at most" goal; the name is plain text', e.z.dir === 'down' && e.z.goal === 2 && e.over && !e.html && /Coffee <b>/.test(e.t), e);
    await ev(() => { closeSheet(); __qa.clear(); document.getElementById('p3-track').scrollIntoView({ block: 'center' }); }); await shot('tracker-rows');
  }),
  page('volume', async (ev, shot) => {
    const a = await ev(() => { const m = 'chest', std = vlOf(m), z0 = zoneOf(m, 5).key; volSet(m, 'hold'); const hold = vlOf(m), z1 = zoneOf(m, 5).key, other = vlOf('back').mev; volSet(m, 'own'); volStep(m, 'mev', 1); volStep(m, 'mev', 1); const own = vlOf(m), txt = document.getElementById('sheet').textContent, saved = JSON.parse(localStorage.getItem('gt_data')).volPrefs.chest; for (let i = 0; i < 40; i++) volStep(m, 'mev', 1); const cap = vlOf(m); return { std, z0, hold, z1, other, own, txt, saved, cap }; });
    ok('a muscle can be set to just hold: the minimum halves and only that muscle changes', a.z0 === 'low' && a.z1 !== 'low' && a.hold.mev === Math.round(a.std.mev / 2) && a.other === 10, a);
    ok('your own numbers are saved, stay in order and show in the dossier', a.own.mev === a.hold.mev + 2 && a.saved.mev === a.own.mev && a.cap.mev < a.cap.mav && a.cap.mav < a.cap.mrv && /At least/.test(a.txt), a); await shot('volume');
    const b = await ev(() => { volSet('chest', ''); return { p: state.data.volPrefs, v: vlOf('chest') }; }); ok('Standard puts the research numbers back', !b.p.chest && b.v.mev === 8 && b.v.mrv === 22, b);
    const c = await ev(() => { closeSheet(); state.data.u.measurements = { chest: 100, waist: 84, history: [{ date: new Date(now() - 30 * 864e5).toISOString(), chest: 100, waist: 84, history: [{ date: 'x' }] }] }; openMeasure(); document.getElementById('me-waist').value = '82,5'; const before = state.data.u.measurements.waist; meSave(); const u = state.data.u.measurements, r = { before, waist: u.waist, n: u.history.length, nested: u.history.some((h) => h.history) }; openMeasure(); return { ...r, t: document.getElementById('sheet').textContent }; });
    ok('tape: comma numbers, nothing changes before Save, one check-in a day, the change since the first is shown', c.before === 84 && c.waist === 82.5 && c.n === 2 && !c.nested && /−1.5 cm since/.test(c.t), c); await shot('measure');
  }),
]);
const failed = checks.filter((c) => !c.pass);
console.log(JSON.stringify({ passed: checks.length - failed.length, ...(A.v ? { names: checks.map((c) => (c.pass ? 'ok  ' : 'FAIL ') + c.name) } : {}), failed, consoleErrors: errors }, null, 1));
process.exit(failed.length || errors.length ? 1 : 0);
