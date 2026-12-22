// check-styles.mjs ends its process once its verdict is out, even when something
// keeps the event loop alive. Needs Chrome. Edits the button oracle and puts it
// back, so do not run it beside another style check.
//
//   node --test scripts/check-styles.test.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const ORACLE = fileURLToPath(new URL('../fixtures/style/oracle/button.json', import.meta.url));

// A live child process the script knows nothing about. `cat` ends by itself
// when its parent's end of stdin closes.
const HELD = `data:text/javascript,${encodeURIComponent(
  "import { spawn } from 'node:child_process'; spawn('cat', { stdio: ['pipe', 'ignore', 'ignore'] });",
)}`;

const SLOW_FONTS = new URL('./slow-fonts.mjs', import.meta.url).href;

/** Runs the check with piped output. `after` is the time from the verdict to the
 *  exit; a process still alive 10s after its verdict is killed. */
function check(args, { held = false, slowFonts = false, components = ['button'] } = {}) {
  const imports = [...(held ? [HELD] : []), ...(slowFonts ? [SLOW_FONTS] : [])];
  const child = spawn(
    process.execPath,
    [...imports.flatMap((url) => ['--import', url]), 'scripts/check-styles.mjs', ...components, ...args],
    { cwd: ROOT },
  );
  let stdout = '';
  let stderr = '';
  let verdictAt;
  let limit;
  const seen = () => {
    if (verdictAt || !/^styles: (ok|failed)$/m.test(stdout + stderr)) return;
    verdictAt = performance.now();
    limit = setTimeout(() => child.kill('SIGKILL'), 10_000);
  };
  child.stdout.on('data', (chunk) => {
    stdout += chunk;
    seen();
  });
  child.stderr.on('data', (chunk) => {
    stderr += chunk;
    seen();
  });
  return new Promise((resolve) => {
    child.on('close', (code, signal) => {
      clearTimeout(limit);
      resolve({ code, signal, stdout, stderr, after: performance.now() - verdictAt });
    });
  });
}

const lastLine = (text) => text.trimEnd().split('\n').at(-1);

function assertOk(run) {
  assert.equal(run.signal, null, `still alive 10s after its verdict:\n${run.stdout}`);
  assert.equal(run.code, 0, run.stderr);
  assert.equal(lastLine(run.stdout), 'styles: ok');
  assert.ok(run.after < 10_000, `exited ${run.after}ms after its verdict`);
}

for (const [mode, args] of [['default', []], ['--serial', ['--serial']]]) {
  test(`${mode}: three runs each end after styles: ok`, async () => {
    for (let i = 0; i < 3; i++) assertOk(await check(args));
  });

  test(`${mode}: ends with a handle left open`, async () => {
    const run = await check(args, { held: true });
    assertOk(run);
    assert.match(run.stdout, /^ok {3}button$/m);
  });
}

// Each theme brings faces the page has not loaded yet, and these six size parts
// by their text.
test('text sizes are read after the fonts of each theme have loaded', async () => {
  const components = ['meter', 'level-bars', 'stat-tile', 'status-plate', 'hex-field', 'waveform'];
  assertOk(await check([], { slowFonts: true, components }));
});

test('the run is under the default limit of its mode and component count', async () => {
  for (const [args, seconds] of [[[], 198], [['--serial'], 594]]) {
    const run = await check(args);
    assertOk(run);
    assert.match(run.stdout, new RegExp(`^step: time limit ${seconds}s$`, 'm'));
  }
});

test('a --deadline too short stops the run and names its step', async () => {
  const run = await check(['--deadline', '0.5']);
  assert.equal(run.code, 1);
  assert.match(run.stdout, /^step: time limit 0\.5s$/m);
  assert.match(run.stderr, /^check-styles: deadline of 0\.5s passed during step: \S.*$/m);
});

test('a mismatch prints its differences and exits 1; --update writes the oracle and exits 0', async () => {
  const original = readFileSync(ORACLE, 'utf8');
  const drifted = original.replace(/"cursor": "pointer"/g, '"cursor": "drifted"');
  const count = original.split('"cursor": "pointer"').length - 1;
  assert.ok(count > 0, 'nothing in the oracle to drift');
  try {
    writeFileSync(ORACLE, drifted);
    const failed = await check([], { held: true });
    assert.equal(failed.signal, null, 'still alive 10s after its verdict');
    assert.equal(failed.code, 1);
    assert.match(failed.stderr, /^styles: failed\nbutton .* cursor\n {2}oracle drifted\n {2}actual pointer\n/);
    const shown = failed.stderr.split('  oracle drifted\n').length - 1;
    assert.equal(shown, Math.min(count, 40));
    if (count > 40) assert.equal(lastLine(failed.stderr), `and ${count - 40} more`);

    const updated = await check(['--update'], { held: true });
    assertOk(updated);
    assert.match(updated.stdout, /^gaps where reference and demo differ: \d+$/m);
    assert.equal(readFileSync(ORACLE, 'utf8'), original);
  } finally {
    writeFileSync(ORACLE, original);
  }
});
