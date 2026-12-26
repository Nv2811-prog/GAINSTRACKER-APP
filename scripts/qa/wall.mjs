import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
// The wall (GP:WALL): every feature is a picture in a fixed grid. On each tab this taps EVERY picture with a real touch and checks that it opens its feature, that the sheet wears the picture,
// that it throws nothing, and that the tile itself is sound (big enough, name and live line not cut off, its picture exists, Alfred knows its name). It also checks the promise behind it:
// six tabs, no row to swipe, and every destination in the Search list can be reached without Search.
// node wall.mjs [--width 393] [--tab mission|lab|suit|allies|case|tools|gotham] [--file html]      exit 1 on any failure
import { launch, open, sleep, DEFAULT_FILE } from './lib.mjs';
const A = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) { A[av[i].slice(2)] = av[i + 1]; i++; }
const fx = (n) => fileURLToPath(new URL(n, import.meta.url));
const TABS = A.tab ? A.tab.split(',') : ['gotham', 'mission', 'lab', 'suit', 'allies', 'case', 'tools'];
const SEED = fs.readFileSync(fx('./seed-allies.js'), 'utf8');
const MIN_W = 100, MIN_H = 100, NAV = ['Gotham', 'Mission', 'Lab', 'Suit', 'Allies', 'Profile'];
// reached somewhere better than a picture: in the workout, on the day they matter, or as a visible button on a tab
const ELSEWHERE = { nwDeck: 'the panel in a workout', lbMorning: 'the morning card on Gotham', nwReport: 'Last session on Gotham', nwReplay: 'Last session on Gotham', openPhotoCam: 'inside Photos', openBody7: 'the button on the Suit hero',
  openLand: 'the landscape on Profile', openFacts: 'the Alfred page (Profile)', openSettings: 'the top bar', goPlan: 'the Mission tab', openLab: 'the Lab tab' };
