#!/usr/bin/env node
// Decides which Chrome steps prove.sh runs, and for which components, from what
// changed against the base branch.
//   node scripts/scope.mjs [--all] [--base <ref>] [--components a,b] [--sh]
// Prints the plan (what runs, what is skipped and why) to stderr. With --sh it
// prints shell assignments on stdout for prove.sh to eval.
//
// Rules, in order of trust:
//  - a file that is not listed below, or any change we cannot attribute, runs every step in full;
//  - a rule changed in components.css or modern.css goes to the components whose markup
//    (fixtures/style/parts.mjs) uses a class in the rule's selector;
//  - a template of one gallery page goes to the components that page shows;
//  - a demo test file goes to its own modules only; docs go nowhere.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { COMPONENTS, fixtureHtml } from '../fixtures/style/parts.mjs';
import { POPUP_COMPONENT, ROOT, TEST_ALWAYS, componentPages, modulesFor, pageRoutes, testFilter, testModules } from './scope-map.mjs';

// ---- CSS: which rules changed -------------------------------------------------

/** Flattens a stylesheet to one entry per leaf: a style rule without nested rules, or a
 *  declaration directly inside a rule that has nested rules. `chain` is the selectors from the
 *  outermost rule in; the enclosing @layer/@media/@supports go in the key. */
export function cssRules(text, context = '', chain = []) {
  const src = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  let i = 0;
  while (i < src.length) {
    let j = i;
    while (j < src.length && src[j] !== '{' && src[j] !== ';') j++;
    const prelude = src.slice(i, j).trim();
    if (src[j] === ';' || j >= src.length) {
      if (prelude) out.push({ chain, key: `${context}\u0000${chain.join(' >> ')}\u0000${prelude};` });
      i = j + 1;
      continue;
    }
    let depth = 1;
    let k = j + 1;
    for (; k < src.length && depth; k++) {
      if (src[k] === '{') depth++;
      else if (src[k] === '}') depth--;
    }
    const body = src.slice(j + 1, k - 1);
    if (/^@(layer|media|supports|container|scope)\b/.test(prelude)) {
      out.push(...cssRules(body, `${context} ${prelude}`, chain));
    } else if (body.includes('{') && !prelude.startsWith('@')) {
      out.push(...cssRules(body, context, [...chain, prelude]));
    } else {
      const own = [...chain, prelude];
      out.push({ chain: own, key: `${context}\u0000${own.join(' >> ')}\u0000${body.replace(/\s+/g, ' ').trim()}` });
    }
    i = k;
  }
  return out;
}

/** The rules present in one text and not (as often) in the other. */
export function changedRules(oldText, newText) {
  const count = (rules) => {
    const m = new Map();
    for (const r of rules) m.set(r.key, { ...r, n: (m.get(r.key)?.n ?? 0) + 1 });
    return m;
  };
  const a = count(cssRules(oldText ?? ''));
  const b = count(cssRules(newText ?? ''));
  const out = [];
  for (const [key, r] of [...a, ...b]) {
    if ((a.get(key)?.n ?? 0) !== (b.get(key)?.n ?? 0)) out.push(r);
  }
  return out;
}

/** The class names a rule needs: those in every selector of its chain. null when it cannot be
 *  attributed: no class anywhere (`:root`, `[data-theme]`), an @-rule such as @keyframes, or an
 *  innermost selector part that names neither a class nor `&` (so it could match anything). */
export function selectorClasses(chain) {
  if (chain.some((prelude) => prelude.startsWith('@'))) return null;
  const classes = new Set();
  chain.forEach((prelude, level) => {
    let depth = 0;
    let current = '';
    const parts = [];
    for (const ch of prelude) {
      if (ch === '(' || ch === '[') depth++;
      if (ch === ')' || ch === ']') depth--;
      if (ch === ',' && depth === 0) { parts.push(current); current = ''; } else current += ch;
    }
    parts.push(current);
    for (const part of parts) {
      const cleaned = stripNot(part).replace(/\[[^\]]*\]/g, '');
      const found = [...cleaned.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]);
      found.forEach((c) => classes.add(c));
      if (level === chain.length - 1 && !found.length && !part.includes('&')) classes.add('\u0000none');
    }
  });
  return classes.has('\u0000none') || !classes.size ? null : classes;
}

function stripNot(sel) {
  let out = sel;
  for (let at = out.indexOf(':not('); at !== -1; at = out.indexOf(':not(')) {
    let depth = 0;
    let end = at + 4;
    for (; end < out.length; end++) {
      if (out[end] === '(') depth++;
      if (out[end] === ')' && --depth === 0) break;
    }
    out = out.slice(0, at) + out.slice(end + 1);
  }
  return out;
}

