// WAVE 14: a busy week, travel, what a break costs, the road to a goal, what the log has learned, what Alfred remembers, the big pictures with photos, the tone and training in turns.
//   node scripts/qa/life.mjs [--part plan|learn|memory|show] [--width 375] [--v 1]
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { launch, open, sleep, DEFAULT_FILE } from './lib.mjs';
const A = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { A[av[i].slice(2)] = av[i + 1]; i++; }
const at = (f) => fileURLToPath(new URL(f, import.meta.url)), FX = at('./fixture-train.json'), SEED = fs.readFileSync(at('./seed-lab.js'), 'utf8'), YEAR = fs.readFileSync(at('./seed-year.js'), 'utf8'), checks = [], errors = [];
const ok = (name, pass, info) => checks.push({ name, pass: !!pass, ...(pass ? {} : { info }) });
const page = async (id, fn, { seed = 'year' } = {}) => {
  const c = await launch({ file: A.file || DEFAULT_FILE, fixture: seed === 'none' ? null : FX, width: A.width || null });
  try {
    await open(c, { settle: 800 }); if (seed === 'lab' || seed === 'year') await c.page.evaluate(SEED); if (seed === 'year') await c.page.evaluate(YEAR);
    await c.page.evaluate(() => {
      window.__sheet = () => document.getElementById('sheet').textContent.replace(/\s+/g, ' '); window.__app = () => document.getElementById('app').textContent.replace(/\s+/g, ' '); window.__deck = () => (document.getElementById('lgdeck') || {}).textContent || '';
      window.__wait = async (f, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await new Promise((r) => setTimeout(r, 60)); } return false; };
      window.__bad = (t) => /NaN|undefined|Infinity|\[object/.test(t); window.__end = () => { const s = state.session; if (s) { s.exercises.forEach((e) => e.sets.forEach((x) => { x.w = x.w || 20; x.r = x.r || 8; x.done = true; x.t = now(); })); __qa.finish(); } };
    });
    await fn((f, ...a) => c.page.evaluate(f, ...a), c.page);
  } catch (e) { errors.push(id + ': ' + e.message); }
  c.log.errors.forEach((e) => errors.push(id + ': ' + e)); await c.close();
};
const PARTS = {
  plan: () => [
    page('busy', async (ev) => {
      await ev(() => { state.data.wkFeel = []; save(); });   // the coach may move a set after a workout: not what is measured here
      const a = await ev(() => { const sp = currentPlanDay().sp, days0 = JSON.stringify(sp.days), K = bzKeys(), out = []; for (const ks of [[K[1]], [K[1], K[3]], [K[0], K[1], K[2]], [K[0], K[2], K[4], K[6]], K]) { const p = bzPlan(ks); out.push({ n: ks.length, got: p.list.length, uniq: new Set(p.list.map((x) => x.i)).size, less: p.list.some((x) => Object.values(x.add).some((v) => v < 1)), over: p.list.some((x) => { const d = sp.days[x.i], q = coDaySets(d) + Object.keys(x.add).reduce((s, n) => s + ((exFor(n).p || [])[0] === 'abs' ? 0 : x.add[n]), 0); return q > Math.max(20, coDaySets(d)); }), lock: p.list.some((x) => Object.keys(x.add).some((n) => coLocked(n) || ghSetsOf(sp.days[x.i], n) + x.add[n] > 4 && x.add[n])), low: p.low.length }); } return { out, same: days0 === JSON.stringify(sp.days) }; });
      ok('a busy week: one workout per day you have, never the same twice, never a lighter one, no day over 20 sets, locked lifts untouched, the plan itself unchanged', a.same && a.out.every((o) => o.got === Math.min(o.n, 5) && o.uniq === o.got && !o.less && !o.over && !o.lock), a);
      const b = await ev(() => { const K = bzKeys(); openBusy(); bzTap(K[1]); bzTap(K[3]); const t = __sheet(); bzUse(); const l = bzLeft(), h = __app(), want = l[0]; const ah = lxAhead().map((d) => [lxDay(d.t), d.v != null]); return { t, h: h.slice(0, 400), want, cur: currentPlanDay().i, rest: /Rest day/.test(h) && /Busy week/.test(h), ah, K }; });
      ok('Use this week: Home shows it, a day you did not pick is a rest day, and the forecast follows the dates', /% of the weekly minimum/.test(b.t) && b.rest && b.cur === b.want.i && b.ah.filter((x) => x[1]).every((x) => [b.K[1], b.K[3]].includes(x[0])) && b.ah.some((x) => x[1]), b);
      const c = await ev(() => { const x = bzLeft()[0], sp = currentPlanDay().sp, d = sp.days[x.i], before = JSON.stringify(sp.days); startWorkout(sp.id, x.i); if (state.step === 'readiness' || !state.session) { const b = [...document.querySelectorAll('button')].find((q) => /start|skip/i.test(q.textContent)); b && b.click(); } const bad = Object.entries(x.add).filter(([n, v]) => { const e = state.session.exercises.find((q) => q.name === n); return !e || e.sets.filter((s) => s.type !== 'W').length !== ghSetsOf(d, n) + v; }); __end(); const left = bzLeft().length; return { bad, left, same: before === JSON.stringify(state.data.splits.find((q) => q.id === sp.id).days), saved: state.data.workouts[0].dayIdx === x.i }; });
      ok('the extra sets are in the workout, it leaves the list when it is done, and the plan is still as it was', !c.bad.length && c.left === 1 && c.same && c.saved, c);
      const d = await ev(() => { state.step = null; go('gotham'); const w = JSON.stringify(state.data.busy); bzOff(); const off = !state.data.busy; document.querySelector('.tundo').click(); return { off, back: JSON.stringify(state.data.busy) === w }; });
      ok('back to the normal plan, with Undo', d.off && d.back, d);
    }),
    page('travel', async (ev) => {
      await ev(() => { state.data.wkFeel = []; save(); });
      const a = await ev(() => { const home = activeGymName(), pr0 = JSON.stringify(state.data.prsByGym[home] || state.data.prs), sp = currentPlanDay().sp, plan0 = JSON.stringify(sp.days), out = {}; for (const k of ['hotel', 'room']) { tvStart(k); out[k] = currentPlanDay().sp.days.filter((d) => !isRest(d)).map((d) => { const m = tvMap(d); return { bad: m.list.filter((x) => !gymAllows(exFor(x.n).eq)).map((x) => x.n), n: m.list.length, s: m.list.reduce((s, x) => s + x.s, 0), was: d.exercises.reduce((s, n) => s + ghSetsOf(d, n), 0), dup: new Set(m.list.map((x) => exKey(x.n))).size !== m.list.length, over: m.list.some((x) => !x.kept && x.s > 5) }; }); } state.__h = { home, pr0, plan0 }; return { out, gym: activeGymName(), sp: currentPlanDay().sp.id === sp.id }; });
      ok('travel: every day is rebuilt only with what is there, no lift twice, most of the sets kept', a.gym === 'Travel' && a.sp && Object.values(a.out).flat().every((d) => !d.bad.length && !d.dup && !d.over && d.n >= 3 && d.s <= d.was) && a.out.hotel.every((d) => d.s >= d.was * 0.8) && a.out.room.every((d) => d.s >= d.was * 0.5), a);
      const b = await ev(() => { closeSheet(); go('gotham'); const card = __app(), { sp, i } = currentPlanDay(); startWorkout(sp.id, i); if (!state.session) { const q = [...document.querySelectorAll('button')].find((x) => /start|skip/i.test(x.textContent)); q && q.click(); } const names = state.session.exercises.map((e) => e.name), bw = state.session.exercises.filter((e) => exFor(e.name).eq === 'bodyweight').map((e) => lgGhosts(e)[0]); __end(); const w = state.data.workouts[0], same = JSON.stringify(state.data.splits.find((q) => q.id === sp.id).days) === state.__h.plan0; return { card: /Travel · no equipment/.test(card) && /Tonight becomes/.test(card), names, bw, gym: w.gym, same, day: w.dayIdx === i }; });
      ok('the workout is the rebuilt one, belongs to the same plan day and the Travel gym, and the plan is untouched', b.card && b.names.every((n) => n) && b.gym === 'Travel' && b.same && b.day, b);
      const c = await ev(() => { state.step = null; tvHome(); const g = activeGymName(), pr = JSON.stringify(state.data.prsByGym[g] || state.data.prs); return { g, home: state.__h.home, pr: pr === state.__h.pr0, off: !state.data.travel, plan: JSON.stringify(currentPlanDay().sp.days) === state.__h.plan0 }; });
      ok('home again: the old gym, its records exactly as before, the plan as before', c.g === c.home && c.pr && c.off && c.plan, c);
      const d = await ev(() => { __qa.startLogging(1); const g = activeGymName(); tvStart('hotel'); return { same: activeGymName() === g && !state.data.travel }; });
      ok('travel cannot be switched on in the middle of a workout', d.same, d);
    }),
    page('pause', async (ev) => {
      const a = await ev(() => { const o = {}; [1, 2, 3].forEach((w) => { openPause(w); o[w] = [pzHi(w), __bad(__sheet()), __sheet().includes('between nothing and')]; }); return { o, own: pzOwn() }; });
      ok('a break: a range that grows with the weeks, with your own breaks beside it', a.o[1][0] < a.o[2][0] && a.o[2][0] < a.o[3][0] && a.o[3][0] <= 8 && [1, 2, 3].every((w) => !a.o[w][1] && a.o[w][2]) && a.own.n > 0 && a.own.d >= 9, a);
      const b = await ev(() => { openRoad(); const n = state._rd ? state._rd.n : null, t0 = __sheet(); rdGo(); const r = state.data.road, s = rdState(r), t = __sheet(); closeSheet(); go('gotham'); const row = __app().includes(fmtKg(r.kg) + ' kg ' + r.n); const x = { ...r, t0: now() - 28 * 864e5, by: now() + 28 * 864e5, v0: s.v - 10, kg: s.v + 2 }; const ah = rdState(x).d; const y = { ...r, t0: now() - 28 * 864e5, by: now() + 28 * 864e5, v0: s.v - 1, kg: s.v + 21 }; const be = rdState(y).d; const w = state.data.workouts.find((q) => q.exercises.some((e) => exKey(e.name) === exKey(r.n))); state.data.road = { ...x }; const line = rdLine(w); rdEnd(); const off = !state.data.road; return { n, bad: __bad(t0 + t), r, row, ah, be, line: /ahead/.test(line), off, kept: (state.data.roads || []).length }; });
      ok('the road: starts at your real level, Home and the report say how far ahead or behind, and it can be dropped', !b.bad && b.r.kg > b.r.v0 && b.row && b.ah > 0 && b.be < 0 && b.line && b.off, b);
    }),
  ],
  learn: () => [
    page('learn', async (ev) => {
      const a = await ev(() => { const L = rcBest(), r = L[0], bad = []; loggedExerciseNames().slice(0, 8).forEach((n) => { openRecipe(n); if (__bad(__sheet())) bad.push(n); }); return { ok: r.ok, n: r.win.length, gt: r.gt, sure: L.flatMap((x) => (x.hit || []).map((h) => Math.abs(h.d))), bad }; });
      ok('the recipe compares enough stretches, and calls a row different only when it clearly is', a.ok && a.n >= 12 && a.gt > 0 && a.sure.every((d) => d >= 0.5) && !a.bad.length, a);
      const b = await ev(() => { const bad = []; wlBig().forEach((n) => { openLink(n); if (__bad(__sheet())) bad.push(n); }); return { bad, l: wlBest().map((x) => [x.n, x.ok, x.top && x.top.signs.length]) }; });
      ok('a weak link is named only when two signs point at it', !b.bad.length && b.l.length > 3 && b.l.every((x) => !x[1] || x[2] >= 2), b);
      const c = await ev(() => {   // a log where every place later costs exactly 2 percent: the instrument must find it
        const w = state.data.workouts; let x = 9; const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647, L = ['Plate-Loaded Chest Press', 'Lat Pulldown (Wide Grip)', 'Machine Shoulder Press', 'Leg Press (45°)', 'Leg Extension'];
        state.data.workouts = Array.from({ length: 40 }, (_, i) => { const o = [...L].sort(() => rnd() - 0.5), t = now() - (i * 3 + 1) * 864e5; return { ...w[0], id: 'or' + i, date: new Date(t).toISOString(), exercises: o.map((n, j) => ({ name: n, sets: [{ w: Math.round(1000 * (1 - 0.02 * j)) / 10, r: 8, done: true, t: t + j * 6e5 }] })) }; });
        save(); const r = orData(); openOrder(); const t = __sheet(); state.data.workouts = w; save(); return { s: r.s, sure: r.sure, ok: r.ok, bad: __bad(t) };
      });
      ok('the price of the order: a built-in cost of two percent a place is found', c.ok && c.sure && c.s < -1.5 && c.s > -2.5 && !c.bad, c);
      const d = await ev(() => { const m = mlData(); openMeals(); const bad = __bad(__sheet()); addFood(0); const f = foodDay().items, h = f[f.length - 1].h; return { n: m.n, ok: m.ok, bad, h, hr: new Date(now()).getHours() }; });
      ok('meals: compared on workouts with food logged, and the hour is saved by itself', d.ok && d.n >= 8 && !d.bad && d.h === d.hr, d);
      const e = await ev(() => { state._fcSeen = 1; openBody7(); const D = fcData(), at = (i) => { fcSeek(i); return [document.getElementById('fcb-w').textContent, document.querySelectorAll('#fcb-f svg').length]; }; const t = [0, 8, 24, 56].map(at), m = D.ms[0], r = D.R[m], end = D.ms.map((q) => [Math.min(...D.R[q]), Math.max(...D.R[q])]), nowSame = D.ms.every((q) => Math.abs(D.R[q][0] - getRecovery(q)) < 1); const p = D.plan[0], i = Math.ceil((p.t - now()) / 36e5 / 3), tr = Object.keys(p.sets).filter((q) => p.sets[q] >= 3 && D.R[q])[0]; return { t, end, nowSame, drop: tr && D.R[tr][i] <= D.R[tr][Math.max(0, i - 1)], n: r.length, bad: __bad(__sheet()) }; });
      ok('the next 7 days: starts at the recovery the Suit shows, stays between 0 and 100, and a planned workout tires what it trains', e.nowSame && e.end.every((x) => x[0] >= 0 && x[1] <= 100) && e.drop && e.t[1][0] !== e.t[2][0] && !e.bad, e);
      const f = await ev(() => { go('lab'); const t = __app(); return { bad: __bad(t), all: ['The recipe', 'Weak link', 'Price of order', 'Best meals', 'Your pictures', 'Set a goal', 'Sound compass', 'What a break costs'].filter((x) => !t.includes(x)), tiles: lxInstr().length }; });
      ok('the Lab shows them all as live tiles', !f.bad && !f.all.length, f);
    }),
    page('empty', async (ev) => {
      const a = await ev(() => { const L = ['openRoad()', 'openRecipe()', 'openLink()', 'openOrder()', 'openMeals()', 'openBody7()', 'openPause(1)', 'openTravel()', 'openFacts()', 'openTone()', 'openMate()', 'openFuture()', 'openLand()', "openFilm('y')", "openFilm('m',0)", 'openBook()', 'openMonth()'], bad = []; for (const f of L) { try { closeSheet(); (0, eval)(f); const t = __sheet(); if (__bad(t) || t.length < 20) bad.push([f, t.slice(0, 120)]); } catch (e) { bad.push([f, e.message]); } } ['gotham', 'mission', 'lab', 'suit', 'case'].forEach((t) => { closeSheet(); go(t); if (__bad(__app())) bad.push(t); }); return bad; });
      await sleep(1200); ok('a brand new user can open every new page: it says what is missing, never a broken number', !a.length, a);
    }, { seed: 'none' }),
  ],
  memory: () => [
    page('memory', async (ev) => {
      const a = await ev(() => { const S = [['Dips hurt my shoulder', 'pain'], ['Dips gør ondt i min skulder', 'pain'], ['jeg hader bulgarian split squats', 'no'], ['I hate leg press', 'no'], ['husk at jeg træner bedst om morgenen', null], ['remember that my goal is a 100 kg bench', 'goal'], ['What should I do for my shoulder?', 0], ['hvor mange sæt til bryst', 0], ['why does my knee hurt', 0], ['tak', 0], ['start push day', 0], ['how do I do a kelso shrug', 0]]; return S.map(([q, k]) => { const f = amParse(q); return [q, k, f && f.k, k === 0 ? !f : !!f && (k === null || f.k === k)]; }); });
      ok('Alfred tells a fact from a question, in Danish and English', a.every((x) => x[3]), a.filter((x) => !x[3]));
      const b = await ev(() => { state.data.facts = []; const r = _alfLocal('I hate the leg press'), av = amAvoid('Leg Press (45°)'), other = amAvoid('Leg Extension'), sc = xfScore(exFor('Leg Press (45°)'), exFor('Hack Squat'), 'quads'); const list = _alfLocal('what do you remember about me').text; const f = _alfLocal('glem leg press').text, gone = !amAvoid('Leg Press (45°)'), sc2 = xfScore(exFor('Leg Press (45°)'), exFor('Hack Squat'), 'quads'); return { say: r.text, av, other, low: sc.s < sc2.s, list: /leg press/i.test(list), f, gone }; });
      ok('a lift you said no to drops out of the suggestions, he lists it, and forgets it on request', b.av && !b.other && b.low && b.list && b.gone, b);
      const c = await ev(() => { state.data.facts = []; amAdd(amParse('Leg press hurts my knee')); amAdd(amParse('remember that I train before work')); state.data.u.hdAlfred = 0; const off = amCtx(); state.data.u.hdAlfred = 1; const on = amCtx(); state.data.u.hdAlfred = 0; openFacts(); document.getElementById('am-x').value = '<img src=x onerror=alert(1)>'; amSave(); const inj = document.querySelectorAll('#sheet img[src="x"]').length, n = amList().length; const del = document.querySelector('#sheet .gh-list button'); del.click(); return { off: /knee/.test(off), work: /before work/.test(off), on: /knee/.test(on), inj, n, left: amList().length }; });
      ok('pain stays on the phone unless health numbers are allowed; text is shown as text; the cross deletes one', !c.off && c.work && c.on && c.inj === 0 && c.n === 3 && c.left === 2, c);
      const d = await ev(() => { state.data.facts = []; amAdd(amParse('Leg press hurts my knee')); const n = 'Leg Press (45°)'; const l = amLine(n), o = amLine('Leg Extension'); return { l: /Leg press hurts/.test(l), o }; });
      ok('your words stand on that lift in a workout, and only there', d.l && !d.o, d);
      const e = await ev(() => { state.data.facts = []; state.data.qw = null; state.data.morn = {}; state._qw = null; save(); const q = qwPick(), m = (q.id.match(/^rec:(\w+)/) || [])[1], k0 = m && lxRecK(m); state._qw = null; qwAns(q.o.length - 1); const k1 = m && lxRecK(m); go('gotham'); const again = !!qwCard() && !state._qwSay; return { id: q.id, t: q.t, k0, k1, again, wk: state.data.qw.wk === wkWeekKey() }; });
      ok('one question a week: the answer changes the number it was about, and it is not asked again', e.id && e.wk && !e.again && (!/^rec:/.test(e.id) || e.k1 !== e.k0), e);
      const f = await ev(() => { const Q = [['hvor meget mister jeg på tre ugers ferie', 'What a break costs', /Tre uger/], ['I have a busy week', 'Busy week', /Mark the days/], ['jeg er på hotel uden udstyr', 'Travel', /bygger/], ['hvad holder min lat pulldown tilbage', 'Weak link', /Lat Pulldown/], ['betyder rækkefølgen noget for mig', 'What the order costs', /./], ['what did I eat before my best workouts', 'Before your best workouts', /./], ['hvordan ser min krop ud om seks måneder', 'Your body in six months', /bryst/], ['vis min årbog', 'Your yearbook', /PDF/], ['lav mit år som film', 'Your year as a film', /halvt minut/], ['kan jeg træne med en makker', 'Train in turns', /telefon/]]; return Q.map(([q, ix, re]) => { const r = _alfLocal(q) || alfThink(q), t = r && r.act && INDEX_ITEMS[+r.act.args[0]]; return [q, t && t[1], r && r.text.slice(0, 80), !!(t && t[1] === ix && re.test(r.text) && !__bad(r.text))]; }); });
      ok('Alfred answers about the new things in the language you ask, with the right button', f.every((x) => x[3]), f.filter((x) => !x[3]));
      const g = await ev(() => ['full range rows vs kelso shrugs', 'how many sets for chest', 'what does the leg press train', 'how long should I rest between sets', 'why did my last workout go like that'].map((q) => { const r = alfThink(q); return [q, r && r.id, r && r.act && r.act.args && INDEX_ITEMS[+r.act.args[0]] && INDEX_ITEMS[+r.act.args[0]][1]]; }));
      ok('and ordinary questions still get their own answer', g.every((x) => x[1]) && !g.some((x) => ['Busy week', 'Travel', 'Set a goal', 'The recipe'].includes(x[2])), g);
    }),
    page('mate', async (ev) => {
      const a = await ev(() => {
        const sent = []; cloud.ready = true; cloud.uid = 'me'; cloud.db = { ref: (p) => ({ set: (v) => { sent.push([p, v]); return Promise.resolve(); }, update: (v) => { sent.push([p, v]); return Promise.resolve(); }, remove: () => { sent.push([p, null]); return Promise.resolve(); }, on() {}, off() {}, onDisconnect: () => ({ remove() {} }) }) }; window.__sent = sent;
        state.data.allies = [{ n: 'Robin <b>x</b>', _uid: 'u2', w: 20 }]; const T = Date.now(), v = { on: true, name: 'Robin', startedAt: T - 6e5, sets: 4, t: T }; __qa.startLogging(1); presenceFold('u2', v); render(); const strip = __app().includes('Take turns'); pnJoin('u2'); const wait = pnState().k, d0 = __deck(); presenceFold('u2', { ...v, pn: { w: 'me', a: T, t: 0, k: 0, run: T } }); const lift = pnState().k; presenceFold('u2', { ...v, pn: { w: 'me', a: T, t: T, k: 1, run: 0 } }); const me = pnState().k, d1 = __deck();
        const i = activeExIdx(); dkStart(); dkDone(); const them = pnState().k; const mine = sent.filter((x) => x[0] === 'presence/me' && x[1] && x[1].pn), keys = [...new Set(mine.flatMap((x) => Object.keys(x[1].pn)))].sort().join(), others = sent.filter((x) => !/^presence\/me/.test(x[0])).length; return { strip, wait, d0: /Waiting for Robin/.test(d0), lift, me, d1: /Your turn/.test(d1), them, keys, others, i };
      });
      ok('turns: ask, wait, the other lifts, your turn, their turn; only my own node is written, and only times', a.strip && a.wait === 'wait' && a.d0 && a.lift === 'lift' && a.me === 'me' && a.d1 && a.them === 'them' && a.keys === 'a,k,run,t,w' && a.others === 0, a);
      const b = await ev(async () => { const n = document.querySelectorAll('#app b b').length, said = [], t0 = window.toast; window.toast = (m) => { said.push(m); t0(m); }; cloud.db.ref = () => ({ update: () => Promise.reject({ code: 'PERMISSION_DENIED' }), remove: () => Promise.resolve(), set: () => Promise.resolve(), onDisconnect: () => ({ remove() {} }) }); pnSend(); await new Promise((r) => setTimeout(r, 60)); window.toast = t0; return { off: !state.session.pn, live: !!state.session, toast: said.join(' | '), n }; });
      ok('a refused connection is said, and the workout goes on alone', b.off && b.live && /refused/.test(b.toast) && b.n === 0, b);
      const c = await ev(() => { __qa.startLogging(1); presenceFold('u2', null); __end(); return { step: state.step }; });
      ok('the workout still finishes', c.step === 'summary', c);
    }, { seed: 'lab' }),
    page('tone', async (ev) => {
      const a = await ev(() => { __qa.startLogging(1); const e = state.session.exercises[activeExIdx()], p = tnPace(e.name); dkStart(); const btn = /Tone/.test(__deck()); tnTap(); const on = !!_tn, say = __deck(); dkDone(); const off = !_tn; dkStart(); const again = !!_tn; dkStop(); const stop = !_tn; dkStart(); tnTap(); const mute = !_tn && !state.data.u.tone; dkStop(); return { p, btn, on, say, off, again, stop, mute }; });
      ok('the tone: in the pace of your own sets, on with a tap, silent when the set ends, back on the next set, off again with a tap', a.p.ok && a.p.sec >= 1.6 && a.p.sec <= 6.5 && a.btn && a.on && /s a rep/.test(a.say) && a.off && a.again && a.stop && a.mute, a);
    }, { seed: 'lab' }),
  ],
  show: () => [
    page('future', async (ev) => {
      const a = await ev(async () => { const D = fuData(), a0 = fuAt(D, 0), a3 = fuAt(D, 3), a6 = fuAt(D, 6), k = Object.keys(D.F), wide = k.every((q) => a6[q].hi - a6[q].lo >= a3[q].hi - a3[q].lo - 1e-9 && a3[q].hi - a3[q].lo >= a0[q].hi - a0[q].lo - 1e-9), cap = k.every((q) => Math.abs(a6[q].mid / D.L[q] - 1) <= FU.cap[q] + 1e-6), start = k.every((q) => Math.abs(a0[q].mid - D.L[q]) < 1e-6); openFuture(); await __wait(() => _fu && _fu.pic); const t = __sheet(); fuSeek(4); await new Promise((r) => setTimeout(r, 120)); return { k, wide, cap, start, note: !!state.data.fut, bad: __bad(t), pic: !!_fu.pic, hand: _fu.hand, m: _fu.m }; });
      ok('six months ahead: starts at your last check-in, the range widens with time and stays under what people really change; the photo is there', a.k.length >= 4 && a.wide && a.cap && a.start && a.note && !a.bad && a.pic && a.m === 4, a);
      const b = await ev(() => { const g = state.data.fut, D = fuData(), m = {}; Object.keys(g.v).forEach((k) => { m[k] = (g.v[k][0] + g.v[k][1]) / 2; }); const h = state.data.u.measurements.history; state.data.fut = { ...g, t: now() - 30 * 864e5 }; h.unshift({ ...h[0], ...m, date: new Date(now()).toISOString() }); save(); const c = fuCheck(fuData()); return { c, n: Object.keys(m).length, had: D.ok }; });
      ok('next time it shows how good the last guess was', b.c && b.c.in === b.c.l.length && b.c.l.length >= 4, b);
    }),
    page('film', async (ev) => {
      const a = await ev(async () => {
        await cvReady(); const out = []; for (const [k, off] of [['y', 0], ['m', 0], ['m', -1]]) { _rpl = null; openFilm(k, off); await __wait(() => _rpl && _rpl.D && _rpl.D.sc); const D = _rpl.D, c = document.createElement('canvas'); c.width = 216; c.height = 270; const x = c.getContext('2d', { willReadFrequently: true }), seen = new Set(); let blank = 0; for (let i = 0; i <= 14; i++) { x.save(); x.scale(0.2, 0.2); fmFrame(x, D, i / 14); x.restore(); const d = x.getImageData(0, 0, 216, 270).data; let lit = 0, h = 0; for (let q = 0; q < d.length; q += 40) { if (d[q] + d[q + 1] + d[q + 2] > 150) lit++; h = (h * 31 + d[q]) | 0; } seen.add(h); if (lit < 12) blank++; } out.push({ k, off, ms: D.ms, sc: D.sc.length, seen: seen.size, blank, ph: (D.ph || []).length, bad: __bad(__sheet()) }); } return out;
      });
      ok('the film: about half a minute for a year and under 21 seconds for a month, every moment draws something new, photos inside, also for an earlier month', a.every((f) => f.seen >= 12 && f.blank <= 2 && !f.bad) && a[0].ms > 24000 && a[0].ms < 36000 && a[1].ms > 9000 && a[1].ms < 21000 && a[2].ms < 21000 && a[0].ph >= 3, a);
      const b = await ev(async () => { shPhSet(0); _rpl = null; openFilm('y'); await __wait(() => _rpl && _rpl.D && _rpl.D.sc); const n = (_rpl.D.ph || []).length, sc = _rpl.D.sc.map((s) => s.k || s[0]); shPhSet(1); return { n, sc }; });
      ok('Without photos leaves every photo out', b.n === 0, b);
      const c = await ev(async () => { const D = smData(), sets = state.data.workouts.filter((w) => !w.quick && new Date(w.date).getTime() >= D.A[0].k).length, n = D.A.reduce((s, q) => s + q.n, 0); openLand(); await __wait(() => _sm); await new Promise((r) => setTimeout(r, 2100)); const cv = document.getElementById('smc'), r = cv.getBoundingClientRect(); smTap({ clientX: r.left + r.width * 0.9, clientY: r.top + 50 }); return { sets, n, w: D.A.length, say: document.getElementById('smi').textContent, pic: _sm.pic.length }; });
      ok('the landscape holds 52 weeks and every workout in them, and a tap tells the week', c.w === 52 && c.n === c.sets && /Week of/.test(c.say) && c.pic >= 2, c);
      const d = await ev(async () => { openMonth(); await __wait(() => document.querySelectorAll('.mo-s canvas').length > 5); const pg = document.querySelectorAll('.mo-s canvas').length, t = __sheet(); shPhSet(0); closeSheet(); openMonth(); const no = document.querySelectorAll('.mo-s canvas').length; shPhSet(1); return { pg, no, hub: /The month as a film/.test(t) && /yearbook/.test(t) && /landscape/i.test(t) && /six months/.test(t) }; });
      ok('the month has a page with your photos when there are any, and leads to the film, the landscape, the figure and the book', d.pg === d.no + 1 && d.hub, d);
    }),
    page('book', async (ev) => {
      const a = await ev(async () => { openBook(); const done = await __wait(() => _yb && _yb.ok, 20000); const pg = []; for (const b of _yb.b) pg.push(new Uint8Array(await b.arrayBuffer())); const pdf = pdfMake(pg, YB.W, YB.H), u = pdf instanceof Blob ? new Uint8Array(await pdf.arrayBuffer()) : pdf, s = Array.from(u, (c) => String.fromCharCode(c)).join(''), xr = +(s.match(/startxref\s+(\d+)/) || [])[1], off = [...s.slice(xr).matchAll(/(\d{10}) 00000 n/g)].map((m) => +m[1]), good = off.every((o, i) => s.slice(o, o + 12).startsWith(`${i + 1} 0 obj`)); return { done, n: pg.length, jpg: pg.every((p) => p[0] === 0xff && p[1] === 0xd8), head: s.slice(0, 5), xref: s.slice(xr, xr + 4), good, objs: off.length, pages: (s.match(/\/Type ?\/Page\b(?!s)/g) || []).length, mb: u.length / 1e6 }; });
      ok('the yearbook is a valid PDF: one picture per page, right offsets, a size a phone can send', a.done && a.n >= 10 && a.jpg && a.head === '%PDF-' && a.xref === 'xref' && a.good && a.pages === a.n && a.mb < 12, a);
      const b = await ev(async () => { closeSheet(); openBook(); closeSheet(); await new Promise((r) => setTimeout(r, 700)); openBook(new Date(now()).getFullYear() - 1); const d = await __wait(() => _yb && _yb.ok, 20000); return { d, y: _yb.y, bad: __bad(__sheet()) }; });
      ok('closing it halfway stops the work, and last year has its own book', b.d && !b.bad, b);
    }),
  ],
};
const part = A.part ? [A.part] : Object.keys(PARTS);
for (const p of part) await Promise.all(PARTS[p]());
const bad = checks.filter((c) => !c.pass);
console.log(JSON.stringify({ part: A.part || 'all', width: A.width || 393, passed: checks.length - bad.length, of: checks.length, failed: bad, errors, ...(A.v ? { checks: checks.map((c) => c.name) } : {}) }, null, 1));
process.exit(bad.length || errors.length ? 1 : 0);
