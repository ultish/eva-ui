import { visit } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';

const GENERIC = /^(serif|sans-serif|monospace|cursive|system-ui|ui-.+)$/;
const unquote = (name: string) => name.trim().replace(/^["']|["']$/g, '');

// A family with no loaded face silently falls back to the next in the stack.
module('Acceptance | fonts', function (hooks) {
  setupApplicationTest(hooks);

  for (const theme of ['eva-original', 'eva-modern', 'eva-mono']) {
    test(`${theme}: every font the gallery text asks for loads`, async function (assert) {
      for (const page of [
        'actions',
        'forms',
        'feedback',
        'data',
        'navigation',
        'instruments',
      ]) {
        await visit(`/${page}?theme=${theme}`);
        const root = document.querySelector('#ember-testing')!;
        const asked = new Set(
          [...root.querySelectorAll('[data-component] *')]
            .filter((el) =>
              [...el.childNodes].some(
                (node) =>
                  node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
              ),
            )
            .map((el) =>
              unquote(getComputedStyle(el).fontFamily.split(',')[0]!),
            )
            .filter((name) => !GENERIC.test(name)),
        );
        await document.fonts.ready;
        const loaded = new Set(
          [...document.fonts]
            .filter((face) => face.status === 'loaded')
            .map((face) => unquote(face.family)),
        );
        assert.deepEqual(
          [...asked].filter((name) => !loaded.has(name)),
          [],
          `${page}: families that never loaded`,
        );
      }
    });
  }
});
