// REGRESSION TESTS for the 2026-12-25 bug sweep. Each case first failed on the old build. node scripts/qa/fixes.mjs [--v 1] [--only a,b]
//   corrupt / rescue  unreadable gt_data is never overwritten; a safety copy brings it back        crown  the PR crown follows its set when rows and lifts move
//   late  a forgotten session ends with its last set (and an 18 h old one is saved, not deleted)    warm   a warm-up never makes a record or trains a muscle
//   gym   stall detector, history and rep book read one gym                                          undo   plan edits and removed lifts / sets can be undone; "Just today"
//   names a lift with an apostrophe opens and stores under its own name                              plate  82,5 is a number        sw  the worker keeps only good answers
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sleep, DEFAULT_FILE } from './lib.mjs';
const A = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { A[av[i].slice(2)] = av[i + 1]; i++; }
const FX = fileURLToPath(new URL('./fixture-train.json', import.meta.url)), fx = JSON.parse(fs.readFileSync(FX, 'utf8'));
const checks = [], errors = [], only = A.only ? A.only.split(',') : null, jobs = [];
const ok = (name, pass, info) => checks.push({ name, pass: !!pass, ...(pass ? {} : { info }) });
const page = (id, opt, fn) => { if (!only || only.includes(id)) jobs.push(async () => {
  const c = await launch({ file: A.file || DEFAULT_FILE, fixture: opt.storage ? null : FX, fakeNow: fx.now, width: A.width || null, ...opt });
  try { await c.page.goto(c.url, { waitUntil: 'domcontentloaded' }); await sleep(900); await fn((f, ...a) => c.page.evaluate(f, ...a), c); if (!opt.noisy) c.log.errors.forEach((e) => errors.push(id + ': ' + e)); }
  catch (e) { ok(id + ' ran', false, String(e && e.stack || e).slice(0, 500)); }
  await c.close(); }); };
const data = (fn) => { const d = JSON.parse(fx.storage.gt_data); fn(d); return { ...fx.storage, gt_data: JSON.stringify(d) }; };
const CP = 'Plate-Loaded Chest Press';

