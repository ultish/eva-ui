// The display is held awake while prove.sh, or a script with its own demo
// server, runs: a sleeping display stops headless Chrome drawing.
//   node --test scripts/awake.test.mjs
// Reads `pmset -g assertions`; never touches power settings. The hold cases are
// macOS only. prove.sh runs here with a stand-in pnpm and node, so no step of it
// does any work.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import {
  chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, afterEach, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const macOnly = { skip: process.platform !== 'darwin' && 'caffeinate is macOS only' };

const tmp = mkdtempSync(path.join(tmpdir(), 'awake-test-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
const script = (file, body) => {
  writeFileSync(file, `#!/bin/sh\n${body}\n`);
  chmodSync(file, 0o755);
};

// `pnpm` waits to be told how to exit, so a run can be looked at while it is up
const stubs = path.join(tmp, 'stubs');
mkdirSync(stubs);
// The trap: macOS /bin/sh drops a Ctrl-C that lands as a \`sleep\` ends normally,
// and the loop would keep prove.sh waiting.
script(path.join(stubs, 'pnpm'), `trap 'trap - INT; kill -INT $$' INT
[ "$1" = install ] || exit 0
while [ ! -s "$AWAKE_GATE" ]; do sleep 0.1; done
exit "$(cat "$AWAKE_GATE")"`);
script(path.join(stubs, 'node'), `case "$1" in
  scripts/scope.mjs) echo 'RUN_TESTS=0 RUN_STYLES=0 RUN_POPUPS=0 RUN_PHONE=0' ;;
esac`);

// every system command but caffeinate
const bare = path.join(tmp, 'bare');
mkdirSync(bare);
for (const dir of ['/bin', '/usr/bin', '/usr/sbin', '/sbin']) {
  for (const name of existsSync(dir) ? readdirSync(dir) : []) {
    if (name !== 'caffeinate' && !existsSync(path.join(bare, name)))
      symlinkSync(path.join(dir, name), path.join(bare, name));
  }
}
if (!existsSync(path.join(bare, 'node'))) symlinkSync(process.execPath, path.join(bare, 'node'));

/** Whether a display-sleep hold made for that process is listed. */
const held = (pid) =>
  execFileSync('/usr/bin/pmset', ['-g', 'assertions'], { encoding: 'utf8' })
    .split(/\n(?= +pid \d+\()/)
    .some((entry) =>
      /\(caffeinate\).*PreventUserIdleDisplaySleep/.test(entry) &&
      new RegExp(`on behalf of Process ID ${pid}\\b`).test(entry));

async function until(what, check, seconds = 30) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; ) {
    if (check()) return;
    await sleep(100);
  }
  assert.fail(`timed out waiting for ${what}`);
}

// a case that fails part way must not leave its run waiting
const groups = [];
afterEach(() => {
  for (const pid of groups.splice(0)) {
    try {
      process.kill(-pid, 'SIGKILL');
    } catch {
      // already gone
    }
  }
});

/** A process in its own group, as a terminal's foreground job is. */
function start(command, args, env) {
  const child = spawn(command, args, { cwd: ROOT, env: { ...process.env, ...env }, detached: true });
  groups.push(child.pid);
  const run = { child, pid: child.pid, out: '', err: '' };
  child.stdout.on('data', (d) => (run.out += d));
  child.stderr.on('data', (d) => (run.err += d));
  // 'close' waits for the pipes too: a holder that kept one open would hang here
  run.closed = new Promise((done) => child.on('close', (code, signal) => done(signal ?? code)));
  run.ended = async () => {
    const result = await Promise.race([run.closed, sleep(20_000, 'still open', { ref: false })]);
    if (result === 'still open') process.kill(-child.pid, 'SIGKILL');
    return result;
  };
  run.ctrlC = () => process.kill(-child.pid, 'SIGINT');
  return run;
}

let gates = 0;
function prove(PATH = `${stubs}:${process.env.PATH}`) {
  const gate = path.join(tmp, `gate-${gates++}`);
  const run = start('sh', ['.claude/skills/verify-eva-ui/prove.sh'], {
    PATH, AWAKE_GATE: gate, YAGURA_EVIDENCE: tmp,
  });
  run.finish = (code) => writeFileSync(gate, `${code}\n`);
  run.waiting = () => until('the install step', () => run.out.includes('== install'));
  return run;
}

/** A script with its own demo server; a line on stdin is its exit status. */
const DEMO_SCRIPT = `
  import { startDemo } from './scripts/demo-server.mjs';
  import { deadline } from './scripts/deadline.mjs';
  const demo = await startDemo();
  // from here, so a slow server start on a loaded machine does not count
  const run = deadline('demo', Number(process.env.AWAKE_DEADLINE ?? 120));
  console.log('demo: up');
  process.stdin.once('data', (d) => {
    run.done();
    demo.stop();
    process.stdout.write('demo: done\\n', () => process.exit(Number(d)));
  });
`;
const demo = async (env) => {
  const run = start(process.execPath, ['--input-type=module', '-e', DEMO_SCRIPT], env);
  run.finish = (code) => run.child.stdin.write(`${code}\n`);
  await until('the demo server', () => run.out.includes('demo: up') || run.child.exitCode !== null, 70);
  assert.match(run.out, /demo: up/, run.err);
  return run;
};

const lastLine = (run) => run.out.trim().split('\n').at(-1);

for (const [how, code, last] of [['passes', 0, 'verify-eva-ui: ok'], ['fails', 1, /^FAILED: install/]]) {
  test(`prove.sh holds the display until it ${how}`, macOnly, async () => {
    const run = prove();
    await run.waiting();
    await until('the hold', () => held(run.pid));
    run.finish(code);
    assert.equal(await run.ended(), code, run.out + run.err);
    if (typeof last === 'string') assert.equal(lastLine(run), last);
    else assert.match(lastLine(run), last);
    await until('the hold to end', () => !held(run.pid));
  });
}

test('prove.sh releases the display on Ctrl-C', macOnly, async () => {
  const run = prove();
  await run.waiting();
  await until('the hold', () => held(run.pid));
  run.ctrlC();
  assert.notEqual(await run.ended(), 'still open');
  await until('the hold to end', () => !held(run.pid));
});

for (const code of [0, 1]) {
  test(`a script with its own demo server holds the display until it exits ${code}`, macOnly, async () => {
    const run = await demo();
    await until('the hold', () => held(run.pid));
    run.finish(code);
    assert.equal(await run.ended(), code, run.err);
    assert.equal(lastLine(run), 'demo: done');
    await until('the hold to end', () => !held(run.pid));
  });
}

test('such a script releases the display when its deadline passes', macOnly, async () => {
  const run = await demo({ AWAKE_DEADLINE: '5' });
  await until('the hold', () => held(run.pid));
  assert.equal(await run.ended(), 1);
  assert.match(run.err, /demo: deadline of 5s passed/);
  await until('the hold to end', () => !held(run.pid));
});

test('such a script releases the display on Ctrl-C', macOnly, async () => {
  const run = await demo();
  await until('the hold', () => held(run.pid));
  run.ctrlC();
  assert.equal(await run.ended(), 'SIGINT');
  await until('the hold to end', () => !held(run.pid));
});

test('such a script releases the display when it is killed outright', macOnly, async () => {
  const run = await demo();
  await until('the hold', () => held(run.pid));
  // the script alone, so that nothing but its exit can end caffeinate
  const children = execFileSync('/usr/bin/pgrep', ['-lP', String(run.pid)], { encoding: 'utf8' })
    .trim().split('\n').filter((line) => !line.endsWith(' caffeinate'));
  process.kill(run.pid, 'SIGKILL');
  try {
    await until('the hold to end', () => !held(run.pid));
  } finally {
    // the dev server it can no longer stop, in its own group
    for (const line of children) process.kill(-parseInt(line, 10), 'SIGTERM');
  }
  assert.equal(await run.ended(), 'SIGKILL');
});

test('without caffeinate, prove.sh runs and exits the same, and says nothing of it', async () => {
  for (const code of [0, 1]) {
    const run = prove(`${stubs}:${bare}`);
    await run.waiting();
    run.finish(code);
    assert.equal(await run.ended(), code, run.out + run.err);
    assert.equal(run.err, '');
  }
});

test('without caffeinate, a script with its own demo server runs and exits the same', async () => {
  for (const code of [0, 1]) {
    const run = await demo({ PATH: bare });
    run.finish(code);
    assert.equal(await run.ended(), code, run.err);
    assert.equal(lastLine(run), 'demo: done');
    assert.equal(run.err, '');
  }
});
