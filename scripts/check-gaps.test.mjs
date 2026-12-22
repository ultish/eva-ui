import assert from 'node:assert/strict';
import test from 'node:test';
import { CHECKED, compare, documented, gapsOf } from './check-gaps.mjs';

const side = (over = {}) => ({ color: 'red', lineHeight: 'normal', ...over });
const entry = (reference, demo, extra = {}) => ({ reference, demo, reduced: { reference: {}, demo: {} }, ...extra });
const oracle = (parts) => ({ 'eva-original': { 1440: parts, 390: parts } });

test('a differing printed property is a gap; equal ones and frozen parts are not', () => {
  const gaps = gapsOf('countdown', oracle({
    lamp: entry(side(), side({ lineHeight: '24px' })),
    same: entry(side(), side()),
    frozen: { demo: side(), reduced: { demo: {} } },
  }));
  assert.deepEqual([...gaps], ['countdown lineHeight']);
});

test('focus, press and reduced-motion readings count, and reduced.x is the same gap as x', () => {
  const gaps = gapsOf('countdown', oracle({
    a: entry(side(), side(), { focus: { reference: 'solid 1px', demo: 'missing' }, pressReduced: { reference: '0.97', demo: 'none' } }),
    b: { ...entry(side(), side()), reduced: { reference: { animationName: 'x' }, demo: { animationName: 'none' } } },
  }));
  assert.deepEqual([...gaps].sort(), ['countdown animationName', 'countdown focus', 'countdown pressReduced']);
});

test('readings taken while a part is hovered or focused are gaps of their own', () => {
  const shape = (stroke, strokeWidth) => ({ stroke, strokeWidth });
  const gaps = gapsOf('system-map', oracle({
    slab: entry(side(), side(), {
      hover: { reference: shape('white', '3px'), demo: shape('orange', '3px') },
      focused: { reference: shape('white', '4px'), demo: shape('white', '3px') },
    }),
  }));
  assert.deepEqual([...gaps].sort(), ['system-map focused.strokeWidth', 'system-map hover.stroke']);
});

const doc = (rows) => `## G. other\n| x | `+'`color`'+` | no |\n## H. Local style check: instruments\n| component | property | reason |\n|---|---|---|\n${rows}\n## I. next\n| countdown | `+'`width`'+` | outside |\n`;

test('rows list components and properties; rows outside section H are ignored', () => {
  const { rows } = documented(doc('| countdown, emergency | `lineHeight`, `width` | wrappers hold no text |'));
  assert.deepEqual([...rows.keys()].sort(), ['countdown lineHeight', 'countdown width', 'emergency lineHeight', 'emergency width']);
});

test('an undocumented gap and a stale row are both reported', () => {
  const { rows } = documented(doc('| countdown | `width` | stale |'));
  const problems = compare(new Set(['countdown lineHeight']), rows, ['countdown']);
  assert.deepEqual(problems, [
    'gap with no row in COVERAGE.md section H: countdown lineHeight',
    'row for a gap that no longer exists: countdown width',
  ]);
});

test('a row with an empty reason does not count', () => {
  const { rows } = documented(doc('| countdown | `lineHeight` |  |'));
  assert.deepEqual(compare(new Set(['countdown lineHeight']), rows, ['countdown']), ['row has no reason: countdown lineHeight']);
});

test('a documented gap passes', () => {
  const { rows } = documented(doc('| countdown | `lineHeight` | wrappers |'));
  assert.deepEqual(compare(new Set(['countdown lineHeight']), rows, ['countdown']), []);
});

test('a missing section is an error', () => {
  assert.match(documented('# nothing').error, /no section/);
});

// Both fail if a component leaves CHECKED. compare() reports an undocumented gap for any
// component, so the first asserts membership; the second needs it to see a stale row.
for (const [title, component] of [
  ['System Map', 'system-map'], ['Scope', 'scope'], ['Phase Plot', 'phase-plot'], ['Meter', 'meter'], ['Level Bars', 'level-bars'],
  ['Stat Tile', 'stat-tile'], ['Status Plate', 'status-plate'], ['Hex Field', 'hex-field'], ['Waveform', 'waveform'],
  ['Area Chart', 'area-chart'], ['Bar Chart', 'bar-chart'], ['Line Chart', 'line-chart'],
]) {
  test(`a ${title} gap with no coverage row is rejected`, () => {
    assert.ok(CHECKED.includes(component), `${component} is not a checked component`);
    const gaps = gapsOf(component, oracle({ frame: entry(side(), side({ lineHeight: '24px' })) }));
    const { rows } = documented(doc(''));
    assert.deepEqual(compare(gaps, rows), [`gap with no row in COVERAGE.md section H: ${component} lineHeight`]);
  });

  test(`a ${title} row for a gap that is gone is rejected`, () => {
    const { rows } = documented(doc(`| ${component} | \`width\` | stale |`));
    assert.deepEqual(compare(new Set(), rows), [`row for a gap that no longer exists: ${component} width`]);
  });
}
