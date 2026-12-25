/* Fetch your Garmin and Ultrahuman data on this Mac, without a Cloudflare account, and put it on the clipboard for the app.
   node bridge/local.mjs [days]      (30 days when left out, at most 90)
   It asks for the keys (they are not shown, saved or printed), runs the same code as the bridge, and copies the result.
   Then on the iPhone, signed in to the same Apple Account: GainsTracker, Settings, Devices, Paste. */
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import bridge from './worker.js';

const DAY_MS = 864e5, GARMIN_WINDOW = 30, MAX_DAYS = 90;
const INTRADAY = new Set(['values', 'sleep_graph', 'hr_graph', 'hrv_graph', 'temp_graph', 'movement_graph']);   // minute-by-minute curves the app does not use
const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export async function collect(env, days, now = Date.now()) {
  const pass = randomBytes(16).toString('hex'), out = { gains: 1, g: {}, u: [] }, errors = [];
  const ask = async (path) => {
    const r = await bridge.fetch(new Request(`https://local${path}`, { headers: { Authorization: `Bearer ${pass}` } }), { ...env, PASSCODE: pass });
    const body = JSON.parse(await r.text(), (k, v) => (INTRADAY.has(k) && Array.isArray(v) ? undefined : v));
    if (r.ok) return body;
    throw new Error(body.error);
  };
  if (env.GARMIN_KEY) {
    for (const part of ['sleep', 'hrv', 'day', 'act']) {
      out.g[part] = [];
      for (let back = 0; back < days; back += GARMIN_WINDOW) {
        const from = dayKey(now - (Math.min(days, back + GARMIN_WINDOW) - 1) * DAY_MS), to = dayKey(now - back * DAY_MS);
        try { const x = await ask(`/g/${part}?from=${from}&to=${to}`); if (x) out.g[part].push(x); } catch (e) { errors.push(`Garmin ${part}: ${e.message}`); break; }
      }
    }
  }
  if (env.ULTRAHUMAN_TOKEN) {
    for (let k = 0; k < days; k++) {
      try { const day = dayKey(now - k * DAY_MS), x = await ask(`/u/day?from=${day}`); if (x) out.u.push({ day, r: x }); } catch (e) { errors.push(`Ultrahuman: ${e.message}`); break; }
    }
  }
  return { out, errors };
}

const SAYS = { key: 'the key was refused. Make a new one.', busy: 'too many requests. Wait a few minutes.', down: 'no answer. Try again later.' };
function hidden(question) {   // read a line without showing it
  return new Promise((resolve) => {
    const { stdin, stdout } = process; let s = '';
    stdout.write(question); stdin.setRawMode(true); stdin.resume(); stdin.setEncoding('utf8');
    const on = (chunk) => { for (const c of chunk) {
      if (c === '\u0003') process.exit(130);
      if (c === '\r' || c === '\n') { stdin.setRawMode(false); stdin.pause(); stdin.off('data', on); stdout.write('\n'); resolve(s.trim()); return; }
      s = c === '\u007f' ? s.slice(0, -1) : s + c;
    } };
    stdin.on('data', on);
  });
}

async function main() {
  if (!process.stdin.isTTY) { console.error('Run this in a terminal: it asks for your keys.'); process.exit(1); }
  const days = Math.min(MAX_DAYS, Math.max(1, Math.round(+process.argv[2] || 30)));
  const GARMIN_KEY = await hidden('Garmin key (Enter to skip): '), ULTRAHUMAN_TOKEN = await hidden('Ultrahuman token (Enter to skip): ');
  if (!GARMIN_KEY && !ULTRAHUMAN_TOKEN) { console.log('Nothing to fetch.'); return; }
  console.log(`Fetching ${days} days...`);
  const { out, errors } = await collect({ GARMIN_KEY, ULTRAHUMAN_TOKEN }, days);
  const text = JSON.stringify(out), nights = Math.max(out.u.length, (out.g.sleep || []).flat().length);
  errors.forEach((e) => { const [where, why] = e.split(': '); console.log(`${where}: ${SAYS[why] || why}`); });
  if (!nights) { console.log('No days came in, so the clipboard is unchanged.'); process.exit(1); }
  if (spawnSync('pbcopy', { input: text }).status !== 0) { console.log('Could not reach the clipboard.'); process.exit(1); }
  console.log(`Copied ${Math.round(text.length / 1024)} kB (${nights} days). Open GainsTracker, Settings, Devices, and tap Paste.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
