// Run the QA suite in parallel, with a cap so the machine is never overloaded. Every script has its own port and its own Chrome.
//   node scripts/qa/all.mjs [--only a,b,c] [--skip a,b] [--jobs 4] [--logs dir]
// Timing-sensitive scripts (SOLO) run alone after the parallel batch, so their numbers stay reliable. Exit 1 when any script fails.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SOLO = ['perf', 'charm', 'pr'];
const NOT_TESTS = ['lib', 'vendors', 'seed', 'variant', 'shoot', 'all', 'tab', 'home'];
const LIMIT_MS = 300000;
// The long ones are cut into parts that run side by side, and the longest start first, so the whole suite ends in about the time of its slowest part.
const PARTS = { wall: [['--tab', 'mission'], ['--tab', 'lab'], ['--tab', 'suit,gotham'], ['--tab', 'case'], ['--tab', 'allies,tools']], alfred: [['--part', 'A'], ['--part', 'B'], ['--part', 'C']], lab: [['--part', 'deck'], ['--part', 'coach'], ['--part', 'body'], ['--part', 'story']], life: [['--part', 'plan'], ['--part', 'learn'], ['--part', 'memory'], ['--part', 'show']], layout: [['--fixture', 'train', '--part', '1/4'], ['--fixture', 'train', '--part', '2/4'], ['--fixture', 'train', '--part', '3/4'], ['--fixture', 'train', '--part', '4/4'], ['--fixture', 'rest', '--part', '1/3'], ['--fixture', 'rest', '--part', '2/3'], ['--fixture', 'rest', '--part', '3/3'], ['--fixture', 'none', '--part', '1/2'], ['--fixture', 'none', '--part', '2/2'], ['--fixture', 'live', '--part', '1/2'], ['--fixture', 'live', '--part', '2/2']] };
const LONG = ['layout', 'wall', 'photos', 'settings', 'quicklog', 'flow', 'alfred'];
const rank = (n) => { const i = LONG.indexOf(n); return i < 0 ? LONG.length : i; };
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const list = (k) => arg(k, '').split(',').filter(Boolean);

const only = list('only'), skip = list('skip');
const names = (only.length ? only : fs.readdirSync(HERE).filter((f) => f.endsWith('.mjs')).map((f) => f.slice(0, -4)).filter((n) => !NOT_TESTS.includes(n))).filter((n) => !skip.includes(n));
const jobs = +arg('jobs', Math.max(2, Math.min(4, Math.floor(os.cpus().length / 2))));
const logs = arg('logs', path.join(os.tmpdir(), 'gt-qa')); fs.mkdirSync(logs, { recursive: true });

function run([script, args]) {
  const name = script + (args.length ? ' ' + args.filter((a) => !a.startsWith('--')).join(' ') : '');
  return new Promise((done) => {
    const t0 = Date.now(), file = path.join(logs, name.replace(/[^\w-]+/g, '-') + '.log'), out = fs.createWriteStream(file);
    const p = spawn(process.execPath, [path.join(HERE, script + '.mjs'), ...args], { cwd: path.join(HERE, '..', '..') });
    p.stdout.pipe(out); p.stderr.pipe(out);
    const kill = setTimeout(() => p.kill('SIGTERM'), LIMIT_MS);
    p.on('close', (code) => { clearTimeout(kill); const r = { name, code, s: Math.round((Date.now() - t0) / 1000), file }; console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${name} ${r.s}s${code === 0 ? '' : '  ' + file}`); done(r); });
  });
}
async function pool(queue, n) {
  const left = [...queue], res = [];
  await Promise.all(Array.from({ length: n }, async () => { while (left.length) res.push(await run(left.shift())); }));
  return res;
}
const tasks = names.sort((a, b) => rank(a) - rank(b)).flatMap((n) => (PARTS[n] || [[]]).map((a) => [n, a]));
const res = [...await pool(tasks.filter((t) => !SOLO.includes(t[0])), jobs), ...await pool(tasks.filter((t) => SOLO.includes(t[0])), 1)];
const bad = res.filter((r) => r.code !== 0);
console.log(bad.length ? `${bad.length} of ${res.length} failed: ${bad.map((r) => r.name).join(', ')}` : `all ${res.length} green`);
process.exit(bad.length ? 1 : 0);
