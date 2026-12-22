// Packs the five packages and checks what a consumer gets: README, licence,
// metadata, README examples that resolve inside the archive, and the PLAN.md
// entries for this work. See .claude/skills/verify-eva-ui/features/packages.md.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, normalize } from 'node:path';

const PACKAGES = [
  'eva-daisyui',
  'eva-ember',
  'eva-ember-flow',
  'eva-ember-topo',
  'eva-ember-post',
];
const REPO = 'git+https://github.com/ultish/eva-ui.git';
const MIT = [
  'Permission is hereby granted, free of charge, to any person obtaining a copy',
  'The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.',
  'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND',
];

const failures = [];
const fail = (where, what) => failures.push(`${where}: ${what}`);
const flat = (text) => text.replace(/\s+/g, ' ');

const work = mkdtempSync(join(tmpdir(), 'eva-pack-'));
const packed = {};
for (const name of PACKAGES) {
  const dest = join(work, name);
  execFileSync('pnpm', ['pack', '--pack-destination', dest], {
    cwd: join('packages', name),
    stdio: 'pipe',
  });
  const tarball = `${name}-${JSON.parse(readFileSync(join('packages', name, 'package.json'))).version}.tgz`;
  execFileSync('tar', ['-xzf', join(dest, tarball), '-C', dest]);
  const root = join(dest, 'package');
  packed[name] = {
    root,
    json: JSON.parse(readFileSync(join(root, 'package.json'))),
  };
}

// The archived file an import specifier points at, through the exports map.
function resolveExport(specifier) {
  const [name, ...rest] = specifier.split('/');
  const { root, json } = packed[name];
  const key = rest.length ? `./${rest.join('/')}` : '.';
  const pick = (target) =>
    typeof target === 'string' ? target : target?.default;
  let target = pick(json.exports[key]);
  if (!target) {
    for (const [pattern, value] of Object.entries(json.exports)) {
      const [head, tail] = pattern.split('*');
      if (tail === undefined || !key.startsWith(head) || !key.endsWith(tail))
        continue;
      const star = key.slice(head.length, key.length - tail.length);
      target = pick(value)?.replace('*', star);
    }
  }
  if (!target) return undefined;
  const file = join(root, target);
  return existsSync(file) ? file : undefined;
}

// Names an archived ES module exports (rollup output: `export { a as b }`).
function exportedNames(file) {
  const source = readFileSync(file, 'utf8');
  const names = new Set();
  for (const [, list] of source.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const part of list.split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop();
      if (name) names.add(name);
    }
  }
  if (/export default /.test(source)) names.add('default');
  return names;
}

function checkExample(where, code) {
  let found = 0;
  const ours = (s) => packed[s.split('/')[0]];
  for (const [, clause, specifier] of code.matchAll(
    /^\s*import\s+(?:type\s+)?([^'";]+?)\s+from\s+['"]([^'"]+)['"]/gm,
  )) {
    if (!ours(specifier)) continue;
    found++;
    const file = resolveExport(specifier);
    if (!file) {
      fail(where, `'${specifier}' is not in the archive`);
      continue;
    }
    const names = exportedNames(file);
    const braces = clause.match(/\{([^}]*)\}/);
    const wanted = (braces?.[1] ?? '')
      .split(',')
      .map((p) => p.trim().split(/\s+as\s+/)[0])
      .filter(Boolean);
    if (!clause.trim().startsWith('{')) wanted.push('default');
    for (const name of wanted) {
      if (!names.has(name))
        fail(where, `'${specifier}' does not export ${name}`);
    }
  }
  for (const [, specifier] of code.matchAll(
    /^\s*(?:@import|import)\s+['"]([^'"]+)['"]/gm,
  )) {
    if (!ours(specifier)) continue;
    found++;
    if (!resolveExport(specifier))
      fail(where, `'${specifier}' is not in the archive`);
  }
  return found;
}

for (const name of PACKAGES) {
  const { root, json } = packed[name];
  const read = (file) =>
    existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8') : null;

  const licence = read('LICENSE');
  if (licence === null) fail(name, 'no LICENSE in the archive');
  else {
    if (!licence.includes('EVA-UI')) fail(name, 'LICENSE does not credit EVA-UI');
    for (const line of MIT) {
      if (!flat(licence).includes(line))
        fail(name, `LICENSE lacks the MIT text "${line.slice(0, 40)}..."`);
    }
  }

  for (const key of ['description', 'license', 'keywords', 'homepage', 'bugs'])
    if (!json[key]?.length && !json[key]?.url)
      fail(name, `package.json has no ${key}`);
  if (json.repository?.url !== REPO) fail(name, 'package.json repository.url');
  if (json.repository?.directory !== `packages/${name}`)
    fail(name, 'package.json repository.directory');
  for (const [key, value] of Object.entries(json.exports)) {
    for (const target of typeof value === 'string' ? [value] : Object.values(value)) {
      if (!target.includes('*') && !existsSync(join(root, target)))
        fail(name, `exports["${key}"] points at ${target}, not in the archive`);
    }
  }

  const readme = read('README.md');
  if (readme === null) {
    fail(name, 'no README.md in the archive');
    continue;
  }
  if (!/^# .+\n\n[^#\n]/.test(readme))
    fail(name, 'README does not open with what the package is for');
  for (const heading of ['Install', 'Setup'])
    if (!new RegExp(`^## ${heading}$`, 'm').test(readme))
      fail(name, `README has no "## ${heading}" section`);
  let imports = 0;
  for (const [, code] of readme.matchAll(/^```\w*\n([\s\S]*?)^```/gm))
    imports += checkExample(`${name} README`, code);
  if (!imports) fail(name, 'README has no example that imports from the package');
  for (const [, link] of readme.matchAll(/\]\((?!https?:|#)([^)]+)\)/g))
    if (!existsSync(normalize(join(root, dirname('README.md'), link))))
      fail(name, `README links to ${link}, not in the archive`);
}

const plan = readFileSync('PLAN.md', 'utf8');
const section = (title) =>
  plan.split(/^## /m).find((part) => part.startsWith(title)) ?? '';
const entries = ['Phase 6', 'Housekeeping'].flatMap((title) =>
  section(title)
    .split('\n')
    .filter((line) => /^- \[.\] /.test(line)),
);
for (const topic of [/READMEs/, /licence notices/i, /Bundle size/])
  if (!entries.some((line) => line.startsWith('- [x]') && topic.test(line)))
    fail('PLAN.md', `no ticked entry matching ${topic}`);
for (const line of entries)
  if (line.startsWith('- [ ]') && !/(Owner|Open):\s+\S/.test(line))
    fail('PLAN.md', `open entry names no owner or reason: ${line.slice(6, 60)}`);

rmSync(work, { recursive: true, force: true });
if (failures.length) {
  console.error(failures.join('\n'));
  console.error(`packages: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log('packages: ok');
