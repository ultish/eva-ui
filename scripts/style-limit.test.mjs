// The style check's time limit. No Chrome. check-styles.test.mjs holds that
// the check runs under it.
//
//   node --test scripts/style-limit.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { styleCheckLimit } from './style-limit.mjs';

test('one component', () => {
  assert.equal(styleCheckLimit({ components: 1, serial: false }), 198);
  assert.equal(styleCheckLimit({ components: 1, serial: true }), 594);
});

test('a full run grows with each component', () => {
  assert.equal(styleCheckLimit({ components: 41, serial: false }), 918);
  assert.equal(styleCheckLimit({ components: 51, serial: false }), 1098);
});

test('a full serial run gets three times as long', () => {
  assert.equal(styleCheckLimit({ components: 41, serial: true }), 2754);
  assert.equal(styleCheckLimit({ components: 51, serial: true }), 3294);
});

test('an explicit --deadline wins, shorter or longer', () => {
  assert.equal(styleCheckLimit({ components: 41, serial: true, deadline: 5 }), 5);
  assert.equal(styleCheckLimit({ components: 1, serial: false, deadline: 7200 }), 7200);
});
