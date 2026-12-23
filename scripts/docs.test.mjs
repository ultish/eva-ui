// The docs check, run as CI runs it, against a copy of the repo that is then
// broken in one way at a time.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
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
  assert.match(text, /no page yet: EvaFlow\b/);
  assert.match(text, /no page yet: gallery: flow\n/);
  // the instruments and charts are all documented
  assert.doesNotMatch(text, /no page yet: (ConnectorsAutoplay|Eva(AlertFlash|Emergency|EmergencyHex|EmergencyTrigger|Countdown|CountdownDigits|LevelBars|StatTile|StatusPlate|AreaChart|BarChart|LineChart|HexField|Waveform|Scope|PhasePlot|OffsetStrips|SyncBlock|Connectors)\b)/);
  assert.doesNotMatch(text, /no page yet:.*(EvaMeter|EvaToastStack|gallery: (button|meter|toast)\b)/);
  // every specimen of these gallery pages, and every component they use
  for (const gallery of ['actions', 'forms', 'feedback', 'data', 'navigation']) {
    const template = readFileSync(join(ROOT, `demo-app/app/templates/${gallery}.gts`), 'utf8');
    const parts = gallery === 'actions' ? readFileSync(join(ROOT, 'demo-app/app/components/choice-groups-demo.gts'), 'utf8') : '';
    for (const [, slug] of (template + parts).matchAll(/<Specimen\s+@name="([a-z0-9-]+)"/g))
      assert.ok(!text.includes(`no page yet: gallery: ${slug}\n`), `${slug} has no page`);
  }
  assert.doesNotMatch(text, /no page yet: Eva(Segmented|ToggleGroup|Field|InputGroup|AlertDialog)\b/);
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

test('a signature whose type resolves to any fails the check', () => {
  const root = copy();
  const file = 'packages/eva-ember/src/connectors-wall.ts';
  edit(root, file, 'CONNECTORS_TOTAL: number =', 'CONNECTORS_TOTAL =');
  run('write', root);
  const { status, text } = run('check', root);
  assert.equal(status, 1, text);
  assert.match(text, /connectors: CONNECTORS_TOTAL is documented as any/);
});

test('a bare @name in a doc comment, which cuts the description off, fails the check', () => {
  const file = 'packages/eva-ember/src/components/level-bars.gts';
  for (const [from, to, where] of [
    ['Text under the column, and', 'Text under the column, from @label, and', 'LevelBarsColumn.label is cut off at "@label"'],
    ['One column of `EvaLevelBars`.', 'One column, see @columns here.', 'LevelBarsColumn is cut off at "@columns"'],
    ['Cells per column.', 'Cells per column, see @box.', 'segments is cut off at "@box"'],
  ]) {
    const root = copy();
    edit(root, file, from, to);
    run('write', root);
    const { status, text } = run('check', root);
    assert.equal(status, 1, text);
    assert.ok(text.includes(`level-bars: the description of ${where}`), text);
  }
});

test('the API entries give whole descriptions, usable values and optional arguments', () => {
  const md = (slug) => readFileSync(join(ROOT, `packages/eva-ember/docs/${slug}.md`), 'utf8');
  assert.match(md('level-bars'), /- `max` \(`number`, optional\): .*defaults to `@max`/);
  assert.match(md('level-bars'), /- `tone` \(`GaugeTone`, optional\): .*`mint`.*`amber`.*`red`.*`grey`/);
  assert.match(md('countdown'), /type CountdownTempo = 'stop' \| 'slow' \| 'normal' \| 'racing' \| 'danger';/);
  assert.match(md('connectors'), /connectorsAutoplayFrame\(target: readonly string\[\], tick: number, input\?: ConnectorsAutoplayOptions\)/);
  // no default, so a caller must pass it
  assert.match(md('meter'), /meterLevel\(value: number, input: \{/);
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

const docsOf = (pkg) =>
  readdirSync(join(ROOT, 'packages', pkg, 'docs')).map((file) => readFileSync(join(ROOT, 'packages', pkg, 'docs', file), 'utf8'));

test('the services, the modifier and the exported types those pages use are documented', () => {
  const md = docsOf('eva-ember').join('\n');
  for (const name of ['theme', 'toast'])
    assert.ok(md.includes('### `' + name + '` service'), name);
  for (const member of ['current', 'select', 'push', 'dismiss'])
    assert.match(md, new RegExp(`- \`${member}\` \\(`), member);
  for (const name of ['rangeFill', 'THEMES', 'parseTheme', 'Theme', 'SegmentOption', 'ToggleOption'])
    assert.match(md, new RegExp(`\\b${name}\\b`), name);
});

test('every documented class and attribute exists in eva-daisyui or daisyUI', () => {
  const cssUnder = (dir) =>
    readdirSync(dir, { recursive: true })
      .filter((file) => file.endsWith('.css'))
      .map((file) => readFileSync(join(dir, file), 'utf8'))
      .join('\n');
  const require = createRequire(join(ROOT, 'demo-app/package.json'));
  const daisy = join(require.resolve('daisyui'), '..');
  const css = cssUnder(join(ROOT, 'packages/eva-daisyui/src')) + cssUnder(daisy);
  const content = join(ROOT, 'demo-app/app/docs/content');
  const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const missing = [];
  for (const file of readdirSync(content)) {
    const page = JSON.parse(readFileSync(join(content, file), 'utf8'));
    for (const { name } of page.css?.classes ?? [])
      for (const part of name.split(' / '))
        if (!new RegExp(`\\.${escaped(part)}(?![\\w-])`).test(css)) missing.push(`${page.slug}: .${part}`);
    // data-* and aria-* must be read by a rule; native HTML attributes are HTML's
    for (const { name } of page.css?.attributes ?? [])
      for (const part of name.split(' / '))
        if (/^(data|aria)-/.test(part) && !new RegExp(`\\[${escaped(part.split('=')[0])}`).test(css)) missing.push(`${page.slug}: [${part}]`);
  }
  assert.deepEqual(missing, []);
});
