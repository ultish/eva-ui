import {
  click,
  currentURL,
  find,
  findAll,
  visit,
  waitFor,
  waitUntil,
} from '@ember/test-helpers';
import { openTooltip } from 'floating-ember/test-support';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';

const SECTIONS = [
  'purpose',
  'install',
  'examples',
  'api',
  'accessibility',
  'themes',
  'related',
];

const source = (example: Element) =>
  example.querySelector('pre code')!.textContent;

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
        SECTIONS,
      );
    });
  }

  for (const gallery of [
    'actions',
    'forms',
    'feedback',
    'data',
    'navigation',
  ]) {
    test(`every ${gallery} specimen links to a detail page`, async function (assert) {
      await visit(`/${gallery}`);
      const names = findAll('[data-component]').map((el) =>
        el.getAttribute('data-component')!,
      );
      assert.true(names.length > 0);
      for (const name of names) {
        await visit(`/${gallery}`);
        const link = `[data-component="${name}"] a[data-doc-link]`;
        assert.dom(link).exists(name);
        await click(link);
        assert.deepEqual(
          findAll('[data-doc-section]')
            .filter((el) => el.textContent.trim())
            .map((el) => el.getAttribute('data-doc-section')),
          SECTIONS,
          name,
        );
      }
    });
  }

  const INSTRUMENTS = [
    'alert-flash',
    'emergency-hex',
    'emergency',
    'connectors',
    'countdown',
    'level-bars',
    'stat-tile',
    'status-plate',
    'area-chart',
    'bar-chart',
    'line-chart',
    'hex-field',
    'waveform',
    'phase-plot',
    'scope',
    'offset-strips',
    'sync-block',
  ];

  for (const slug of INSTRUMENTS) {
    test(`the ${slug} specimen links to a complete detail page`, async function (assert) {
      await visit('/instruments');
      await click(`[data-component="${slug}"] a[data-doc-link]`);
      assert.strictEqual(currentURL(), `/components/${slug}`);
      assert.deepEqual(
        findAll('[data-doc-section]')
          .filter((el) => el.textContent.trim())
          .map((el) => el.getAttribute('data-doc-section')),
        SECTIONS,
      );
      assert.true(findAll('[data-example-preview]').length > 0);
    });
  }

  test('the gallery links the sync model page, where one model drives several instruments', async function (assert) {
    await visit('/instruments');
    await click('a[href="/components/sync-model"]');
    assert.dom('[data-api="scenario"]').exists();
    const shared = '[data-example="sync-model-shared"] [data-example-preview]';
    for (const part of [
      '.eu-sync-phase',
      '.eu-sync-scope',
      '.eu-sync-strips',
      '.eu-sync-ro',
      '.eu-sync-plate',
    ]) {
      assert.dom(`${shared} ${part}`).exists(part);
    }
  });

  for (const [slug, mark] of [
    ['area-chart', '.eu-ac-line'],
    ['bar-chart', '.eu-bc-bar, .eu-bc-step'],
    ['line-chart', '.eu-lc-line'],
  ]) {
    test(`the ${slug} page shows data changing over time`, async function (assert) {
      await visit(`/components/${slug}`);
      const live = `[data-example="${slug}-live"] [data-example-preview]`;
      const drawn = () =>
        findAll(`${live} :is(${mark})`)
          .map((el) => el.getAttribute('d') ?? el.getAttribute('style'))
          .join('|');
      await waitUntil(() => drawn());
      const first = drawn();
      await waitUntil(() => drawn() !== first, { timeout: 4000 });
      assert.notStrictEqual(drawn(), first);
    });
  }

  test('the waveform example shows a readout with its own label, value and unit', async function (assert) {
    await visit('/components/waveform');
    const live = '[data-example="waveform-live"] [data-example-preview]';
    assert.dom(live).includesText('PHASE ERROR');
    assert.dom(live).includesText('deg');
    assert.dom(`${live} canvas`).exists({ count: 1 });
  });

  test('the theme service page is linked from the overview', async function (assert) {
    await visit('/');
    await click('a[href="/components/theme"]');
    assert.dom('[data-api="select"]').includesText('(theme: Theme) => void');
  });

  test('the theme page gives the controller step the service needs', async function (assert) {
    await visit('/components/theme');
    assert
      .dom('[data-doc-section="install"]')
      .includesText("queryParams = ['theme'];")
      .includesText('@tracked theme: string | null = null;');
  });

  test('the checkbox page shows an indeterminate native checkbox', async function (assert) {
    await visit('/components/checkbox');
    const boxes = findAll(
      '[data-example-preview] input[type="checkbox"]',
    ) as HTMLInputElement[];
    const mixed = boxes.filter((box) => box.indeterminate);
    assert.strictEqual(mixed.length, 1);
    assert.dom(mixed[0]).doesNotHaveAttribute('aria-checked');
  });

  test('the four addon pages show the Eva CSS and a working example', async function (assert) {
    const setup = () => find('[data-doc-section="install"]')!.textContent;
    const preview = (selector: string) => `[data-example-preview] ${selector}`;

    await visit('/components/choices');
    assert
      .dom('[data-doc-section="purpose"] a')
      .hasAttribute('href', 'https://github.com/ultish/choices-ember#readme');
    assert.true(
      setup().includes('choices.js/public/assets/styles/choices.css'),
    );
    assert.dom(preview('.choices__inner')).exists();

    await visit('/components/floating-tooltip');
    assert.true(setup().includes('floating-ember/styles/floating.css'));
    await openTooltip(find(preview('[data-example-tooltip]'))!);
    // the tooltip is moved to <body>, outside what waitFor searches
    await waitUntil(() => document.querySelector('[role="tooltip"]'));
    assert
      .dom(document.querySelector('[role="tooltip"]'))
      .hasText('Sync ratio 41.3%');

    await visit('/components/markdown-editor');
    assert.true(setup().includes('milkdown-ember/styles/theme.css'));
    await waitFor(preview('.ProseMirror h2'));
    assert.dom(preview('.ProseMirror h2')).hasText('Sortie order');

    await visit('/components/data-grid');
    assert.true(setup().includes('@import "eva-daisyui";'));
    await waitFor(preview('canvas'));
    assert.dom(preview('canvas')).exists();
  });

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