/** class name -> style-check components whose markup (either side) uses it. */
export function classIndex() {
  const index = new Map();
  for (const c of COMPONENTS) {
    const html = fixtureHtml(c, 'reference') + fixtureHtml(c, 'demo');
    for (const m of html.matchAll(/class="([^"]*)"/g)) {
      for (const cls of m[1].split(/\s+/).filter(Boolean)) {
        if (!index.has(cls)) index.set(cls, new Set());
        index.get(cls).add(c.name);
      }
    }
  }
  return index;
}

/** Components for the changed rules of a stylesheet, or `{ all: why }`. */
export function attributeCss(oldText, newText) {
  const index = classIndex();
  const names = new Set();
  for (const rule of changedRules(oldText, newText)) {
    const classes = selectorClasses(rule.chain);
    const shown = rule.chain.join(' { ').slice(0, 70);
    if (!classes) return { all: `rule \`${shown}\` names no component class` };
    const hit = [...classes].filter((c) => index.has(c));
    if (!hit.length) return { all: `rule \`${shown}\` uses no class any component fixture uses` };
    hit.forEach((c) => index.get(c).forEach((n) => names.add(n)));
  }
  return { components: names };
}

// ---- files: what each one affects ---------------------------------------------

const SKILL = '.claude/skills/verify-eva-ui/';
const CSS_RULE_FILES = new Set(['packages/eva-daisyui/src/components.css', 'packages/eva-daisyui/src/modern.css']);

/** One change `{ file, oldText, newText }` -> `{ none } | { all } | { components, pages, tests }`. */
export function classify({ file, oldText, newText }) {
  if (/\.md$/.test(file) || file.startsWith('docs/') || file.startsWith(`${SKILL}features/`) || file === `${SKILL}SKILL.md`) {
    return { none: 'documentation only' };
  }
  if (CSS_RULE_FILES.has(file)) {
    const r = attributeCss(oldText, newText);
    return r.all ? { all: `${file}: ${r.all}` } : r.components.size ? { components: r.components } : { none: `${file}: only whitespace or comments changed` };
  }
  const oracle = file.match(/^fixtures\/style\/oracle\/([\w-]+)\.json$/);
  if (oracle) return { components: new Set([oracle[1]]) };
  const template = file.match(/^demo-app\/app\/templates\/([a-z-]+)\.gts$/);
  if (template && pageRoutes().includes(template[1])) {
    const route = template[1];
    const names = Object.entries(componentPages()).filter(([, p]) => p === route).map(([n]) => n);
    return { components: new Set(names), pages: new Set([route]) };
  }
  const test = file.match(/^demo-app\/tests\/(?:acceptance|integration|unit)\/[\w.-]+$/);
  if (test) {
    const modules = testModules()[file];
    return modules?.length ? { tests: new Set(modules) } : { all: `${file}: a test file with no module name` };
  }
  return { all: `${file}: not attributable to a component (shared CSS, fixture, check code or app code)` };
}

const STYLE_NAMES = COMPONENTS.map((c) => c.name);

/** The plan: for each Chrome step, `{ run, why }` where run is false or the arguments. */
export function plan({ all = false, components = null, changes = [] }) {
  const why = [];
  let everything = all ? '--all' : null;
  const comps = new Set(components ?? []);
  const pages = new Set();
  const modules = new Set();
  if (!everything && components === null) {
    if (!changes.length) everything = 'no change against the base to attribute';
    for (const change of changes) {
      const r = classify(change);
      if (r.all) { everything = r.all; break; }
      if (r.none) { why.push(`${change.file}: ${r.none}`); continue; }
      why.push(`${change.file} -> ${[...(r.components ?? []), ...(r.pages ?? []), ...(r.tests ?? [])].join(', ')}`);
      r.components?.forEach((c) => comps.add(c));
      r.pages?.forEach((p) => pages.add(p));
      r.tests?.forEach((m) => modules.add(m));
    }
  }
  if (everything) {
    return { reason: everything, selection: why, steps: Object.fromEntries(['tests', 'styles', 'popups', 'phone'].map((s) => [s, { run: true, args: [], why: `all (${everything})` }])) };
  }
  const named = (list) => [...list].sort().join(' ');
  const steps = {};
  const byPage = componentPages();
  // demo tests
  const testModulesWanted = new Set(modules);
  let componentModules = false;
  for (const c of comps) for (const m of modulesFor(c)) { testModulesWanted.add(m); componentModules = true; }
  if (comps.size || pages.size) TEST_ALWAYS.forEach((m) => testModulesWanted.add(m));
  steps.tests = testModulesWanted.size
    ? { run: true, filter: testFilter([...testModulesWanted]), args: [], why: `modules: ${[...testModulesWanted].join('; ')}${componentModules || !comps.size ? '' : ' (no test names these components; shared modules only)'}` }
    : { run: false, why: 'no demo test module is affected' };
  // style check
  const styleComps = [...comps].filter((c) => STYLE_NAMES.includes(c));
  steps.styles = styleComps.length
    ? { run: true, args: styleComps.sort(), why: `components: ${named(styleComps)}` }
    : { run: false, why: 'no style-check component is affected' };
  // popups
  const popupSteps = new Set([...comps].map((c) => POPUP_COMPONENT[c]).filter(Boolean));
  steps.popups = popupSteps.size
    ? { run: true, args: [...popupSteps].sort(), why: `steps: ${named(popupSteps)}` }
    : { run: false, why: 'no popup, dialog, select or widget component is affected' };
  // phone width
  const phonePages = new Set([...pages, ...[...comps].map((c) => byPage[c]).filter(Boolean)]);
  steps.phone = phonePages.size
    ? { run: true, args: [...phonePages].sort(), why: `pages: ${named(phonePages)}` }
    : { run: false, why: 'no gallery page is affected' };
  return { reason: null, selection: why, steps };
}