page('corrupt', { storage: { ...fx.storage, gt_data: fx.storage.gt_data.slice(0, -40) }, noisy: true }, async (ev) => {
  const r = await ev(async (n) => { save(); save(); await new Promise((z) => setTimeout(z, 300)); return { len: localStorage.gt_data.length === n, kept: (localStorage.gt_data_rescue || '').length === n, onb: state.showOnboarding, modal: document.querySelector('#modal.on .mttl')?.textContent || '' }; }, fx.storage.gt_data.length - 40);
  ok('unreadable data: saving never overwrites it, and the raw text is set aside', r.len && r.kept, r);
  ok('…the app asks what to do instead of starting onboarding', !r.onb && /could not be read/.test(r.modal), r);
});
page('rescue', {}, async (ev, c) => {
  const n = await ev(async () => { await tmSnap('QA'); localStorage.setItem('gt_data', localStorage.gt_data.slice(0, 500)); return state.data.workouts.length; });
  c.log.errors.length = 0; await c.page.reload({ waitUntil: 'domcontentloaded' }); await sleep(900);
  const r = await ev(async () => { const b = [...document.querySelectorAll('#mcard .btn')].find((x) => /^Restore .*workouts/.test(x.textContent.trim())); const txt = b && b.textContent; if (b) b.click(); await new Promise((z) => setTimeout(z, 500)); return { txt, ws: state.data.workouts.length, saved: JSON.parse(localStorage.gt_data).workouts.length, rescue: !!state._rescue, can: save() }; });
  ok('a safety copy brings every workout back in one tap, and saving works again', r.txt && r.ws === n && r.saved === n && !r.rescue && r.can, { n, ...r });
  c.log.errors.length = 0;
  const k = await ev(async () => { /* the pinned clock starts over on reload, so the 'QA' copy may look newest */ for (let i = 0; i < 12; i++) await tmSnap('n' + i); const l = await tmRefresh(); openDataControl(); const row = [...document.querySelectorAll('#sheet .gh-row')].some((x) => /Safety copies/.test(x.textContent) && /10 on this phone/.test(x.textContent)); tmSheet(); await new Promise((z) => setTimeout(z, 300)); return { n: l.length, newest: l.filter((s) => s.why !== 'QA')[0].why, row, rows: document.querySelectorAll('#sheet .gh-list .gh-row').length }; });
  ok('ten copies are kept, newest first, listed in Data control', k.n === 10 && k.newest === 'n11' && k.row && k.rows === 10, k);
});
page('crown', {}, async (ev) => {
  const r = await ev(() => { __qa.startLogging(0); const ses = state.session, e = ses.exercises[1], si = e.sets.findIndex((s) => s.type !== 'W'); e.sets[si].w = '200'; e.sets[si].r = '8'; toggleDone(1, si); __qa.clear();
    const nm = e.name, who = () => ses.exercises.flatMap((x) => x.sets.filter((s) => s.pr).map(() => x.name)).join(); const a = who(); dropExercise(0, true); const b = who(); addWarm(0); const c = ses.exercises[0].sets.findIndex((s) => s.pr), row = [...document.querySelectorAll('.lg2-hero .lg2-sr')].findIndex((x) => x.classList.contains('pr'));
    toggleDone(0, c); return { nm, a, b, c, row, after: who(), sel: ses._focusEi }; });
  ok('the crown stays on its lift when a lift above it is removed', r.a === r.nm && r.b === r.nm, r);
  ok('…and on its set when a warm-up is added above it; unticking clears it', r.c > 0 && r.row === r.c && r.after === '', r);
});
page('late', {}, async (ev, c) => {
  const r = await ev(() => { __qa.startLogging(0); const ses = state.session, H = 36e5, n = state.data.workouts.length; ses.startedAt = Date.now() - 14 * H; const s = ses.exercises[0].sets.find((x) => x.type !== 'W'); Object.assign(s, { w: '80', r: '8', done: true, t: Date.now() - 13 * H }); ses.exercises[2]._skip = 'Short on time';
    finishWorkout(); __qa.clear(); const w = state.data.workouts[0], disk = JSON.parse(localStorage.gt_data).workouts[0]; return { n: state.data.workouts.length - n, h: w.duration / 3600, ago: (Date.now() - new Date(w.date)) / H, note: disk.notes }; });
  ok('a session you forgot to finish ends with its last set: 1 h long, dated 13 h ago', r.n === 1 && Math.abs(r.h - 1) < 0.01 && Math.abs(r.ago - 13) < 0.01, r);
  ok('the skipped-lifts note is saved with it', /^Skipped: .+Short on time/.test(r.note), r);
  await ev(() => { state.step = null; state.session = null; __qa.startLogging(0); const ses = state.session, H = 36e5; ses.startedAt = Date.now() - 21 * H; Object.assign(ses.exercises[0].sets.find((x) => x.type !== 'W'), { w: '81', r: '8', done: true, t: Date.now() - 20 * H }); window.__frozen = JSON.stringify({ s: ses, step: 'logging', min: false, t: Date.now() - 20 * H }); state.session = null; state.step = null; saveSession = () => {}; localStorage.setItem('gt_session', window.__frozen); });
  await c.page.reload({ waitUntil: 'domcontentloaded' }); await sleep(700);
  const s = await ev(() => { const w = state.data.workouts.find((x) => x.exercises.some((e) => e.sets.some((q) => String(q.w) === '81'))); return { found: !!w, ago: w && (Date.now() - new Date(w.date)) / 36e5, live: !!state.session, left: localStorage.getItem('gt_session'), toast: document.getElementById('toast').textContent }; });
  ok('a session left open for 20 h is saved to the history, not thrown away', s.found && Math.abs(s.ago - 20) < 0.1 && !s.live && !s.left, s);
});
page('warm', {}, async (ev) => {
  const r = await ev((CP) => { __qa.startLogging(0); const d = state.data, ses = state.session, ei = ses.exercises.findIndex((e) => e.name === CP), e = ses.exercises[ei], was = JSON.stringify(d.prs[CP]); d.muscleLastTrained.chest = '2020-01-01T00:00:00Z';
    ses.exercises = [e]; e.sets = [{ w: '60', r: '40', type: 'W', done: true }]; finishWorkout(); __qa.clear(); return { same: JSON.stringify(d.prs[CP]) === was, chest: d.muscleLastTrained.chest, hit: state.data.workouts[0].muscles }; }, CP);
  ok('a lift with only warm-ups makes no record and trains no muscle', r.same && r.chest.startsWith('2020') && !r.hit.length, r);
});
page('gym', {}, async (ev) => {
  const r = await ev((n) => { const o = { here: liftIntel(n).sessions, stalled: stalledLifts().length, home: activeGymName() }; state.data.u.gyms.push('NewGym'); switchGym('NewGym'); o.intel = liftIntel(n); o.stalledNew = stalledLifts().length; o.book = p3RepBook(n); openExDetail(n); const s = document.getElementById('sheet'); o.chips = [...s.querySelectorAll('.px-chips .chip')].map((x) => x.textContent); o.empty = /Nothing logged at NewGym/.test(s.textContent);
    xdGym(n, o.home); o.back = /Rep PR book/.test(s.textContent) && /History/.test(s.textContent); return o; }, CP);
  ok('at a new gym no old lift reads as stalled and the rep book starts empty', r.here > 2 && r.intel === null && r.stalledNew === 0 && r.book === '', r);
  ok('the lift sheet has a chip per gym: the old gym\'s history is one tap away', r.chips.length === 2 && r.empty && r.back, r);
});
page('undo', {}, async (ev) => {
  const r = await ev(() => { const o = {}, sp = () => state.data.splits.find((s) => s.id === state.data.activeSplitId), id = sp().id, was = JSON.stringify(sp().days), undo = () => { const u = document.querySelector('#toast .tundo'); if (u) u.click(); return !!u; }, same = () => JSON.stringify(sp().days) === was;
    delDay(id, 0); o.delDay = !same() && undo() && same(); rmDayEx(id, 0, 1); o.rmEx = !same() && undo() && same();
    __qa.startLogging(0); const ses = state.session, n0 = ses.exercises.length, e0 = ses.exercises[0].name, names = () => ses.exercises.map((e) => e.name).join('|'), tonight = names();
    dropExercise(0, true); o.tonightOnly = same() && names() !== tonight; syncSessionToSplit(); o.staysOut = same(); undo(); o.back = names() === tonight && same();
    dropExercise(0); o.plan = !sp().days[ses.srcDay].exercises.includes(e0); undo(); o.planBack = same() && names() === tonight;
    addExerciseToSession('Barbell Back Squat'); o.added = sp().days[ses.srcDay].exercises.includes('Barbell Back Squat'); undo(); o.addToday = same() && ses.exercises.length === n0 + 1; syncSessionToSplit(); o.addStays = same();
    reorderMove(0, 1); o.order = !same(); undo(); o.orderToday = same() && ses.exercises[1].name === e0; syncSessionToSplit(); o.orderStays = same();
    const e = ses.exercises[0]; Object.assign(e.sets.find((s) => s.type !== 'W'), { w: '50', r: '9', done: true }); const si = e.sets.findIndex((s) => s.done), k = e.sets.length; delSet(0, si); o.set = e.sets.length === k - 1; undo(); o.setBack = ses.exercises[0].sets.length === k && ses.exercises[0].sets[si].r === '9' && same(); return o; });
  const bad = Object.keys(r).filter((k) => !r[k]);
  ok('deleting a day, a lift, a set or a lift tonight can be undone; "Just today" never touches the plan', !bad.length, r);
});
page('names', {}, async (ev) => {
  const r = await ev(async () => { const nm = "O'Hara Press"; state.data.customEx = [{ id: 'cx1', n: nm, eq: 'machine', p: ['chest'], s: [], c: [], custom: 1 }]; rebuildExDB(); const sp = state.data.splits.find((s) => s.id === state.data.activeSplitId); sp.days[0].exercises.push(nm); openSplitSheet();
    [...document.querySelectorAll('.gm-lm')].find((x) => x.textContent.includes(nm)).click(); await new Promise((z) => setTimeout(z, 150)); const t = document.querySelector('#sheet h2').textContent; showCues(nm); document.querySelector('#exnote-in').value = 'x'; document.querySelector('#sheet .btn.gold.sm').click(); return { t, key: !!state.data.exNotes[nm] }; });
  ok('a lift with an apostrophe opens and stores notes under its own name', r.t === "O'Hara Press" && r.key, r);
  const p = await ev(() => { openPlateSheet(-1); _plate('82,5'); return document.querySelector('#plate-out').textContent; });
  ok('the plate calculator reads a decimal comma (82,5)', /82\.5 kg/.test(p), p);
});
if (!only || only.includes('sw')) {   // the worker's own code with a fake network and cache
  const src = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8'), on = {}, put = [];
  const net = { '/ok': [200, 'basic'], '/bad': [503, 'basic'] };
  const run = async (href) => { let out, w; const u = new URL(href, 'https://app.test'); on.fetch({ request: { method: 'GET', url: u.href }, respondWith: (p) => { out = p; }, waitUntil: (p) => { w = p; } }); await w; return out && out.catch(() => null); };
  new Function('self', 'caches', 'fetch', src)({ addEventListener: (n, f) => { on[n] = f; }, location: { origin: 'https://app.test' }, skipWaiting() {}, clients: { claim() {} } }, { open: async () => ({ put: async (r) => put.push(r.url), match: async () => null }), match: async () => null, keys: async () => [], delete: async () => 1 },
    async (r) => { const [status, type] = net[new URL(r.url).pathname] || [200, 'cors']; return { ok: status < 300, status, type, clone() { return this; } }; });
  await run('/ok'); await run('/bad'); const nPut = put.join(); const ext = await run('https://x.firebaseio.test/a');
  ok('the service worker caches good answers only and leaves other hosts alone', nPut === 'https://app.test/ok' && ext === undefined, nPut);
  // pictures: the copy on the phone wins at once, even when the network never answers
  const on2 = {}, never = new Promise(() => {}), hit = { ok: true, copy: 1 };
  new Function('self', 'caches', 'fetch', src)({ addEventListener: (n, f) => { on2[n] = f; }, location: { origin: 'https://app.test' }, skipWaiting() {}, clients: { claim() {} } }, { open: async () => ({ put: async () => {}, match: async () => null }), match: async (r) => (/old/.test(r.url) ? hit : undefined), keys: async () => [], delete: async () => 1 }, (r) => (/old/.test(r.url) ? never : Promise.resolve({ ok: true, status: 200, type: 'basic', fresh: 1, clone() { return this; } })));
  const pic = async (p) => { let out; on2.fetch({ request: { method: 'GET', url: 'https://app.test' + p, headers: { has: () => false } }, respondWith: (x) => { out = x; }, waitUntil() {} }); return Promise.race([out, new Promise((r) => setTimeout(() => r('slow'), 300))]); };
  const a1 = await pic('/app/assets/art/old.jpg'), a2 = await pic('/app/assets/art/new.jpg');
  ok('pictures come from the phone at once, and a new one is fetched', a1 === hit && a2 && a2.fresh === 1, { a1, a2 });
}
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()(); }));
const failed = checks.filter((c) => !c.pass);
console.log(JSON.stringify({ passed: checks.length - failed.length, ...(A.v ? { names: checks.map((c) => (c.pass ? 'ok  ' : 'FAIL ') + c.name) } : {}), failed, consoleErrors: errors }, null, 1));
process.exit(failed.length || errors.length ? 1 : 0);
