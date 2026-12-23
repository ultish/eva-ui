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

test('the committed docs pass: nothing public is without a page', () => {
  const { status, text } = run('check', copy());
  assert.equal(status, 0, text);
  assert.doesNotMatch(text, /no page yet/);
  assert.match(text, /docs: ok/);
});

/** Regenerates after a change, so that only the missing page can fail it. */
const checkAfter = (change) => {
  const root = copy();
  change(root);
  run('write', root);
  return run('check', root);
};

test('a component, a service or a gallery specimen that loses its page fails the check', () => {
  for (const [slug, missing] of [
    ['system-map', ['EvaSystemMap (eva-ember-topo)', 'gallery: system-map']],
    ['topo-map', ['EvaTopoMap (eva-ember-topo)', 'gallery: topo-map']],
    ['flow', ['EvaFlow (eva-ember-flow)', 'gallery: flow']],
    ['post-layer', ['EvaPostLayer (eva-ember-post)', 'EvaPostService (eva-ember-post)']],
    ['theme', ['ThemeService (eva-ember)']],
    ['slider', ['rangeFill (eva-ember)']],
  ]) {
    const { status, text } = checkAfter((root) => rmSync(join(root, `demo-app/app/docs/content/${slug}.json`)));
    assert.equal(status, 1, text);
    for (const name of missing) assert.ok(text.includes(`no page yet: ${name}\n`), `${slug}: ${name}\n${text}`);
  }
});

