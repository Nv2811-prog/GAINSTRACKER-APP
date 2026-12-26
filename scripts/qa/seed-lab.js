// QA seed for the Lab (wave 13): what the fixture lacks. Clock times and rests on every set, sleep, morning answers, pain notes, food, weigh-ins, tape
// measurements, a habit, truth sets and answers about the amount of work. Deterministic (a small seeded generator), and it only adds: no set changes weight or reps.
(() => {
  const d = state.data, DAY = 864e5, NOW = now();
  let x = 20261; const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647, pick = (l) => l[Math.floor(rnd() * l.length)];
  const key = (t) => tkKey(t), r1 = (v) => Math.round(v * 10) / 10;
  d.workouts = d.workouts.map((w) => {
    const end = new Date(w.date).getTime(); let t = end - (w.duration || 3600) * 1000 + 240e3; const step = ((w.duration || 3600) * 1000 - 300e3) / Math.max(1, w.exercises.reduce((a, e) => a + e.sets.length, 0));
    return { ...w, exercises: w.exercises.map((e) => ({ ...e, sets: e.sets.map((s, i) => { const rest = i ? Math.round(75 + rnd() * 130) : 0, len = 24 + Math.round(rnd() * 22); t += step; return { ...s, t: Math.round(t), st: Math.round(t - len * 1000), len, ...(i ? { rest } : {}) }; }) })) };
  });
  const sl = [], food = {}, bw = [], late = {}, morn = {};
  for (let i = 40; i >= 0; i--) {
    const t = NOW - i * DAY, k = key(t), bad = rnd() < 0.3, h = r1(bad ? 5.6 + rnd() : 7 + rnd() * 1.4);
    sl.push({ date: new Date(new Date(t).setHours(8, 0, 0, 0)).toISOString(), hours: h, quality: bad ? 2 : 4 }); if (i) late[k] = bad ? 1 : 0;
    if (i && i < 32) food[k] = { water: 8, items: [{ n: 'Oats', k: 303, p: 11, c: 54, f: 5, h: 8 }, { n: 'Greek yogurt', k: 100, p: 17, c: 6, f: 0.7, h: 8 }, { n: 'Chicken breast', k: 495, p: 93, c: 0, f: 11, h: 13 }, { n: 'White rice', k: 615, p: 12, c: 135, f: 1, h: 13 }, { n: 'Whey shake', k: 120, p: 24, c: 3, f: 2, h: 17 }, { n: 'Dinner', k: Math.round(1050 + rnd() * 260), p: 48, c: 90, f: 38, h: 19 }] };
    if (i % 3 === 0 && i < 34) bw.push({ date: new Date(t).toISOString(), kg: r1(84.6 - (34 - i) * 0.018 + (rnd() - 0.5) * 0.5) });
  }
  d.sleepLog = sl; d.foodLog = food; d.bwLog = bw.reverse(); d.trackers = [{ id: 'qalate', name: 'Late screen', type: 'yn', ic: 'moon' }]; d.trackLog = { qalate: late };
  d.workouts.slice(1, 16).forEach((w) => { const t = new Date(w.date).getTime() + DAY, a = {}; Object.keys(wkMuscles(w)).filter((m) => MNAME[m]).slice(0, 5).forEach((m) => { a[m] = pick([0, 1, 1, 2]); }); if (t < NOW - 6 * 36e5) morn[key(t)] = a; });
  d.morn = morn;
  const press = d.workouts.flatMap((w) => w.exercises).find((e) => /press/i.test(e.name)) || d.workouts[0].exercises[0];
  d.pain = [{ t: NOW - 20 * DAY, z: 'shr', lv: 1, ex: press.name, w: 80, r: 8 }, { t: NOW - 9 * DAY, z: 'shr', lv: 2, ex: press.name, w: 82.5, r: 6 }, { t: NOW - 4 * DAY, z: 'knl', lv: 1, ex: 'Leg Extension', w: 80, r: 8 }];
  d.truth = [{ t: NOW - 24 * DAY, ex: press.name, left: 2, real: 4 }, { t: NOW - 3 * DAY, ex: 'Leg Extension', left: 2, real: 3 }];
  d.wkFeel = [{ t: NOW - 8 * DAY, m: 'chest', v: -1 }, { t: NOW - 4 * DAY, m: 'chest', v: -1 }, { t: NOW - 4 * DAY, m: 'back', v: 0 }];
  const me = (n, c, w, a, th, nk, hp) => ({ date: new Date(NOW - n * DAY).toISOString(), chest: c, waist: w, leftArm: a, rightArm: a + 0.4, leftThigh: th, rightThigh: th + 0.3, neck: nk, hips: hp }), h = [me(2, 108.5, 84, 38.6, 60.5, 39.5, 98), me(30, 107, 85.5, 38, 59.6, 39.4, 98.6), me(58, 105.5, 87.5, 37.2, 58.4, 39.2, 99.5)];
  d.u.measurements = { ...h[0], history: h }; delete d.u.measurements.date; d.u.height = 182;
  d.u.nutrition = { sex: 'm', goal: 'lean', bw: 84, height: 182, age: 27, activity: '1.55', ...calcFuel({ sex: 'm', goal: 'lean', bw: 84, height: 182, age: 27, activity: 1.55 }) };
  if (typeof bumpHist === 'function') bumpHist(); try { _histVer++; } catch (e) { /* the counter may be renamed */ }
  save(); render();
})();
