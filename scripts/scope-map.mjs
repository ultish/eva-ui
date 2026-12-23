// What each Chrome step can be asked to run alone, and how a component name
// finds its pages, popup steps and demo test modules. Read by scope.mjs (the
// selection) and by the scripts themselves (popups.mjs, phone.mjs), so a name
// that works in prove.sh works on the command line.
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const list = (rel) => readdirSync(new URL(`../${rel}`, import.meta.url));

/** The steps of scripts/popups.mjs, each a separate flow. */
export const POPUP_STEPS = ['modal', 'tooltip', 'dropdown', 'select', 'widgets', 'editor'];
/** Which popup step a component's behaviour belongs to. A component not here has no popup. */
export const POPUP_COMPONENT = {
  dialog: 'modal',
  tooltip: 'tooltip',
  dropdown: 'dropdown',
  select: 'select',
  'alert-dialog': 'widgets',
  popover: 'widgets',
  toast: 'widgets',
  choices: 'widgets',
  input: 'widgets',
  'markdown-editor': 'editor',
};
/** Demo test modules that look at every component; a scoped test run keeps them. */
export const TEST_ALWAYS = ['Acceptance | gallery', 'Acceptance | touch behaviour', 'Acceptance | fonts'];

/** Gallery pages: the route names in demo-app/app/pages.ts, plus the home page, `index`. */
export function pageRoutes() {
  return [...read('demo-app/app/pages.ts').matchAll(/route: '([a-z-]+)'/g)].map((m) => m[1]);
}

/** component name -> gallery page, from each template's `@name="..."` sections. */
export function componentPages() {
  const map = {};
  for (const route of pageRoutes()) {
    for (const m of read(`demo-app/app/templates/${route}.gts`).matchAll(/@name="([a-z-]+)"/g)) map[m[1]] = route;
  }
  return map;
}

/** Test file -> its module names, for every demo test. */
export function testModules() {
  const found = {};
  for (const dir of ['acceptance', 'integration', 'unit']) {
    for (const file of list(`demo-app/tests/${dir}`).filter((f) => /\.(ts|gts|js)$/.test(f))) {
      const rel = `demo-app/tests/${dir}/${file}`;
      found[rel] = [...read(rel).matchAll(/\bmodule\(\s*(?:\n\s*)?'([^']+)'/g)].map((m) => m[1]);
    }
  }
  return found;
}

/** The demo test modules that name `component` (any file that names it). */
export function modulesFor(component) {
  // the name as a string or as a data-component value, not as a word in prose or a tag
  const word = new RegExp(`['"\`]${component}['"\`]|data-component="${component}"`);
  const out = new Set();
  for (const [file, modules] of Object.entries(testModules())) {
    if (word.test(read(file))) modules.forEach((m) => out.add(m));
  }
  return [...out];
}

/** QUnit filter regex source matching every test of the given module names. */
export function testFilter(modules) {
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return `/^(?:${[...new Set(modules)].map(esc).join('|')})/i`;
}
