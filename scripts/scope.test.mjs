// Tests of the selection logic: what changes make prove.sh run which Chrome steps.
//   node --test scripts/scope.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { plan } from './scope.mjs';

const CSS = 'packages/eva-daisyui/src/components.css';
const MODERN = 'packages/eva-daisyui/src/modern.css';
const ran = (p) => Object.entries(p.steps).filter(([, s]) => s.run).map(([n]) => n).sort();
const fullSet = ['phone', 'popups', 'styles', 'tests'];
const edit = (file, oldText, newText) => plan({ changes: [{ file, oldText, newText }] });

const base = `@layer utilities.eva {
  .btn { color: red; }
  .select { color: blue; }
  .tooltip { color: green; }
}`;

test('one rule of one component runs that component only', () => {
  const p = edit(CSS, base, base.replace('color: blue', 'color: pink'));
  assert.equal(p.reason, null);
  assert.deepEqual(p.steps.styles.args, ['select', 'topo-map']);
  assert.deepEqual(p.steps.popups.args, ['select']);
  assert.deepEqual(p.steps.phone.args, ['forms']);
  assert.match(p.steps.tests.filter, /Acceptance \\\| gallery/);
});

test('a component with no popup skips the popup step and says why', () => {
  const p = edit(CSS, base, base.replace('color: red', 'color: pink'));
  assert.deepEqual(p.steps.styles.args, ['button', 'emergency', 'flow', 'join', 'toggle-group', 'topo-map']);
  assert.equal(p.steps.popups.run, false);
  assert.match(p.steps.popups.why, /no popup/);
  assert.deepEqual(p.steps.phone.args, ['actions', 'instruments']); // the takeover's ACKNOWLEDGE sits on the instruments page
});

test('a nested theme rule is attributed to its classes', () => {
  const old = '@layer utilities.eva { :is([data-theme="eva-modern"], [data-theme="eva-mono"]) .btn { color: red; } }';
  const p = edit(MODERN, old, old.replace('red', 'blue'));
  assert.deepEqual(p.steps.styles.args, ['button', 'emergency', 'flow', 'join', 'toggle-group', 'topo-map']);
});

test('rules nested inside a theme block are attributed to their own classes', () => {
  const nested = '@layer utilities.eva { [data-theme^="eva-"] { --x: 1; .select { padding: 1px; } .btn { color: red; &:hover { color: blue; } } } }';
  assert.deepEqual(edit(CSS, nested, nested.replace('padding: 1px', 'padding: 2px')).steps.styles.args, ['select', 'topo-map']);
  assert.deepEqual(edit(CSS, nested, nested.replace('color: blue', 'color: pink')).steps.styles.args, ['button', 'emergency', 'flow', 'join', 'toggle-group', 'topo-map']);
  // a declaration directly in the classless parent reaches every component
  assert.deepEqual(ran(edit(CSS, nested, nested.replace('--x: 1', '--x: 2'))), fullSet);
});

test('a rule with no component class runs everything', () => {
  for (const rule of [':root { --x: 1; }', '[data-theme="eva-modern"] { --x: 1; }', '@keyframes spin { to { opacity: 0; } }']) {
    const p = edit(CSS, '', rule);
    assert.deepEqual(ran(p), fullSet, rule);
    assert.deepEqual(p.steps.styles.args, [], rule);
  }
});

test('a class no component fixture uses runs everything', () => {
  assert.deepEqual(ran(edit(CSS, '', '.never-seen-class { color: red; }')), fullSet);
});

test('a theme variable, shared check or fixture code, or an unknown file runs everything', () => {
  for (const file of [
    'packages/eva-daisyui/src/vars.css',
    'packages/eva-daisyui/src/themes.css',
    'fixtures/style/parts.mjs',
    'scripts/check-styles.mjs',
    'scripts/scope.mjs',
    'demo-app/app/components/specimen.gts',
    'demo-app/testem.cjs',
    '.claude/skills/verify-eva-ui/prove.sh',
    'pnpm-lock.yaml',
  ]) {
    const p = edit(file, 'a', 'b');
    assert.deepEqual(ran(p), fullSet, file);
    assert.equal(p.steps.styles.args.length, 0, file);
  }
});

test('one unattributable file among attributable ones runs everything', () => {
  const p = plan({ changes: [
    { file: CSS, oldText: base, newText: base.replace('red', 'pink') },
    { file: 'packages/eva-daisyui/src/vars.css', oldText: 'a', newText: 'b' },
  ] });
  assert.deepEqual(ran(p), fullSet);
});

test('comments and whitespace in shared CSS select nothing', () => {
  const p = edit(CSS, base, `/* note */\n${base.replace(/\n/g, '\n\n')}`);
  assert.deepEqual(ran(p), []);
});

test('documentation selects no Chrome step', () => {
  assert.deepEqual(ran(edit('docs/COVERAGE.md', 'a', 'b')), []);
  assert.deepEqual(ran(edit('.claude/skills/verify-eva-ui/features/eva-ui.md', 'a', 'b')), []);
});

test('an oracle change runs that component', () => {
  const p = edit('fixtures/style/oracle/badge.json', '{}', '{"a":1}');
  assert.deepEqual(p.steps.styles.args, ['badge']);
});

test('a page template runs its components and its page', () => {
  const p = edit('demo-app/app/templates/forms.gts', 'a', 'b');
  assert.deepEqual(p.steps.phone.args, ['forms']);
  assert.ok(p.steps.styles.args.includes('select') && p.steps.styles.args.includes('input'));
  assert.ok(!p.steps.styles.args.includes('button'));
});

test('a changed demo test file runs only its modules, no Chrome script', () => {
  const p = edit('demo-app/tests/acceptance/popups-test.ts', 'a', 'b');
  assert.deepEqual(ran(p), ['tests']);
  assert.match(p.steps.tests.filter, /Acceptance \\\| popups/);
});

test('--all and no change both run everything; named components override the diff', () => {
  assert.deepEqual(ran(plan({ all: true })), fullSet);
  assert.deepEqual(ran(plan({ changes: [] })), fullSet);
  const p = plan({ components: ['tooltip'], changes: [{ file: 'scripts/x.mjs', oldText: '', newText: 'a' }] });
  assert.deepEqual(p.steps.popups.args, ['tooltip']);
  assert.deepEqual(p.steps.styles.args, ['tooltip']);
});

test('prove.sh evals the plan and runs every step of the base commit', () => {
  const sh = readFileSync(new URL('../.claude/skills/verify-eva-ui/prove.sh', import.meta.url), 'utf8');
  for (const needle of ['pnpm install --frozen-lockfile', 'lint:types', 'check-contract.mjs', 'pnpm check:styles', 'scripts/popups.mjs', 'scripts/phone.mjs', 'demo-app test']) {
    assert.ok(sh.includes(needle), needle);
  }
});

test('the printed plan names every check that always runs', () => {
  const cli = fileURLToPath(new URL('./scope.mjs', import.meta.url));
  const { stderr } = spawnSync(process.execPath, [cli, '--components', 'button'], { encoding: 'utf8' });
  assert.equal(
    stderr.split('\n').find((line) => line.includes('always runs:')),
    '  always runs: install, scope test, gap tests, awake tests, lint, types, contract, gap check, docs tests, docs check',
  );
});
