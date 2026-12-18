#!/usr/bin/env node
// Proves the theme parallelism of a browser script: run it by default and with
// --serial, compare the pass/fail lines, and count the Chrome browsers it holds
// at once (3 by default, 1 with --serial). Exits 1 on any difference.
//   node scripts/themes-parallel.mjs phone|popups|check-styles [...]
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const ARGS = { phone: [], popups: ['--no-shots', '--out', process.env.TMPDIR ?? '/tmp'], 'check-styles': [] };

function browsersUnder(root) {
  const rows = execFileSync('ps', ['-axo', 'pid=,ppid=,command='], { encoding: 'utf8' })
    .split('\n').map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean);
  const mine = new Set([root]);
  for (let grew = true; grew;) {
    grew = false;
    for (const [, pid, ppid] of rows) {
      if (mine.has(Number(ppid)) && !mine.has(Number(pid))) { mine.add(Number(pid)); grew = true; }
    }
  }
  // a browser is a main process: it has no --type=, its helpers do
  return rows.filter(([, pid, , cmd]) => mine.has(Number(pid)) && /remote-debugging/.test(cmd) && !/--type=/.test(cmd)).length;
}

async function drive(script, extra) {
  const child = spawn('node', [`scripts/${script}.mjs`, ...ARGS[script], ...extra], { cwd: ROOT });
  let out = '';
  let peak = 0;
  child.stdout.on('data', (d) => (out += d));
  child.stderr.on('data', (d) => (out += d));
  const timer = setInterval(() => { peak = Math.max(peak, browsersUnder(child.pid)); }, 250);
  const code = await new Promise((r) => child.on('exit', r));
  clearInterval(timer);
  // step lines and the output directory are progress, not results
  const lines = out.split('\n').filter((l) => l && !l.startsWith('step: ') && !l.startsWith('/'));
  return { code, peak, lines };
}

let bad = false;
const fail = (m) => { bad = true; console.log(`FAIL ${m}`); };
for (const script of process.argv.slice(2)) {
  const parallel = await drive(script, []);
  const serial = await drive(script, ['--serial']);
  console.log(`${script}: parallel peak ${parallel.peak} browsers, serial peak ${serial.peak}`);
  if (parallel.code !== 0 || serial.code !== 0) fail(`${script} exit ${parallel.code} / ${serial.code}`);
  if (parallel.peak !== 3) fail(`${script} default held ${parallel.peak} browsers, expected 3`);
  if (serial.peak !== 1) fail(`${script} --serial held ${serial.peak} browsers, expected 1`);
  const key = (r) => JSON.stringify(r.lines);
  if (key(parallel) !== key(serial)) fail(`${script} lines differ:\n${parallel.lines.join('\n')}\n---\n${serial.lines.join('\n')}`);
  else console.log(`ok   ${script}: ${parallel.lines.length} result lines identical`);
}
console.log(bad ? 'themes-parallel: failed' : 'themes-parallel: ok');
process.exit(bad ? 1 : 0);