test('a new public component, service, modifier or specimen fails the check until it has a page', () => {
  const add = (pkg, file, source, line) => (root) => {
    writeFileSync(join(root, `packages/${pkg}/src/${file}`), source);
    appendFileSync(join(root, `packages/${pkg}/src/index.ts`), line + '\n');
  };
  for (const [change, missing] of [
    [add('eva-ember', 'components/added.gts', 'export default class Added {}\n', "export { default as EvaAdded } from './components/added.gts';"), 'EvaAdded (eva-ember)'],
    [add('eva-ember-topo', 'components/added.ts', 'export default class Added {}\n', "export { default as AddedTopo } from './components/added.ts';"), 'AddedTopo (eva-ember-topo)'],
    [add('eva-ember', 'services/added.ts', 'export default class Added {}\n', "export type { default as AddedService } from './services/added.ts';"), 'AddedService (eva-ember)'],
    [add('eva-ember', 'modifiers/added.ts', 'export default 1;\n', "export { default as addedModifier } from './modifiers/added.ts';"), 'addedModifier (eva-ember)'],
    [(root) => appendFileSync(join(root, 'demo-app/app/templates/data.gts'), '<template><Specimen @name="added-specimen" /></template>\n'), 'gallery: added-specimen'],
  ]) {
    const { status, text } = checkAfter(change);
    assert.equal(status, 1, text);
    assert.ok(text.includes(`no page yet: ${missing}\n`), `${missing}\n${text}`);
  }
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

test('the addon pages give every argument, model and preset of the map, flow and post layer', () => {
  const md = (pkg, slug) => readFileSync(join(ROOT, `packages/${pkg}/docs/${slug}.md`), 'utf8');
  const has = (text, names, what) => {
    for (const name of names) assert.ok(text.includes('`' + name + '`'), `${what}: ${name}`);
  };
  has(md('eva-ember-topo', 'system-map'), ['@nodes', '@links', '@groups', '@center', '@plate', '@layout', '@selected', '@defaultSelected', '@onSelect', '@compact', '@animate', '@minScale', '@ariaLabel', 'SystemMapNode', 'SystemMapLink', 'SystemMapGroup', 'SystemMapPlate', 'EvaSystemMapData'], 'system-map');
  for (const preset of ['systemMapTriad(', 'systemMapKubernetes(', 'systemMapFleet(', 'systemMapFail(', 'new SystemMapCascade('])
    assert.ok(md('eva-ember-topo', 'system-map').includes(preset), preset);
  const topo = md('eva-ember-topo', 'topo-map');
  const source = readFileSync(join(ROOT, 'packages/eva-ember-topo/src/components/topo-map.gts'), 'utf8');
  const args = source.split('  Args: {')[1].split('\n  Blocks:')[0];
  for (const [, name] of args.matchAll(/^    (\w+)\??:/gm)) assert.ok(topo.includes('`@' + name + '`'), `topo-map: @${name}`);
  has(topo, ['TopoSurface', 'TopoGeoSurface', 'TopoTilesSurface', 'TopoCustomSurface', 'TopoHeightmapSurface', 'TopoGridSurface', 'EvaTopoMarker', 'EvaTopoSpike', 'EvaTopoZone', 'EvaTopoLayer', 'TopoViewPreset'], 'topo-map');
  assert.match(topo, /no default tile URL/i);
  assert.match(topo, /\{z\}\/\{x\}\/\{y\}\.png/);
  has(md('eva-ember-flow', 'flow'), ['@graph', '@breached', '@defaultBreached', '@onBreachedChange', '@edgeBreach', '@interactive', '@controls', '@height', '@fitView', '@fitViewOptions', '@phoneFit', '@onInit', 'EvaFlowGraph', 'EvaFlowStackNode', 'EvaFlowListingNode', 'EvaFlowLink', 'EVA_FLOW_SAMPLE', 'EVA_FLOW_SAMPLE_FIT'], 'flow');
  assert.ok(md('eva-ember-flow', 'flow').includes('new EvaFlowIntrusion('));
  has(md('eva-ember-post', 'post-layer'), ['@theme', 'enabled', 'setEnabled', 'toggle', 'unavailable'], 'post-layer');
  assert.match(md('eva-ember-post', 'post-layer'), /data-bloom/);
});

test('a public component, service or modifier exported by name needs a page too', () => {
  const add = (file, source, line) => (root) => {
    writeFileSync(join(root, `packages/eva-ember/src/${file}`), source);
    appendFileSync(join(root, 'packages/eva-ember/src/index.ts'), line + '\n');
  };
  const component = "import Component from '@glimmer/component';\nexport class Named extends Component {}\n";
  for (const [change, missing] of [
    [add('components/named.gts', component, "export { Named as EvaNamed } from './components/named.gts';"), 'EvaNamed'],
    [add('components/plate.gts', 'export const Plate = <template><p>plate</p></template>;\n', "export { Plate as EvaPlate } from './components/plate.gts';"), 'EvaPlate'],
    [add('services/clock.ts', "import Service from '@ember/service';\nexport class Clock extends Service {}\n", "export { Clock as ClockService } from './services/clock.ts';"), 'ClockService'],
    [add('modifiers/glow.ts', "import { modifier } from 'ember-modifier';\nexport const glow = modifier(() => {});\n", "export { glow } from './modifiers/glow.ts';"), 'glow'],
    // neither the folder nor the export form hides one
    [add('elsewhere.ts', component, "export * from './elsewhere.ts';"), 'Named'],
  ]) {
    const { status, text } = checkAfter(change);
    assert.equal(status, 1, text);
    assert.ok(text.includes(`no page yet: ${missing} (eva-ember)\n`), `${missing}\n${text}`);
  }
});

test('an exported helper or type in those folders needs no page of its own', () => {
  const { status, text } = checkAfter((root) => {
    writeFileSync(join(root, 'packages/eva-ember/src/components/helpers.ts'), "export function level(n: number) { return n; }\nexport const LIMIT = 3;\nexport type Level = 'a' | 'b';\nexport interface Row { a: number }\n");
    appendFileSync(join(root, 'packages/eva-ember/src/index.ts'), "export { level, LIMIT, type Level, type Row } from './components/helpers.ts';\n");
  });
  assert.equal(status, 0, text);
});

test('the Logic Flow page shows methods as callable and names only types it gives', () => {
  const md = readFileSync(join(ROOT, 'packages/eva-ember-flow/docs/flow.md'), 'utf8');
  for (const line of [
    '- `zoomIn` (`() => void`',
    '- `zoomOut` (`() => void`',
    '- `fitView` (`(options?: EvaFlowFitOptions) => void`',
    '- `getViewport` (`() => { x: number; y: number; zoom: number; }`',
  ])
    assert.ok(md.includes(line), line);
  assert.doesNotMatch(md, /ReturnType<|\bViewport\b|`plan`|Ported from/);
  assert.match(md, /#### `EvaFlowCellState`\n\n[^\n]*`ok`[^\n]*`breach`/);
});

test('the post layer page says how bare data-bloom, box and combined values glow', () => {
  const md = readFileSync(join(ROOT, 'packages/eva-ember-post/docs/post-layer.md'), 'utf8');
  for (const value of ['`data-bloom`', '`box`', '`text`', '`box text`', '`::before`', '`::after`', '`<canvas>`', '`<svg>`'])
    assert.ok(md.includes(value), value);
});

// ---- the Eva class names page ------------------------------------------------

const CLASS_MD = 'packages/eva-daisyui/docs/class-names.md';
const COMPONENTS_CSS = 'packages/eva-daisyui/src/components.css';

test('a class added to the CSS fails the check, by name, until the class names page lists it', () => {
  for (const name of ['eva-new-part', 'btn-frantic']) {
    const root = copy();
    appendFileSync(join(root, COMPONENTS_CSS), `\n[data-theme^="eva-"] .${name} { color: var(--eu-ink); }\n`);
    const { status, text } = run('check', root);
    assert.equal(status, 1, text);
    assert.ok(text.includes(`class-names: .${name} is in the CSS but not listed`), text);
  }
});

test('a listed class that leaves the CSS fails the check, by name', () => {
  for (const name of ['eva-toast-x', 'badge-plate', 'btn-monolith', 'gdg-root']) {
    const root = copy();
    const src = join(root, 'packages/eva-daisyui/src');
    for (const file of readdirSync(src, { recursive: true }).filter((f) => f.endsWith('.css'))) {
      const path = join(src, file);
      writeFileSync(path, readFileSync(path, 'utf8').replaceAll(new RegExp(`\\.${name}(?![\\w-])`, 'g'), '.btn'));
    }
    const { status, text } = run('check', root);
    assert.equal(status, 1, text);
    assert.ok(text.includes(`class-names: .${name} is listed but not in the CSS`), text);
  }
});

test('an internal eu- class needs no entry on the class names page', () => {
  const root = copy();
  appendFileSync(join(root, COMPONENTS_CSS), '\n.eu-new-internal { color: var(--eu-ink); }\n');
  const { status, text } = run('check', root);
  assert.equal(status, 0, text);
});

test('the class names markdown says where the styling applies and lists each name once', () => {
  const md = readFileSync(join(ROOT, CLASS_MD), 'utf8');
  assert.ok(md.includes('`[data-theme^="eva-"]`'), 'the scoping selector');
  for (const name of ['btn-nominal', 'btn-emergency', 'btn-monolith', 'badge-nominal', 'badge-emergency', 'badge-monolith', 'badge-plate', 'progress-grey', 'progress-sm', 'progress-lg', 'eva-hazard', 'eva-jp', 'eva-seg', 'eva-row', 'eva-card-episode', 'eva-toast', 'eva-grid']) {
    const rows = md.split('\n').filter((line) => line.startsWith(`| \`${name}\` |`));
    assert.equal(rows.length, 1, name);
  }
});

test('the copyable block holds no colour literal and no Eva variable', () => {
  const md = readFileSync(join(ROOT, CLASS_MD), 'utf8');
  const block = md.split('```css\n')[1].split('```')[0].replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(block, /\.btn-nominal/);
  assert.doesNotMatch(block, /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(|--(eu|eva|fx)-/i);
  assert.doesNotMatch(block, /\b(white|black|grey|gray|red|green|blue|amber|transparent)\b(?![\w-])(?=\s*[;,)])/i);
});
