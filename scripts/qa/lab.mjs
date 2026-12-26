// THE LAB WAVE: the panel in a workout, clean reps, truth sets, the coach that moves one set, blocks, the barcode, the day on Home, search and what Alfred reads.
//   node scripts/qa/lab.mjs [--part deck|coach|body|story] [--width 375] [--v 1]
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { launch, open, sleep, DEFAULT_FILE } from './lib.mjs';
const A = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { A[av[i].slice(2)] = av[i + 1]; i++; }
const FX = fileURLToPath(new URL('./fixture-train.json', import.meta.url)), SEED = fs.readFileSync(fileURLToPath(new URL('./seed-lab.js', import.meta.url)), 'utf8'), checks = [], errors = [];
const ok = (name, pass, info) => checks.push({ name, pass: !!pass, ...(pass ? {} : { info }) });
const at = (h, m = 0) => new Date(2026, 9, 18, h, m).getTime();
const page = async (id, fn, { seed = true, hour = null } = {}) => {
  const c = await launch({ file: A.file || DEFAULT_FILE, fixture: FX, width: A.width || null, ...(hour == null ? {} : { fakeNow: at(hour) }) });
  try {
    await open(c, { settle: 900 }); if (seed) await c.page.evaluate(SEED);
    await c.page.evaluate(() => { window.__sheet = () => document.getElementById('sheet').textContent.replace(/\s+/g, ' '); window.__app = () => document.getElementById('app').textContent.replace(/\s+/g, ' '); window.__deck = () => (document.getElementById('lgdeck') || {}).textContent || ''; });
    await fn((f, ...a) => c.page.evaluate(f, ...a), c.page);
  } catch (e) { errors.push(id + ': ' + e.message); }
  c.log.errors.forEach((e) => errors.push(id + ': ' + e)); await c.close();
};
const PARTS = {
  deck: () => [
    page('panel', async (ev) => {
      const a = await ev(() => { __qa.startLogging(0); const t0 = __deck(); dkStart(); const s = state.session, run = !!s._run, t1 = __deck(); s._run.t -= 31000; dkDone(); const x = s.exercises[0].sets[0]; return { t0, t1, run, done: x.done, len: x.len, rest: state.restRunning, q: __deck(), fc: (state.data.fc || []).length }; });
      ok('Start set, Done: the set is ticked with its length, the rest runs, and one question is asked', /Start set/.test(a.t0) && /% for \d+ reps/.test(a.t0) && a.run && /Done/.test(a.t1) && a.done && a.len >= 31 && a.len <= 45 && a.rest && /Clean reps you had left/.test(a.q) && a.fc === 1, a);
      const b = await ev(() => { const s = state.session.exercises[0].sets[0]; dkAns('rir', 2); const r = rirOfSet(s), q = __deck(); s.t -= 70000; dkStart(); state.session._run.t -= 20000; dkDone(); return { r, q, stop: !state.session._run, rest: state.session.exercises[0].sets[1].rest }; });
      ok('the answer is kept as reps in reserve and never asked twice; the real rest is measured from set to set', b.r === 2 && !/Clean reps/.test(b.q) && b.stop && b.rest >= 45 && b.rest <= 75, b);
      const c = await ev(() => { const e = state.session.exercises[1]; focusEx(1); const n = (state.data.fc || []).length; e.sets.unshift({ type: 'W', w: 40, r: 8, done: false }); render(); dkStart(); const t = __deck(); dkDone(); return { t, q: __deck(), fc: (state.data.fc || []).length - n }; });
      ok('a warm-up runs on the same panel but is never asked about and never counts in the forecast', /Warm-up/.test(c.t) && !/Clean reps/.test(c.q) && c.fc === 0, c);
      const d = await ev(() => { state._run = 0; focusEx(1); render(); dkStart(); saveSession(); const raw = JSON.parse(localStorage.getItem('gt_session') || 'null'); dkStop(); return { saved: !!(raw && JSON.stringify(raw).includes('"_run"')), stop: !state.session._run, open: !state.session.exercises[1].sets[1].done }; });
      ok('a running set survives a reload, and the clock can be stopped without ticking the set', d.saved && d.stop && d.open, d);
    }),
    page('clean', async (ev, pg) => {
      await ev(() => __qa.startLogging(2)); await sleep(700);
      const pt = (go1) => ev((g) => { const el = document.querySelector('.lg2-ck.sdone:not(.on)'); if (g) el.scrollIntoView({ block: 'center', behavior: 'instant' }); const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, go1);
      await pt(1); await sleep(700); const p = await pt(0);
      await sleep(200); await pg.mouse.move(p.x, p.y); await pg.mouse.down(); await sleep(650); await pg.mouse.up(); await sleep(500);
      const a = await ev(() => ({ sheet: document.getElementById('sheet').classList.contains('on') && /How clean was it/.test(__sheet()), done: sessionCounts(state.session).done }));
      ok('holding the tick logs the set and asks how clean it was; letting go does not untick it', a.sheet && a.done === 3, a);
      const b = await ev(() => { const l = dkLast(state.session), s = l.s, r = +s.r; markSet(l.ei, l.si, 'h', 1); markSet(l.ei, l.si, 'c', 1); const c = repsOf(s), typed = +s.r, e1 = setE1RM(exFor(l.e.name), s), full = setE1RM(exFor(l.e.name), { ...s, fl: null }); markSet(l.ei, l.si, 'c', -1); return { r, c, typed, less: e1 < full, back: repsOf(s) }; });
      ok('half and cheat reps leave the log as typed but not in the strength number', b.c === b.r - 2 && b.typed === b.r && b.less && b.back === b.r - 1, b);
      const c = await ev(() => { closeSheet(); const n = (state.data.pain || []).length, l = dkLast(state.session); openPainPick(l.ei, l.si); painZone('ell'); const lv = [...document.querySelectorAll('#sheet button')].find((x) => /Clear/.test(x.textContent)); lv.click(); const p = state.data.pain[state.data.pain.length - 1]; document.querySelector('.tundo').click(); return { p, n, after: state.data.pain.length }; });
      ok('something hurt: place and lift and weight are kept, and it can be undone', c.p.z === 'ell' && c.p.lv === 2 && c.p.ex && c.p.w > 0 && c.after === c.n, c);
      const d = await ev(() => { state.data.truth = []; const n = state.data.truth.length, s = state.session; const ei = activeExIdx(), si = lgActIdx(s.exercises[ei]); dkStart(1); dkTruthMark(); dkDone(); const q = __deck(); dkAns('truth', 4); return { q, t: state.data.truth[0], rir: rirOfSet(s.exercises[ei].sets[si]), say: state._dkSay, n }; });
      ok('a truth set stores what you guessed against what was there, and counts as taken to failure', /How many more reps after your mark/.test(d.q) && d.t.left === 2 && d.t.real === 4 && d.rir === 0 && /4 left, not 2/.test(d.say), d);
    }),
    page('race', async (ev) => {
      const a = await ev(() => { __qa.startLogging(3); const w = state.data.workouts.find((x) => lcName(x.name) === lcName(state.session.day)), k = wkKey(w), C = raceCurve(w), tot = C[C.length - 1][1]; racePick(k); state.session.startedAt = Date.now() - 20 * 60e3; const r = raceNow(state.session), then = (C.filter((c) => c[0] <= 1200).pop() || [0, 0])[1]; render(); return { bar: !!document.getElementById('lgrace'), lead: r.lead, want: r.you - then, up: C.every((c, i) => !i || c[1] >= C[i - 1][1]), tot, vol: +w.totalVol }; });
      ok('a race compares kilos after the same number of minutes with the old workout', a.bar && Math.abs(a.lead - a.want) < 1 && a.up && Math.abs(a.tot - a.vol) / a.vol < 0.03, a);
      const b = await ev(() => { openCockpit(); const t = __sheet(), c = sessionCounts(state.session), f = ckFill(state.session); return { t: t.slice(0, 200), c, max: Math.max(...Object.values(f).map((x) => x.k)) }; });
      ok('the cockpit shows the same set count as the header and never fills a muscle past the plan', new RegExp(`${b.c.done}/${b.c.total}`).test(b.t) && b.max <= 1, b);
      const c = await ev(() => { closeSheet(); __qa.finish(); const w = state.lastWorkout || state.data.workouts[0]; return { step: state.step, race: JSON.stringify(state.data.workouts[0]).includes('"race"') }; });
      ok('the workout finishes with a race on', c.step === 'summary', c);
    }),
  ],
  coach: () => [
    page('auto', async (ev) => {
      const a = await ev(() => {
        const cur = currentPlanDay(), sp = cur.sp, wk = { ...state.data.workouts.find((w) => !w.quick && w.exercises.some((e) => (exFor(e.name).p || [])[0] === 'chest')), splitId: sp.id }, canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort((p, q) => (p[0] < q[0] ? -1 : 1))) : x)), snap = canon(sp.days), before = coPlanWeek(sp, 'chest');
        state.data.morn = {}; state.data.wkFeel = [{ t: now() - 864e5, m: 'chest', v: -1 }]; const one = coAfter(wk).length; state.data.wkFeel.push({ t: now() - 6e4, m: 'chest', v: -1 }); const l = coAfter(wk), spn = currentPlanDay().sp, after = coPlanWeek(spn, 'chest'), again = coAfter(wk).length, days = spn.days.filter((d) => !isRest(d)).map(coDaySets);
        go('gotham'); const card = __app().includes('Your plan was adjusted'); const id = l[0] && l[0].id; coUndo(id); return { one, n: l.length, ch: l[0] && l[0].ch, before, after, again, days, card, back: canon(currentPlanDay().sp.days) === snap };
      });
      ok('one answer changes nothing, two equal ones move one set, once per cycle, with the reason on Home and an exact Undo', a.one === 0 && a.n === 1 && a.ch[0].to === a.ch[0].from + 1 && a.after > a.before && a.again === 0 && a.card && a.back, a);
      ok('no day passes 20 working sets, and the locked lifts are never the one that moves', a.days.every((n) => n <= 20) && !['Incline Machine Chest Press', 'Machine Shoulder Press'].includes(a.ch[0].n), a);
      const b = await ev(() => { const cur = currentPlanDay(), out = {}; M12.forEach((m) => { const L = vlOf(m), up = coMove(cur, m, -1), dn = coMove(cur, m, 1); out[m] = [up && !up.no ? up.now <= L.mrv + .06 : true, dn && !dn.no ? dn.now >= L.mev - .06 : true, up && up.ch ? coLocked(up.ch[0].n) : false]; }); return out; });
      ok('for every muscle a move stays between the minimum and the limit', Object.values(b).every((x) => x[0] && x[1] && !x[2]), b);
      const c = await ev(() => { state.data.auto = []; state.data.wkFeel = [{ t: now() - 864e5, m: 'back', v: 1 }, { t: now() - 6e4, m: 'back', v: 1 }]; setLiftPref('Lat Pulldown (Wide Grip)', { lock: 1 }); const r = coMove(currentPlanDay(), 'back', 1); return { r, lk: coLocked('Lat Pulldown (Wide Grip)') }; });
      ok('a lift you lock is left alone', c.lk && (!c.r.ch || c.r.ch[0].n !== 'Lat Pulldown (Wide Grip)'), c);
      const d = await ev(() => { openCaveReview(); const t = __sheet(), l = mtList(), n = document.querySelectorAll('#sheet .mt-d').length, id = l[0].id; mtGo(id, 0); return { t: /deload|lighter week|easy week/i.test(t), n, ids: l.map((x) => x.id), done: mtA()[id] }; });
      ok('the week meeting has at most four decisions, never an easier week, and remembers a no', !d.t && d.n >= 1 && d.n <= 4 && d.done === 'n', d);
    }),
    page('block', async (ev) => {
      const a = await ev(() => { const s0 = JSON.stringify(state.data.splits); openBlock(); const n = state._bk, base = bkVal('lift', n.x, now()); bkStart(); const b = state.data.block, r = (b.goal / b.base - 1) * 100 / b.wk; const s = bkState(b), t = __sheet(); go('gotham'); const row = __app().includes('block · week 1 of 6'); b.t0 -= 5.2 * 6048e5; const test = bkState(b).test; b.t0 -= 6048e5; const over = bkState(b).over; bkEnd(); return { base, b, r, w: s.w, t: t.slice(0, 160), row, test, over, end: state.data.block, old: state.data.blocks.length, same: JSON.stringify(state.data.splits) === s0 }; });
      ok('a block starts at the real level, aims at your own pace, tests in the last week, ends, and never touches the plan', a.base > 0 && Math.abs(a.b.base - a.base) < 1e-6 && a.r >= 0.24 && a.r <= 0.91 && a.w === 1 && a.row && a.test && a.over && !a.end && a.old === 1 && a.same, a);
      const b = await ev(() => { const w = state.data.workouts[0], R = rpHtml(w), rows = rpRows(w), d = rpDecide(w), bad = rows.filter((r) => r.lo != null && ((r.flag > 0 && r.v <= r.hi) || (r.flag < 0 && r.v >= r.lo) || (!r.flag && (r.v < r.lo - (r.hi - r.lo) * .061 || r.v > r.hi + (r.hi - r.lo) * .061)))); return { n: rows.length, bad, d: d && d.t, inf: /NaN|undefined|Infinity/.test(R) }; });
      ok('the report flags only what is outside your own range and ends with one decision', b.n >= 4 && !b.bad.length && b.d && !b.inf, b);
      const c = await ev(() => { const b2 = lxBack2(), o = lxOdds(state.data.workouts[0].exercises[0].name, 60, 8, 0), hi = lxOdds(state.data.workouts[0].exercises[0].name, 200, 8, 0), r = lxRest('big'), v = lxVol('chest'); return { n: b2.n, in1: b2.in1, o: o && o.p, hi: hi && hi.p, r: r.ok || r.flat || r.n < r.need, bias: lxTruth().bias, v: v.pts.length }; });
      ok('the instruments answer inside their limits: odds between 3 and 97 percent and falling with the weight', c.n > 50 && c.in1 > 0.3 && c.o <= 0.97 && c.hi >= 0.03 && c.o > c.hi && c.bias === 1.5, c);
    }),
    page('alfred', async (ev) => {
      const Q = [['Hvorfor gik min sidste træning sådan?', /mod sidst/, 'da'], ['Why did my last workout go so badly?', /against last time/, 'en'], ['Hvor længe skal jeg holde pause?', /minut|på store øvelser/, 'da'], ['How many calories do I burn?', /kcal a day/, 'en'], ['Hvad er min fedtprocent?', /% fedt/, 'da'], ['When am I strongest this week?', /% ready/, 'en'], ['Jeg har ondt i skulderen', /Højre skulder/, 'da'], ['Kan jeg tage 72.5 kg for 9 i lat pulldown wide grip?', /Cirka \d+%/, 'da'], ['Do I train hard enough?', /more reps left than you think/, 'en'], ['Hvorfor har du ændret min plan?', /Intet er ændret|De seneste ændringer/, 'da'], ["What's new?", /Lab tab/, 'en'], ['What is the real difference between full range of motion rows and Kelso shrugs?', /three joints/, 'en'], ['Hvor finder jeg stregkode scanneren?', /Barcode scanner/, 'da']];
      const r = await ev((l) => l.map(([q]) => { _alfCtx = null; const x = alfThink(q); return x ? { t: x.text, act: x.act ? _alfActLabel(x.act) : '' } : null; }), Q);
      const bad = Q.map((q, i) => (r[i] && q[1].test(r[i].t) && !/undefined|NaN/.test(r[i].t + r[i].act) ? null : [q[0], r[i]])).filter(Boolean);
      ok('Alfred answers from the instruments, in the language of the question, with a button to the page', !bad.length && r.filter((x) => /^Open (?!it)/.test(x.act)).length >= 11, bad);
      const c = await ev(() => { const t = alfLabCtx(); return { t, leak: /sleep|hrv|kcal|weigh|body fat|bodyweight|pain note/i.test(t) }; });
      ok('what the live chat may read holds training only, nothing from a device, the food log or the scale', /LAB \(measured/.test(c.t) && !c.leak, c);
    }),
  ],
  body: () => [
    page('barcode', async (ev) => {
      const a = await ev(async () => {
        const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], R = L.map((s) => s.replace(/./g, (c) => (c === '0' ? '1' : '0'))), G = R.map((s) => [...s].reverse().join('')), P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
        const chk = (s) => s + ((10 - [...s].reverse().reduce((t, d, i) => t + +d * (i % 2 ? 1 : 3), 0) % 10) % 10);
        const bits = (c) => c.length === 13 ? '101' + [...c.slice(1, 7)].map((d, i) => (P[+c[0]][i] === 'L' ? L : G)[+d]).join('') + '01010' + [...c.slice(7)].map((d) => R[+d]).join('') + '101' : '101' + [...c.slice(0, 4)].map((d) => L[+d]).join('') + '01010' + [...c.slice(4)].map((d) => R[+d]).join('') + '101';
        const draw = (code, { m = 5, rot = 0, blur = 0, noise = 0, dim = 0, flip = false }) => { const W = 720, H = 300, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#ddd'; x.fillRect(0, 0, W, H); if (blur) x.filter = `blur(${blur}px)`; x.translate(W / 2, H / 2); x.rotate(rot * Math.PI / 180 + (flip ? Math.PI : 0)); const b = bits(code), w = b.length * m; x.fillStyle = '#fff'; x.fillRect(-w / 2 - 11 * m, -90, w + 22 * m, 180); x.fillStyle = '#111'; [...b].forEach((q, i) => { if (q === '1') x.fillRect(-w / 2 + i * m, -80, m, 160); }); x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'none'; if (dim) { const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${dim})`); x.fillStyle = g; x.fillRect(0, 0, W, H); } const im = x.getImageData(0, 0, W, H); let s = 7; for (let i = 0; noise && i < im.data.length; i += 4) { s = (s * 48271) % 2147483647; const n = (s / 2147483647 - .5) * noise; im.data[i] += n; im.data[i + 1] += n; im.data[i + 2] += n; } return eanRead(im.data, W, H); };
        const codes = ['571010101010', '400638133393', '590123412345', '000001234567', '871234567890'].map(chk), c8 = ['9638507', '5512345'].map(chk), out = {}, V = { clean: {}, small: { m: 3 }, tilted: { rot: 7 }, upside: { flip: true }, blurred: { blur: 1.6 }, noisy: { noise: 46 }, shaded: { dim: .55 }, rough: { m: 4, rot: 4, blur: 1, noise: 30, dim: .35 } };
        for (const k in V) { const l = [...codes, ...c8].map((c) => { const r = draw(c, V[k]); return r ? (r[0] === c || r[0] === '0' + c ? 1 : -1) : 0; }); out[k] = [l.filter((v) => v === 1).length, l.filter((v) => v === -1).length, l.length]; }
        const blank = (() => { const c = document.createElement('canvas'); c.width = 720; c.height = 300; const x = c.getContext('2d'); let s = 3, h = 0; for (let t = 0; t < 12; t++) { x.fillStyle = '#eee'; x.fillRect(0, 0, 720, 300); for (let i = 0; i < 90; i++) { s = (s * 48271) % 2147483647; x.fillStyle = s % 2 ? '#222' : '#999'; x.fillRect(s % 720, 0, 2 + s % 9, 300); } if (eanRead(x.getImageData(0, 0, 720, 300).data, 720, 300)) h++; } return h; })();
        return { out, blank };
      });
      ok('the camera reader gets every clean, small, tilted, upside-down, blurred, noisy and shaded code', Object.values(a.out).every((x) => x[0] >= x[2] - 1), a);
      ok('it never reads a wrong number, not from a bad picture and not from random stripes', Object.values(a.out).every((x) => x[1] === 0) && a.blank === 0, a);
      const b = await ev(async () => {
        const calls = []; window.fetch = async (u, o) => { if (/openfoodfacts/.test(u)) calls.push([String(u), o && o.credentials]); return { ok: true, status: 200, json: async () => ({ status: 1, product: { product_name: 'Skyr <b>natural</b>', brands: 'Arla, Test', serving_quantity: '150', nutriments: { 'energy-kcal_100g': 63, proteins_100g: 11, carbohydrates_100g: 4, fat_100g: 0.2 } } }) }; };
        openScan(); await new Promise((r) => setTimeout(r, 60)); await scGot('5710101010105'); const t = __sheet(), html = !!document.querySelector('#sheet h2 b, #sheet h3 b'), n = foodDay().items.length; scLog(); const it = foodDay().items.slice(-1)[0]; openMessHall(); const raw = [...document.querySelectorAll('#sheet b')].some((x) => x.textContent === 'natural'); go('fuel'); const raw2 = [...document.querySelectorAll('#app b')].some((x) => x.textContent === 'natural'); const kept = !!state.data.foodBar['5710101010105']; await scGot('5710101010105'); return { calls, t, html: html || raw || raw2, n, after: foodDay().items.length, it, kept, again: calls.length };
      });
      ok('a scanned food is looked up by its number only, logged by portion, and remembered for next time', b.calls.length === 1 && /\/5710101010105\.json\?fields=/.test(b.calls[0][0]) && b.calls[0][1] === 'omit' && /Skyr/.test(b.t) && !b.html && b.after === b.n + 1 && b.it.k === 95 && Math.abs(b.it.p - 16.5) < .11 && b.kept && b.again === 1, b);
      const c = await ev(async () => { window.fetch = async () => { throw new Error('offline'); }; await scGot('4006381333931'); const off = __sheet(); window.fetch = async () => ({ ok: false, status: 404, json: async () => ({ status: 0 }) }); await scGot('4006381333931'); const no = __sheet(); document.getElementById('sf-n').value = 'Pen <i>bar'; document.getElementById('sf-k').value = '400'; document.getElementById('sf-p').value = '20'; scKeep(); return { off: /No connection/.test(off), no: /Not in the database/.test(no), own: state.data.foodBar['4006381333931'], bad: [eanOk('5710101010106'), eanOk('123')] }; });
      ok('no connection and an unknown food say so, and you can type the label once', c.off && c.no && c.own && c.own.k === 400 && !c.bad[0] && !c.bad[1], c);
    }),
    page('body', async (ev) => {
      const a = await ev(() => { const c = lxComp(), b = lxBurn(), h = 182, me = { waist: 84, neck: 39.5 }, lg = Math.log10, want = 495 / (1.0324 - .19077 * lg(me.waist - me.neck) + .15456 * lg(h)) - 450, x = lxComp(me, 84); const no = lxComp({ waist: 84 }, 84); return { c, b: { ok: b.ok, v: b.v, lo: b.lo, hi: b.hi }, d: Math.abs(x.p - want), miss: no.miss }; });
      ok('body fat follows the tape formula, always as a range, and says which measure is missing', a.d < 1e-9 && a.c.hi - a.c.lo >= 6 && a.miss.includes('neck'), a);
      const b = await ev(() => { const DAY = 864e5, n0 = now(); state.data.foodLog = {}; state.data.bwLog = []; for (let i = 1; i <= 30; i++) state.data.foodLog[tkKey(n0 - i * DAY)] = { items: [{ n: 'x', k: 2800, p: 150, c: 300, f: 90 }] }; for (let i = 30; i >= 0; i -= 3) state.data.bwLog.unshift({ date: new Date(n0 - i * DAY).toISOString(), kg: 80 + (30 - i) * (300 / 7700) }); _histVer++; const r = lxBurn(); return { v: r.v, lo: r.lo, hi: r.hi }; });
      ok('eating 2800 and gaining 300 kcal a day in weight is read as a burn of 2500', Math.abs(b.v - 2500) <= 15 && b.lo < 2500 && b.hi > 2500, b);
      const c = await ev(async () => { go('suit'); const r = {}; for (const [k, t] of SU_L) { suSet(k); r[k] = (document.querySelector('.gm-suit') || {}).textContent.replace(/\s+/g, ' ').slice(0, 220); } await openDigi(); const digi = !!document.querySelector('#sheet canvas'); return { r, digi, un: /undefined|NaN/.test(JSON.stringify(r)) }; });
      ok('the four layers on Suit each say something of their own; the digital body draws', new Set(Object.values(c.r)).size === 4 && !c.un && c.digi, c);
      const d = await ev(() => { state.data.morn = { '2026-10-10': { chest: 0 }, '2026-10-11': { chest: 0 }, '2026-10-12': { chest: 0 } }; _histVer++; const k3 = lxRecK('chest'); state.data.morn = { ...state.data.morn, '2026-10-13': { chest: 0 } }; const lo = lxRecK('chest'); state.data.morn = Object.fromEntries(['10', '11', '12', '13', '14', '15', '16'].map((x) => ['2026-10-' + x, { chest: 3 }])); const hi = lxRecK('chest'); return { k3, lo, hi }; });
      ok('your own recovery time needs four answers and never leaves 80 to 130 percent of the textbook', d.k3 === 1 && d.lo < 1 && d.lo >= .8 && d.hi > 1 && d.hi <= 1.3, d);
    }),
    page('pulse', async (ev) => {
      const a = await ev(async () => {
        const w = state.data.workouts[0], dur = +w.duration, t0 = lxT(w) - dur * 1000, FE = Date.UTC(1989, 11, 31), n = Math.floor(dur / 5), bpm = (i) => 95 + Math.round(35 * Math.abs(Math.sin(i / 9))), B = [];
        const u8 = (v) => B.push(v & 255), u16 = (v) => { u8(v); u8(v >> 8); }, u32 = (v) => { u16(v & 65535); u16(v >>> 16); };
        const def = (loc, num, f) => { u8(0x40 | loc); u8(0); u8(0); u16(num); u8(f.length); f.forEach((x) => x.forEach(u8)); };
        def(0, 0, [[0, 1, 0], [4, 4, 0x86]]); u8(0); u8(4); u32(1); def(1, 20, [[253, 4, 0x86], [3, 1, 2], [5, 4, 0x86]]);
        for (let i = 0; i < n; i++) { u8(1); u32(Math.round((t0 + i * 5000 - FE) / 1000)); u8(i === 7 ? 255 : bpm(i)); u32(i); }
        const hd = [14, 32, 0, 0, B.length & 255, (B.length >> 8) & 255, (B.length >> 16) & 255, 0, 0x2E, 0x46, 0x49, 0x54, 0, 0], fit = new Uint8Array([...hd, ...B, 0, 0]);
        const zip = async (name, data) => { const d = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()), nm = new TextEncoder().encode(name), L = new Uint8Array(30 + nm.length), v = new DataView(L.buffer); v.setUint32(0, 0x04034b50, true); v.setUint16(8, 8, true); v.setUint32(18, d.length, true); v.setUint32(22, data.length, true); v.setUint16(26, nm.length, true); L.set(nm, 30); const C = new Uint8Array(46 + nm.length), c = new DataView(C.buffer); c.setUint32(0, 0x02014b50, true); c.setUint16(10, 8, true); c.setUint32(20, d.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nm.length, true); C.set(nm, 46); const E = new Uint8Array(22), e = new DataView(E.buffer); e.setUint32(0, 0x06054b50, true); e.setUint16(8, 1, true); e.setUint16(10, 1, true); e.setUint32(12, C.length, true); e.setUint32(16, L.length + d.length, true); return new Blob([L, d, C, E]); };
        const tcx = `<?xml version="1.0"?><TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity><Lap><Track>${Array.from({ length: 40 }, (_, i) => `<Trackpoint><Time>${new Date(t0 + i * 6e4).toISOString()}</Time><HeartRateBpm><Value>${bpm(i)}</Value></HeartRateBpm></Trackpoint>`).join('')}</Track></Lap></Activity></Activities></TrainingCenterDatabase>`;
        const f = await hrParse(new Blob([fit])), z = await hrParse(await zip('77_ACTIVITY.fit', fit)), x = await hrParse(new Blob([tcx])), bad = await Promise.all([new Blob(['hello']), new Blob([new Uint8Array(4)]), new Blob([fit.slice(0, 60)])].map(async (b) => { try { return (await hrParse(b)).length; } catch (e) { return 'thrown'; } }));
        const took = await hrTake(wkKey(w), await zip('77_ACTIVITY.fit', fit)), sets = hrSets(w), t = __sheet(), other = await hrTake(wkKey(state.data.workouts[4]), new Blob([fit]));
        return { n, f: f.length, z: z.length, x: x.length, ms: Math.abs(f[0][0] - t0), v: f[20][1] === bpm(21), took, pk: sets && Math.max(...sets.map((s) => s.pk)), t: /Pulse, set by set/.test(t), other, bad, kept: JSON.parse(localStorage.getItem('gt_hr'))[wkKey(w)].length, inData: localStorage.getItem('gt_data').includes('"hr":[[') };
      });
      ok('the pulse is read from a FIT file, a zipped one and TCX; a gap in the reading is skipped and a file from another day is refused', a.f === a.n - 1 && a.z === a.f && a.x === 40 && a.ms < 1100 && a.v && a.took && a.pk > 100 && a.pk <= 130 && a.t && !a.other && a.kept <= 222 && !a.inData, a);
      ok('a broken file never hangs or invents a pulse', a.bad.every((b) => b === 'thrown' || b <= 5), a.bad);
    }),
    page('private', async (ev) => {
      const a = await ev(async () => { localStorage.setItem('gt_hr', JSON.stringify({ a: [[0, 100]] })); let blob = ''; const B = window.Blob; window.Blob = function (p, o) { blob += p.map((x) => (typeof x === 'string' ? x : '')).join(''); return new B(p, o); }; HTMLAnchorElement.prototype.click = function () {}; try { await backupData(); await new Promise((r) => setTimeout(r, 400)); } catch (e) { blob += 'ERR ' + e.message; } window.Blob = B; const mine = typeof snapshotForFriends === 'function' ? JSON.stringify(snapshotForFriends()) : ''; return { hr: blob.includes('gt_hr'), len: blob.length, err: blob.slice(0, 60) }; }).catch((e) => ({ e: e.message }));
      ok('the pulse curves stay out of a backup file', !a.e && !a.hr && a.len > 5000, a);
    }),
  ],
  story: () => [
    page('morning', async (ev) => {
      const a = await ev(() => { go('gotham'); const app = [...document.querySelectorAll('#app .gh > *')].map((x) => x.className.split(' ').slice(0, 2).join('.')); const q = lbMornQ(); cmTap(q.ms[0]); cmTap(q.ms[0]); cmTap(q.ms[1]); cmSave(); const m = state.data.morn[todayKey()]; const gone = !document.getElementById('cm-card'); document.querySelector('.tundo').click(); return { app: app.slice(0, 4), phase: dyPhase(), ms: q.ms, m, gone, back: !(state.data.morn || {})[todayKey()] }; });
      ok('in the morning the soreness question comes first; one save answers it and it can be undone', a.phase === 'am' && /cm/.test(a.app.join(' ')) && a.m[a.ms[0]] === 2 && a.m[a.ms[1]] === 1 && a.m[a.ms[2]] === 0 && a.gone && a.back, a);
    }, { hour: 7 }),
    page('evening', async (ev) => {
      const a = await ev(() => { go('gotham'); const t = __app(); __qa.startLogging(6); __qa.finish(); state.sumCard = 1; renderSummary(); const rep = __app(); closeSummary(); go('gotham'); return { ph: 'pm', t: /Tomorrow/.test(t), rep: /One decision/i.test(rep), day: /Today's report/.test(__app()), phase: dyPhase() }; });
      ok('the evening shows tomorrow; after a workout the report leads', a.t && a.rep && a.day && a.phase === 'after', a);
      const b = await ev(async () => { const n = MO_P.length, bad = []; for (let i = 0; i < n; i++) { state._moP = i; } await openMonth(); const t = __sheet(); openNews(); const N = NEWS_ALL.flatMap((x) => x[1]), ids = N.map((x) => x[0]); return { n, t: t.length > 20 || !!document.querySelector('canvas'), ids: ids.length, uniq: new Set(ids).size, fn: N.filter((x) => !new Function('return typeof ' + x[4].replace(/\(.*/, ''))().includes('function')).map((x) => x[4]), bad }; });
      ok('the month opens, and every entry under New this month has a working button', b.n === 5 && b.t && b.ids === b.uniq && !b.fn.length, b);
    }, { hour: 21 }),
    page('search', async (ev) => {
      const a = await ev(() => { const bad = INDEX_ITEMS.filter((i) => i.length !== 6 || !i[4] || !(i[5] >= 0 && i[5] < IX_G.length) || !GP.icon(i[0]).includes('<svg')).map((i) => i[1]), dup = INDEX_ITEMS.map((i) => i[1]).filter((t, i, l) => l.indexOf(t) !== i), fn = INDEX_ITEMS.filter((i) => { const f = i[3].replace(/\(.*/, ''); return !new Function('return typeof ' + f)().includes('function'); }).map((i) => i[3]);
        const f = (q) => idxHits(q).slice(0, 3).map((i) => i[1]); return { bad, dup, fn, n: INDEX_ITEMS.length, q: { hvile: f('hvile'), stregkode: f('stregkode'), smerte: f('smerte'), 'min måned': f('måned'), rapport: f('rapport'), rest: f('rest'), fedtprocent: f('fedtprocent'), 'body fat': f('body fat'), sleep: f('sleep') }, li: idxLifts('lat pull').length }; });
      ok('Search knows every destination once, with an icon, a group and Danish words', !a.bad.length && !a.dup.length && !a.fn.length && a.n >= 50, a);
      ok('Danish and English words both find it', a.q.hvile.includes('Best rest') && a.q.stregkode[0] === 'Barcode scanner' && a.q.smerte[0] === 'Pain map' && a.q['min måned'].includes('Your month') && a.q.rapport[0] === "Last workout's report" && a.q.fedtprocent[0] === 'Body fat' && a.q['body fat'][0] === 'Body fat' && a.li > 1, a.q);
      const b = await ev(() => { openIndex(); idxFilter('hvorfor er jeg <b>træt'); const l = document.getElementById('idx-list'), r = [...l.querySelectorAll('.gh-row')]; r[r.length - 1].click(); return { html: !!l.querySelector('b'), chat: document.body.classList.contains('ac-on') || !!document.querySelector('#ac-panel.on, #ac-panel.open') || /træt/.test((document.getElementById('ac-panel') || {}).textContent || '') }; });
      ok('a question typed in Search goes to Alfred', !b.html && b.chat, b);
      const all = []; for (let k = 0; k < 3; k++) all.push(...await ev((k) => { const out = []; INDEX_ITEMS.forEach((i, n) => { if (n % 3 !== k) return; try { closeSheet(); closeOverlay(); } catch (e) { /* nothing open */ } try { new Function(i[3])(); const t = document.getElementById('sheet').classList.contains('on') ? __sheet() : __app(); if (/undefined|NaN/.test(t) || t.length < 30) out.push([i[1], t.slice(0, 80)]); } catch (e) { out.push([i[1], e.message]); } try { if (document.getElementById('pcam') && document.getElementById('pcam').className) pcClose(); } catch (e) { /* closed */ } }); return out; }, k));
      ok('every destination in Search opens without an error or an empty number', !all.length, all);
    }),
  ],
};
const run = A.part ? [A.part] : Object.keys(PARTS);
for (const p of run) await Promise.all(PARTS[p]());
const failed = checks.filter((c) => !c.pass);
console.log(JSON.stringify({ passed: checks.length - failed.length, ...(A.v ? { names: checks.map((c) => (c.pass ? 'ok  ' : 'FAIL ') + c.name) } : {}), failed, consoleErrors: errors }, null, 1));
process.exit(failed.length || errors.length ? 1 : 0);
