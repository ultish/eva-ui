// The "Eva class names" page: the hand-written lists (class-names.json) checked
// against the CSS of eva-daisyui and the installed daisyUI, with what can be
// read from the CSS filled in. scripts/docs.mjs writes the result.
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const daisyui = dirname(
  createRequire(fileURLToPath(new URL('../packages/eva-daisyui/package.json', import.meta.url))).resolve('daisyui/package.json'),
);

const cssFiles = (dir) =>
  readdirSync(dir, { recursive: true })
    .filter((file) => file.endsWith('.css'))
    .sort()
    .map((file) => readFileSync(join(dir, file), 'utf8'));

/**
 * Every style rule of a stylesheet: the classes of its selector and the
 * declarations inside it, nested rules included.
 */
function rules(css) {
  const found = [];
  const open = [];
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(["'])(?:\\.|(?!\1)[^\\\n])*\1/g, '""');
  for (const [, text, end] of bare.matchAll(/([^{};]*)([{};]|$)/g)) {
    if (end === '{') {
      // an at-rule's prelude names no class (`@layer utilities.eva`)
      const names = text.trim().startsWith('@') ? [] : [...text.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)].map((m) => m[1]);
      const rule = { names, body: '' };
      found.push(rule);
      open.push(rule);
      continue;
    }
    for (const rule of open) rule.body += `${text};`;
    if (end === '}') open.pop();
  }
  return found;
}

const EVA_VARIABLE = /var\(\s*(--(?:eu|eva|fx|mtr)-[\w-]+)/g;
const variablesIn = (text) => [...text.matchAll(EVA_VARIABLE)].map((m) => m[1]);

/**
 * The page's data, and what stops it from being true: a class in the CSS that no
 * list names, a listed one that is gone, or an entry without a description.
 */
export function classNames(root) {
  const docs = join(root, 'demo-app/app/docs');
  const page = JSON.parse(readFileSync(join(docs, 'class-names.json'), 'utf8'));
  const problems = [];
  const problem = (text) => problems.push(`class-names: ${text}`);

  const daisy = new Set(['components', 'utilities', 'base'].flatMap((dir) => cssFiles(join(daisyui, dir))).flatMap(rules).flatMap((r) => r.names));
  const own = cssFiles(join(root, 'packages/eva-daisyui/src'));
  const styled = own.flatMap(rules);
  const added = new Set(styled.flatMap((r) => r.names).filter((name) => !daisy.has(name)));

  const listed = [...page.aliases, ...page.variants, ...page.parts.flatMap((p) => p.classes)].map((e) => e.name);
  const { prefixes, names: excluded } = page.excluded;
  const all = new Set();
  for (const name of [...listed, ...excluded]) {
    if (all.has(name)) problem(`.${name} is listed twice`);
    all.add(name);
    if (!added.has(name)) problem(`.${name} is listed but not in the CSS${daisy.has(name) ? ' as an addition to daisyUI' : ''}`);
  }
  for (const name of [...added].sort())
    if (!all.has(name) && !prefixes.some((prefix) => name.startsWith(prefix)))
      problem(`.${name} is in the CSS but not listed (add it to demo-app/app/docs/class-names.json)`);

  const content = (slug) => JSON.parse(readFileSync(join(docs, 'content', `${slug}.json`), 'utf8'));
  /** An entry's own description, or the one the component's page gives it. */
  const described = ({ from, description, ...entry }) => {
    const found = from && content(from).css?.classes?.find((c) => c.name.split(' / ').includes(entry.name));
    const text = found ? found.description : description;
    if (!text) problem(`.${entry.name} has no description`);
    return { ...entry, description: text ?? '' };
  };

  const reads = (name) => [...new Set(styled.filter((r) => r.names.includes(name)).flatMap((r) => variablesIn(r.body)))].sort();

  // a variable built from others (--eva-label) needs those defined too
  const definitions = new Map();
  for (const [, name, value] of own.join('\n').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(--(?:eu|eva|fx|mtr)-[\w-]+)\s*:\s*([^;{}]+)/g))
    definitions.set(name, [...(definitions.get(name) ?? []), ...variablesIn(value)]);

  const parts = page.parts.map((part) => ({
    ...part,
    package: content(part.docs).package,
    classes: part.classes.map((entry) => ({ ...described(entry), reads: reads(entry.name) })),
  }));
  const needed = new Set(parts.flatMap((p) => p.classes.flatMap((c) => c.reads)));
  for (const name of needed) for (const next of definitions.get(name) ?? []) needed.add(next);

  const GROUPS = [
    ['Colours and effects', '--eu-'],
    ['Fonts and label type', '--eva-'],
    ['Modern and Mono structure', '--fx-'],
    ['Meter colours', '--mtr-'],
  ];
  const { excluded: _, ...text } = page;
  return {
    problems,
    data: {
      ...text,
      aliases: page.aliases.map(described),
      variants: page.variants.map(described),
      parts,
      needed: GROUPS.map(([title, prefix]) => ({ title, names: [...needed].filter((n) => n.startsWith(prefix)).sort() })).filter((g) => g.names.length),
      block: readFileSync(join(docs, 'port-classes.css'), 'utf8'),
    },
  };
}
