#!/usr/bin/env node
// Holds the gaps the style oracle records against docs/COVERAGE.md, in both directions.
//
//   node scripts/check-gaps.mjs
//
// A gap is a property where the reference CSS and the demo differ in
// fixtures/style/oracle/<component>.json, in a property `pnpm check:styles --update`
// prints. For the components in CHECKED, every gap must be named in a row of the
// COVERAGE.md section "H. Local style check: instruments", and every row must name a
// gap that still exists. A row reads `| component, component | `prop`, `prop` | reason |`.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { reportsGap } from './gap-props.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const CHECKED = ['alert-flash', 'emergency-hex', 'emergency', 'countdown', 'connectors', 'sync-block', 'offset-strips', 'scope', 'phase-plot', 'topo-map', 'flow', 'meter', 'level-bars', 'stat-tile', 'status-plate', 'hex-field', 'waveform', 'area-chart', 'bar-chart', 'line-chart', 'system-map'];
const SECTION = /^## H\. /m;

/** Set of "component prop" for every printed property where reference and demo differ. */
export function gapsOf(component, oracle) {
  const out = new Set();
  for (const widths of Object.values(oracle)) {
    for (const parts of Object.values(widths)) {
      for (const entry of Object.values(parts)) {
        if (!entry.reference) continue;
        const pairs = Object.entries(entry.reference).map(([prop, value]) => [prop, value, entry.demo[prop]]);
        if (entry.focus) pairs.push(['focus', entry.focus.reference, entry.focus.demo]);
        for (const key of ['press', 'pressReduced']) {
          if (entry[key]) pairs.push([key, entry[key].reference, entry[key].demo]);
        }
        for (const key of ['hover', 'focused']) {
          for (const [prop, value] of Object.entries(entry[key]?.reference ?? {})) {
            pairs.push([`${key}.${prop}`, value, entry[key].demo[prop]]);
          }
        }
        for (const [prop, value] of Object.entries(entry.reduced?.reference ?? {})) {
          pairs.push([`reduced.${prop}`, value, entry.reduced.demo[prop]]);
        }
        for (const [prop, reference, demo] of pairs) {
          if (reference === demo) continue;
          const base = prop.replace(/^reduced\./, '');
          if (reportsGap(component, prop)) out.add(`${component} ${base}`);
        }
      }
    }
  }
  return out;
}

/** Set of "component prop" named in the rows of section H, with each row's reason. */
export function documented(markdown) {
  const start = markdown.search(SECTION);
  if (start < 0) return { rows: new Map(), error: 'docs/COVERAGE.md has no section "H. Local style check: instruments"' };
  const rest = markdown.slice(start + 1);
  const end = rest.search(/^## /m);
  const body = end < 0 ? rest : rest.slice(0, end);
  const rows = new Map();
  for (const line of body.split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length < 5 || !cells[1] || /^-+$/.test(cells[1]) || cells[1] === 'component') continue;
    const components = cells[1].split(',').map((c) => c.trim());
    const props = [...cells[2].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    const reason = cells[3];
    for (const c of components) for (const p of props) rows.set(`${c} ${p}`, reason);
  }
  return { rows };
}

export function compare(gaps, rows, checked = CHECKED) {
  const problems = [];
  for (const gap of [...gaps].sort()) {
    if (!rows.has(gap)) problems.push(`gap with no row in COVERAGE.md section H: ${gap}`);
    else if (!rows.get(gap)) problems.push(`row has no reason: ${gap}`);
  }
  for (const key of [...rows.keys()].sort()) {
    const component = key.split(' ')[0];
    if (checked.includes(component) && !gaps.has(key)) problems.push(`row for a gap that no longer exists: ${key}`);
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = new Set();
  for (const name of CHECKED) {
    const oracle = JSON.parse(await readFile(path.join(ROOT, 'fixtures/style/oracle', `${name}.json`), 'utf8'));
    for (const gap of gapsOf(name, oracle)) all.add(gap);
  }
  const { rows, error } = documented(await readFile(path.join(ROOT, 'docs/COVERAGE.md'), 'utf8'));
  const problems = error ? [error] : compare(all, rows);
  if (problems.length) {
    console.error(`gaps: failed\n${problems.join('\n')}`);
    process.exit(1);
  }
  console.log(`gaps: ok (${all.size} gaps in ${CHECKED.length} components, each documented)`);
}