const results = []; let failed = false;
const ctx = await launch({ file: A.file || DEFAULT_FILE, fixture: fx('./fixture-train.json'), width: A.width || null });
const P = ctx.page;
const reset = (snap, tab) => P.evaluate((snap, tab) => {
  try { closeSheet(); } catch (e) {} try { closeOverlay(); } catch (e) {} try { _closeModal(); } catch (e) {} try { stopTimers(); } catch (e) {}
  state.session = null; state.step = null; state.subpage = tab === 'tools' ? 'tools' : null; state.minimized = false; state.showOnboarding = false; state.tab = tab === 'tools' ? 'lab' : tab;
  state.data = JSON.parse(snap); try { __qa.clear(); } catch (e) {} render(); window.scrollTo(0, 0);
}, snap, tab);
try {
  await open(ctx, { settle: 1200 });
  await P.evaluate(SEED);
  const snap = await P.evaluate(() => JSON.stringify(state.data));
  const map = await P.evaluate((elsewhere) => {
    const placed = [...Object.values(WL_WALLS).flatMap((w) => w.flatMap((x) => x[1])), ...WL_TOOLS.flat()].map((x) => x.replace(/\*/g, ''));
    state.tab = 'allies'; render(); placed.push(...[...document.querySelectorAll('[data-w]')].map((t) => t.dataset.w));
    const src = placed.map((id) => WL[id].go.toString()).join('\n');
    const lost = INDEX_ITEMS.filter((i) => { const c = i[3], fn = c.match(/^(\w+)\(/)[1]; if (elsewhere.includes(fn)) return false; if (fn === 'go') return !/'(gotham|mission|suit|case|allies)'/.test(c) && !src.includes(c.match(/'(\w+)'/)[1]); if (fn === 'p3Open') return !src.includes(c.replace(/'/g, '"').replace(/\)$/, '')); return !src.includes(fn + '('); }).map((i) => i[1]);
    return { nav: [...document.querySelectorAll('#nav button')].map((b) => b.textContent.replace(/\d+/g, '').trim()), unplaced: Object.keys(WL).filter((id) => !placed.includes(id)), lost };
  }, Object.keys(ELSEWHERE));
  const same = map.nav.map((x) => x.toLowerCase()).join() === NAV.map((x) => x.toLowerCase()).join();
  if (!same || map.unplaced.length || map.lost.length) failed = true;
  results.push({ map: same && !map.unplaced.length && !map.lost.length ? 'ok' : map });
  // the picture stays when a page paints itself again, a page opened from a shelf goes back to the shelf with its picture, and a sheet opened any other way is plain
  await reset(snap, 'lab');
  const cover = await P.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)), sh = document.getElementById('sheet'), art = () => sh.classList.contains('has-art'), out = {};
    wlGo('recipe'); await wait(150); out.opened = art();
    const chips = [...sh.querySelectorAll('.chip')]; out.chips = chips.length; if (chips[1]) chips[1].click(); await wait(200); out.afterChip = art();
    closeSheet(); openSettings(); await wait(150); out.settingsPlain = !art(); closeSheet();
    wlGo('standards'); await wait(150); out.shelf = art(); sh.querySelector('.p3-sr').click(); await wait(200); out.inside = !!sh.querySelector('.sv-pg') && !art();
    closeSheet(); await wait(150); out.back = !!sh.querySelector('.p3-std-c') && art() && sh.classList.contains('on'); closeSheet(); out.closed = !sh.classList.contains('on');
    return out;
  });
  const coverOk = cover.chips > 1 && Object.values(cover).every(Boolean); if (!coverOk) failed = true;
  results.push({ cover: coverOk ? 'ok' : cover });
  for (const tab of TABS) {
    await reset(snap, tab); await sleep(350);
    const w = await P.evaluate(async () => {
      const tiles = [...document.querySelectorAll('.gd .gd-t')];
      const cut = (e) => e.scrollWidth > e.clientWidth + 1;
      const out = [];
      for (const t of tiles) {
        const r = t.getBoundingClientRect(), a = t.querySelector('.gd-t1'), b = t.querySelector('.gd-t2'), url = (getComputedStyle(t.querySelector('.gd-a')).backgroundImage.match(/url\("?([^")]+)/) || [])[1];
        const art = url ? await new Promise((d) => { const i = new Image(); i.onload = () => d(i.naturalWidth >= 200); i.onerror = () => d(false); i.src = url; }) : false;
        out.push({ name: a.textContent, sub: b.textContent, id: t.dataset.w || '', fn: t.getAttribute('onclick'), w: Math.round(r.width), h: Math.round(r.height), cut: cut(a) ? 'name' : cut(b) ? 'line' : '', art, url: (url || '').split('/').pop(), off: r.left < 0 || r.right > innerWidth, hx: !!t.querySelector('.hx,[data-hx]'), say: t.getAttribute('aria-label') });
      }
      return { tiles: out, swipe: [...document.querySelectorAll('.gd')].some((d) => d.scrollWidth > d.clientWidth + 1), overflow: document.documentElement.scrollWidth > innerWidth + 1, guide: ALFRED_APP_GUIDE };
    });
    const p = [], res = { tab, tiles: [] };
    if (!w.tiles.length) p.push('no pictures on this tab');
    if (w.swipe || w.overflow) p.push('something has to be swiped sideways');
    const seen = {};
    w.tiles.forEach((t) => {
      if (t.w < MIN_W || t.h < MIN_H) p.push(`${t.name}: ${t.w}x${t.h} is too small`);
      if (!t.name || !t.sub || !t.say) p.push(`${t.name || '?'}: missing a name or a live line`);
      if (/undefined|NaN|null/.test(t.sub)) p.push(`${t.name}: the live line says "${t.sub}"`);
      if (t.cut) p.push(`${t.name}: the ${t.cut} is cut off ("${t.cut === 'name' ? t.name : t.sub}")`);
      if (!t.art) p.push(`${t.name}: its picture ${t.url} does not load`);
      if (t.off || t.hx) p.push(`${t.name}: ${t.off ? 'outside the screen' : 'has a haptic overlay'}`);
      if (seen[t.url]) p.push(`${t.name} and ${seen[t.url]} share one picture`); seen[t.url] = t.name;
      if (t.id && !w.guide.includes(t.name)) p.push(`${t.name}: Alfred's app guide never mentions it`);
    });
    for (let i = 0; i < w.tiles.length; i++) {
      const t = w.tiles[i]; await reset(snap, tab); await sleep(120);
      const before = ctx.log.errors.length;
      await P.evaluate((i) => document.querySelectorAll('.gd .gd-t')[i].scrollIntoView({ block: 'center', behavior: 'instant' }), i); await sleep(120);
      const pt = await P.evaluate((i) => { const el = document.querySelectorAll('.gd .gd-t')[i], r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return { x, y, y0: scrollY, hit: (document.elementFromPoint(x, y) || document.body).closest('.gd-t') === el }; }, i);
      if (!pt.hit) p.push(`${t.name}: its centre is not hittable`);
      await P.touchscreen.tap(pt.x, pt.y); await sleep(520);
      const e = await P.evaluate(() => { const on = (id) => { const x = document.getElementById(id); return !!x && x.classList.contains('on'); }, sh = on('sheet'), ov = on('overlay'), box = ov ? document.getElementById('ovcard') : document.getElementById('sheet'); return { sheet: sh, overlay: ov, modal: on('modal'), sub: state.subpage || null, tab: state.tab, y: scrollY, art: (sh || ov) && box.classList.contains('has-art'), own: !!box.querySelector('.p3-xh,.gm-bh'), wide: (sh || ov) && box.scrollWidth > box.clientWidth + 1, screen: !!document.querySelector('.fc-scr,.bf,.film,[class*="full"].on') }; });
      const home = tab === 'tools' ? 'lab' : tab;
      const kind = e.overlay ? 'card' : e.sheet ? 'sheet' : e.modal ? 'question' : e.sub && e.sub !== 'tools' ? 'page:' + e.sub : e.tab !== home ? 'page:' + e.tab : tab !== 'tools' && e.sub === 'tools' ? 'page:tools' : Math.abs(e.y - pt.y0) > 40 ? 'scroll' : await P.evaluate(() => [...document.body.children].some((x) => getComputedStyle(x).position === 'fixed' && x.offsetWidth >= innerWidth - 2 && x.offsetHeight >= innerHeight - 2 && getComputedStyle(x).pointerEvents !== 'none' && +getComputedStyle(x).opacity > 0.5 && getComputedStyle(x).visibility !== 'hidden') ? 'full screen' : '') || 'NOTHING';
      const errs = ctx.log.errors.slice(before);
      res.tiles.push(`${t.name} (${t.sub}) > ${kind}`);
      if (kind === 'NOTHING') p.push(`${t.name}: the tap opened nothing (${t.fn})`);
      if ((kind === 'sheet' || kind === 'card') && t.id && !e.art && !e.own) p.push(`${t.name}: what opened does not wear its picture`);
      if (e.wide) p.push(`${t.name}: what opened is wider than the phone`);
      if (errs.length) p.push(`${t.name}: ${errs[0].slice(0, 140)}`);
    }
    res.ok = !p.length; if (p.length) { failed = true; res.problems = p; } results.push(res);
  }
} catch (e) { failed = true; results.push({ fatal: String(e && e.stack || e).slice(0, 500) }); }
console.log(JSON.stringify({ width: A.width || 393, results, pageErrors: ctx.log.errors, failedRequests: ctx.log.failed }, null, 1));
await ctx.close();
process.exit(failed || ctx.log.errors.length || ctx.log.failed.length ? 1 : 0);
