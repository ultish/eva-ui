import { click, currentURL, findAll, visit } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';

const source = (example: Element) =>
  example.querySelector('pre code')!.textContent!;

module('Acceptance | component docs', function (hooks) {
  setupApplicationTest(hooks);

  hooks.beforeEach(() => localStorage.removeItem('eva-theme'));

  for (const [gallery, slug] of [
    ['actions', 'button'],
    ['instruments', 'meter'],
    ['feedback', 'toast'],
  ]) {
    test(`the ${slug} specimen links to its detail page`, async function (assert) {
      await visit(`/${gallery}`);
      await click(`[data-component="${slug}"] a[data-doc-link]`);
      assert.strictEqual(currentURL(), `/components/${slug}`);
      assert.deepEqual(
        findAll('[data-doc-section]').map((el) =>
          el.getAttribute('data-doc-section'),
        ),
        [
          'purpose',
          'install',
          'examples',
          'api',
          'accessibility',
          'themes',
          'related',
        ],
      );
    });
  }

  test('the source beside an example is the one that renders it, and Copy copies it', async function (assert) {
    const written: string[] = [];
    const original = navigator.clipboard.writeText.bind(navigator.clipboard);
    navigator.clipboard.writeText = (text) => {
      written.push(text);
      return Promise.resolve();
    };
    try {
      await visit('/components/meter');
      const example = findAll('[data-example]')[0]!;
      const code = source(example);
      assert.true(code.includes("from 'eva-ember'"), 'is a full module');
      const label = /@label="([^"]+)"/.exec(code)![1]!;
      assert
        .dom('[data-example-preview] .eu-field-label', example)
        .hasText(label);

      await click(example.querySelector('[data-copy]')!);
      assert.deepEqual(written, [code]);
      assert.dom('[data-copy-status]', example).hasText('Copied');
    } finally {
      navigator.clipboard.writeText = original;
    }
  });

  test('the Meter arguments come with type, required flag and default', async function (assert) {
    await visit('/components/meter');
    assert
      .dom('[data-api="@value"]')
      .includesText('number')
      .includesText('required');
    assert
      .dom('[data-api="@max"]')
      .includesText('optional')
      .includesText('100');
  });

  test('the toast example pushes a toast through the service', async function (assert) {
    await visit('/components/toast');
    await click('[data-example-preview] [data-push="mint"]');
    assert
      .dom('[data-example-preview] .eva-toast[data-variant="mint"]')
      .exists();
  });

  test('an unknown component says so', async function (assert) {
    await visit('/components/nope');
    assert.dom('main').includesText('No documentation for "nope"');
  });
});
