// QA seed for wave 14, on top of seed-lab.js: about 13 months of history (the fixture's eight weeks repeated backwards with lower weights, a summer break, some lifts taken out of order),
// a year of weigh-ins and tape, and five synthetic progress photos (drawn here, no person). Deterministic.
(() => {
  const d = state.data, DAY = 864e5, NOW = now();
  let x = 4711; const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647, r1 = (v) => Math.round(v * 10) / 10, r25 = (v) => Math.max(2.5, Math.round(v / 2.5) * 2.5);
  const base = d.workouts.slice(), old = [], span = 56;
  for (let b = 1; b <= 6; b++) for (const w of base) {
    const t0 = new Date(w.date).getTime() - b * span * DAY, ago = (NOW - t0) / DAY; if (ago > 150 && ago < 172 || rnd() < 0.1) continue;   // three weeks away in the summer
    const k = 1 - b * 0.045 + (rnd() - 0.5) * 0.02, ex = w.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => ({ ...s, w: s.w ? r25(s.w * k) : s.w, ...(s.t ? { t: s.t - b * span * DAY, st: s.st - b * span * DAY } : {}) })) }));
    if (ex.length > 3 && rnd() < 0.35) { const i = 1 + Math.floor(rnd() * 2), m = ex.splice(i, 1)[0]; m.sets = m.sets.map((s) => ({ ...s, r: s.r ? Math.max(3, Math.round(s.r - 0.8)) : s.r })); ex.push(m); }   // the machine was taken: later, and a rep worse
    old.push({ ...w, id: 'y' + b + '_' + (w.id || t0), date: new Date(t0).toISOString(), exercises: ex, volume: Math.round(ex.reduce((a, e) => a + e.sets.reduce((q, s) => q + (s.type === 'W' ? 0 : (+s.w || 0) * (+s.r || 0)), 0), 0)), prs: b % 2 && rnd() < 0.3 ? [ex[0].name] : [] });
  }
  d.workouts = base.concat(old).sort((a, b) => new Date(b.date) - new Date(a.date));
  const bw = (d.bwLog || []).slice(); for (let i = 40; i < 390; i += 6) bw.push({ date: new Date(NOW - i * DAY).toISOString(), kg: r1(84 - i * 0.012 + (rnd() - 0.5) * 0.7) }); d.bwLog = bw.sort((a, b) => new Date(b.date) - new Date(a.date));
  const h = d.u.measurements.history; [110, 170, 250, 330].forEach((n, i) => h.push({ date: new Date(NOW - n * DAY).toISOString(), chest: 104.6 - i * 0.7, waist: 88 + i * 0.3, leftArm: 36.8 - i * 0.4, rightArm: 37.2 - i * 0.4, leftThigh: 57.8 - i * 0.5, rightThigh: 58.1 - i * 0.5, neck: 39.1 - i * 0.1, hips: 99.6 + i * 0.2 }));
  const pic = (i) => {   // a gym wall and a drawn figure that gets a little broader
    const c = document.createElement('canvas'); c.width = 900; c.height = 1200; const g = c.getContext('2d'), bg = g.createLinearGradient(0, 0, 900, 1200); bg.addColorStop(0, '#6d747c'); bg.addColorStop(1, '#2b2f35'); g.fillStyle = bg; g.fillRect(0, 0, 900, 1200);
    g.fillStyle = 'rgba(255,255,255,.07)'; for (let q = 0; q < 9; q++) g.fillRect(q * 104, 0, 50, 1200); g.fillStyle = '#b98f72'; const w = 150 + i * 9;
    g.beginPath(); g.ellipse(450, 250, 62, 80, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(450 - w, 390); g.quadraticCurveTo(450, 330, 450 + w, 390); g.lineTo(450 + 105, 760); g.lineTo(450 - 105, 760); g.fill(); g.fillRect(450 - w - 52, 385, 58, 370); g.fillRect(450 + w - 6, 385, 58, 370); g.fillStyle = '#23282f'; g.fillRect(345, 750, 95, 450); g.fillRect(460, 750, 95, 450);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 40px sans-serif'; g.fillText('TEST PHOTO ' + (i + 1), 40, 1150); return c.toDataURL('image/jpeg', 0.7);
  };
  d.photos = [340, 230, 120, 33, 3].map((n, i) => ({ id: 'yr' + i, date: new Date(NOW - n * DAY).toISOString(), img: pic(i), bw: r1(80 + i * 0.9), note: '', pose: 'f' }));
  save(); render();
})();