// ---- git ----------------------------------------------------------------------

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });

export function baseRef(requested) {
  if (requested) return git('merge-base', 'HEAD', requested).trim();
  for (const ref of ['origin/main', 'main']) {
    try { return git('merge-base', 'HEAD', ref).trim(); } catch { /* try the next */ }
  }
  throw new Error('no base branch found (origin/main or main); pass --base <ref> or --all');
}

/** Files changed against the base, working tree and untracked files included. */
export function gitChanges(base) {
  const files = new Set(git('diff', '--name-only', '--no-renames', base).split('\n').filter(Boolean));
  git('ls-files', '-o', '--exclude-standard').split('\n').filter(Boolean).forEach((f) => files.add(f));
  return [...files].sort().map((file) => {
    let oldText = null;
    try { oldText = execFileSync('git', ['show', `${base}:${file}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 }); } catch { /* new file */ }
    const abs = path.join(ROOT, file);
    return { file, oldText, newText: existsSync(abs) ? readFileSync(abs, 'utf8') : null };
  });
}

// ---- CLI ----------------------------------------------------------------------

const q = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;

function report(result, heading) {
  const lines = [heading];
  for (const s of result.selection) lines.push(`  change: ${s}`);
  if (result.reason) lines.push(`  everything runs: ${result.reason}`);
  lines.push('  always runs: install, scope test, gap tests, awake tests, lint, types, contract, gap check, docs tests, docs check');
  for (const [name, s] of Object.entries(result.steps)) {
    lines.push(`  ${s.run ? 'RUN ' : 'SKIP'} ${name}: ${s.why}`);
  }
  return lines.join('\n');
}

function main() {
  const argv = process.argv.slice(2);
  const opt = (name) => { const i = argv.indexOf(name); return i === -1 ? null : argv[i + 1]; };
  const components = opt('--components')?.split(',').filter(Boolean) ?? null;
  const known = new Set([...STYLE_NAMES, ...Object.keys(componentPages()), ...Object.keys(POPUP_COMPONENT)]);
  const unknown = (components ?? []).filter((c) => !known.has(c));
  if (unknown.length) {
    console.error(`unknown component: ${unknown.join(', ')}\nknown: ${[...known].sort().join(' ')}`);
    process.exit(2);
  }
  const all = argv.includes('--all');
  let changes = [];
  let heading = all ? 'scope: --all' : `scope: components ${components?.join(', ')}`;
  if (!all && !components) {
    const base = baseRef(opt('--base'));
    changes = gitChanges(base);
    heading = `scope: ${changes.length} changed file(s) against ${base.slice(0, 7)}`;
  }
  const result = plan({ all, components, changes });
  console.error(report(result, heading));
  if (argv.includes('--sh')) {
    const { steps } = result;
    const out = [`TESTS_FILTER=${q(steps.tests.run ? steps.tests.filter ?? '' : '')}`];
    for (const [name, key] of [['tests', 'TESTS'], ['styles', 'STYLES'], ['popups', 'POPUPS'], ['phone', 'PHONE']]) {
      out.push(`RUN_${key}=${steps[name].run ? 1 : 0}`, `${key}_ARGS=${q((steps[name].args ?? []).join(' '))}`);
    }
    console.log(out.join('\n'));
  } else {
    console.log(JSON.stringify(result, null, 2));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
