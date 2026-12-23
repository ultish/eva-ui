// The docs check, run as CI runs it, against a copy of the repo that is then
// broken in one way at a time.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const made = [];
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function copy() {
  const dir = mkdtempSync(join(tmpdir(), 'eva-docs-test-'));
  made.push(dir);
  for (const path of ['demo-app/app', 'packages'])
    cpSync(join(ROOT, path), join(dir, path), {
      recursive: true,
      filter: (src) => !/node_modules|\/dist($|\/)|\/declarations($|\/)/.test(src),
    });
  return dir;
}

const run = (command, root) => {
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts/docs.mjs'), command, '--root', root], { encoding: 'utf8' });
  return { status: r.status, text: r.stdout + r.stderr };
};

const edit = (root, file, from, to) => {
  const path = join(root, file);
  const text = readFileSync(path, 'utf8');
  assert.ok(text.includes(from), `${file} has ${from}`);
  writeFileSync(path, text.replace(from, to));
};

const METER = 'packages/eva-ember/src/components/meter.gts';

test('the committed docs pass, and public components with no page are listed', () => {
  const { status, text } = run('check', copy());
  assert.equal(status, 0, text);
  assert.match(text, /no page yet:.*EvaCountdown\b/);
  assert.match(text, /no page yet:.*gallery: badge/);
  assert.doesNotMatch(text, /no page yet:.*(EvaMeter|EvaToastStack|gallery: (button|meter|toast)\b)/);
  assert.match(text, /docs: ok/);
});

test('an argument with no description fails the check', () => {
  const root = copy();
  edit(root, METER, '    value: number;\n', '    value: number;\n    extra?: string;\n');
  run('write', root);
  const { status, text } = run('check', root);
  assert.equal(status, 1, text);
  assert.match(text, /meter: argument "extra" has no description/);
});

test('a signature changed without regenerating fails as stale', () => {
  const root = copy();
  edit(root, METER, '    value: number;\n', '    value: number;\n    /** New. */\n    extra?: string;\n');
  const { status, text } = run('check', root);
  assert.equal(status, 1, text);
  assert.match(text, /stale: .*generated\.json/);
  assert.match(text, /stale: packages\/eva-ember\/docs\/meter\.md/);
});

test('a hand-edited markdown file fails as stale, and write repairs it', () => {
  const root = copy();
  appendFileSync(join(root, 'packages/eva-daisyui/docs/button.md'), 'edited\n');
  const stale = run('check', root);
  assert.equal(stale.status, 1, stale.text);
  assert.match(stale.text, /stale: packages\/eva-daisyui\/docs\/button\.md/);
  assert.equal(run('write', root).status, 0);
  assert.equal(run('check', root).status, 0);
});

test('generated arguments carry type, required, default and description', () => {
  const md = readFileSync(join(ROOT, 'packages/eva-ember/docs/meter.md'), 'utf8');
  assert.match(md, /- `@value` \(`number`, required\)/);
  assert.match(md, /- `@max` \(`number`, optional, default `100`\): \S/);
});

test('every page says to set the theme, which the colours need', () => {
  for (const file of ['eva-daisyui/docs/button.md', 'eva-ember/docs/meter.md', 'eva-ember/docs/toast.md']) {
    const md = readFileSync(join(ROOT, 'packages', file), 'utf8');
    const setup = md.split('## Install and setup')[1].split('## Examples')[0];
    assert.match(setup, /<html data-theme="eva-original">/, file);
  }
});
