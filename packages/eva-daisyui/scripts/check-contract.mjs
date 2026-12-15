// Enforces the token contract described at the top of src/themes.css.
//  1. themes.css: every --color-* value is var(--eu-*) or var(--color-*)  (no literals, no --fx-*)
//  2. themes.css: every --eu-* it references is defined in vars.css for ALL THREE themes
//  3. components.css / instruments.css / modern.css / integrations: report hex/rgb literals (EVA's own hardcodes are allow-listed)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const src = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const read = (f) => readFileSync(join(src, f), 'utf8');
let failed = false;
const fail = (m) => { failed = true; console.error('FAIL', m); };

const themes = read('themes.css');
const blocks = themes.split('@plugin "daisyui/theme"').slice(1);
const used = new Set();
for (const b of blocks) {
  const name = /name:\s*"([^"]+)"/.exec(b)?.[1];
  for (const m of b.matchAll(/(--color-[\w-]+):\s*([^;]+);/g)) {
    const v = m[2].trim();
    const ref = /^var\((--[\w-]+)\)$/.exec(v);
    if (!ref) fail(`${name} ${m[1]} = ${v} (must be var(--eu-*) or var(--color-*))`);
    else if (ref[1].startsWith('--eu-')) used.add(ref[1]);
    else if (!ref[1].startsWith('--color-')) fail(`${name} ${m[1]} references ${ref[1]}; only --eu-* / --color-* allowed`);
  }
}

const vars = read('vars.css');
const themeBlocks = { 'eva-original': '', 'eva-modern': '', 'eva-mono': '' };
for (const t of Object.keys(themeBlocks)) {
  const m = new RegExp(`\\[data-theme="${t}"\\]\\s*\\{([\\s\\S]*?)\\n\\}`).exec(vars);
  themeBlocks[t] = m ? m[1] : '';
}
for (const tok of used) for (const [t, body] of Object.entries(themeBlocks)) {
  if (!new RegExp(`${tok}\\s*:`).test(body)) fail(`${tok} not defined for ${t} in vars.css`);
}

const allow = new Set(['#050505', '#f4f1ea', '#e6e4de', '#050a07', '#7cc0ff', '#081426', '#060608', '#5ee993', '#060a08', '#b8160c', '#2c0402', '#7bb8f5', '#000', '#fff', '#cfcfcf', '#0a0a0a', '#ffffff']);
for (const f of ['components.css', 'instruments.css', 'charts.css', 'modern.css', 'integrations/choices.css', 'integrations/floating.css', 'integrations/milkdown.css', 'integrations/glide-data-grid.css']) {
  const css = read(f).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
    if (!allow.has(m[0].toLowerCase())) console.warn(`WARN ${f}: literal ${m[0]}`);
  }
}
console.log(failed ? 'contract: FAILED' : `contract: ok (${used.size} EVA tokens mapped, defined in all 3 themes)`);
process.exit(failed ? 1 : 0);
