import {
  click,
  currentURL,
  fillIn,
  find,
  findAll,
  triggerKeyEvent,
  visit,
  waitFor,
  waitUntil,
} from '@ember/test-helpers';
import { openTooltip } from 'floating-ember/test-support';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';

// the how-to-use part, in order; the live preview is a part of its own
const SECTIONS = [
  'purpose',
  'install',
  'import',
  'usage',
  'api',
  'accessibility',
  'themes',
  'related',
];

const USAGE = '[data-doc-part="usage"]';
// anything a reader could operate or watch, other than copy buttons
const LIVE =
  'input, select, textarea, canvas, video, [role="tab"], [role="slider"], [role="progressbar"], meter, progress, button:not([data-copy]), [data-example-preview]';

const sections = () =>
  findAll(`${USAGE} [data-doc-section]`)
    .filter((el) => el.textContent.trim())
    .map((el) => el.getAttribute('data-doc-section'));

const navLinks = () =>
  findAll('[data-docs-nav] a').map((a) => a.getAttribute('href')!);

const tab = (name: string) =>
  findAll('[data-doc-part="preview"] [role="tab"]').find(
    (el) => el.textContent.trim() === name,
  )!;

const code = () => find('[data-doc-part="preview"] pre code')!.textContent;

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
      assert.deepEqual(sections(), SECTIONS);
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
        assert.dom('[data-doc]').exists(name);
      }
    });
  }

  test('Docs in the main navigation opens a landing page that explains how to pick', async function (assert) {
    await visit('/');
    await click('nav[aria-label="Component groups"] a[href="/components"]');
    assert.strictEqual(currentURL(), '/components');
    assert.dom('[data-docs-landing]').includesText('Component index');
    assert.dom('[data-docs-nav] a[href="/components/button"]').exists();
  });

  test('every page keeps the live preview apart from a how-to-use part of text and code', async function (assert) {
    await visit('/components');
    const hrefs = navLinks();
    assert.true(hrefs.length >= 38, `${hrefs.length} pages listed`);
    for (const href of hrefs) {
      await visit(href);
      assert
        .dom('[data-doc-part="preview"] [data-example-preview]')
        .exists({ count: 1 }, href);
      assert.deepEqual(sections(), SECTIONS, href);
      assert.strictEqual(
        find(USAGE)!.querySelectorAll(LIVE).length,
        0,
        `${href}: nothing live in how to use`,
      );
      assert.deepEqual(
        navLinks(),
        hrefs,
        `${href}: every page is one click away`,
      );
      assert
        .dom('[data-docs-nav] [aria-current="page"]')
        .exists({ count: 1 }, href);
      assert
        .dom('[data-docs-nav] [aria-current="page"]')
        .hasAttribute('href', href);
    }
  });

  test('the sidebar groups pages as the galleries do', async function (assert) {
    await visit('/components');
    const group = (name: string) =>
      findAll(`[data-docs-group="${name}"] a`).map((a) =>
        a.getAttribute('href')!.replace('/components/', ''),
      );
    assert.true(group('Actions').includes('button'));
    assert.true(group('Actions').includes('toggle-group'));
    assert.true(group('Instruments').includes('meter'));
    assert.true(group('Data').includes('data-grid'));
    assert.deepEqual(group('Foundations'), ['post-layer', 'theme']);
  });

  test('the filter narrows the sidebar by name, Enter opens the first match, and both stay put', async function (assert) {
    await visit('/components/button');
    const nav = find('[data-docs-nav]');
    await fillIn('[data-docs-filter]', 'TOG');
    assert.deepEqual(navLinks(), ['/components/toggle-group']);
    await triggerKeyEvent('[data-docs-filter]', 'keydown', 'Enter');
    assert.strictEqual(currentURL(), '/components/toggle-group');
    assert.strictEqual(
      find('[data-docs-nav]'),
      nav,
      'the sidebar is not redrawn',
    );
    assert.dom('[data-docs-filter]').hasValue('TOG');

    await fillIn('[data-docs-filter]', 'zzz');
    assert.deepEqual(navLinks(), []);
    assert.dom('[data-docs-nav]').includesText('No component matches');
    await triggerKeyEvent('[data-docs-filter]', 'keydown', 'Escape');
    assert.dom('[data-docs-filter]').hasValue('');
    assert.true(navLinks().length >= 38);
  });

  test('the picker button opens and closes the component list', async function (assert) {
    await visit('/components/meter');
    assert
      .dom('[data-docs-picker]')
      .hasAttribute('aria-expanded', 'false')
      .includesText('Meter');
    await click('[data-docs-picker]');
    assert.dom('[data-docs-picker]').hasAttribute('aria-expanded', 'true');
    await click('[data-docs-nav] a[href="/components/toast"]');
    assert
      .dom('[data-docs-picker]')
      .hasAttribute('aria-expanded', 'false')
      .includesText('Toast');
  });

  test('one example shows at a time, chosen by pointer or arrow keys', async function (assert) {
    await visit('/components/button');
    assert.dom(tab('Variants')).hasAttribute('aria-selected', 'true');
    assert
      .dom('[data-example="button-variants"] [data-example-preview]')
      .isVisible();
    await click(tab('Disabled and toggle'));
    assert
      .dom(tab('Disabled and toggle'))
      .hasAttribute('aria-selected', 'true');
    assert
      .dom(tab('Variants'))
      .hasAttribute('aria-selected', 'false')
      .hasAttribute('tabindex', '-1');
    assert.dom('[data-example-preview]').exists({ count: 1 });
    assert
      .dom('[data-example="button-states"] [data-example-preview]')
      .isVisible();

    await triggerKeyEvent(tab('Disabled and toggle'), 'keydown', 'ArrowRight');
    assert
      .dom(tab('Variants'))
      .hasAttribute('aria-selected', 'true')
      .isFocused();

    // a different component starts again from its first example and Preview
    await click(tab('Code'));
    await click('[data-docs-nav] a[href="/components/meter"]');
    assert.dom(tab('Preview')).hasAttribute('aria-selected', 'true');
    assert.dom('[data-example-preview] .eu-field-label').exists();
  });

  test('Preview and Code are tabs that swap the running example for its source', async function (assert) {
    await visit('/components/button');
    assert.dom('[data-doc-part="preview"] pre').isNotVisible();
    await triggerKeyEvent(tab('Preview'), 'keydown', 'ArrowRight');
    assert.dom(tab('Code')).hasAttribute('aria-selected', 'true').isFocused();
    assert.dom('[data-doc-part="preview"] pre').isVisible();
    assert.dom('[data-example-preview]').isNotVisible();
    const panel = tab('Code').getAttribute('aria-controls')!;
    assert.dom(`#${panel}`).hasAttribute('role', 'tabpanel').isVisible();
  });

  test('how to use shows the import and the basic usage code', async function (assert) {
    await visit('/components/meter');
    assert
      .dom('[data-doc-section="import"] pre code')
      .hasText("import { EvaMeter } from 'eva-ember';");
    assert.dom('[data-doc-section="usage"] pre code').includesText('<EvaMeter');
    await visit('/components/button');
    assert.dom('[data-doc-section="import"]').includesText('Nothing to import');
  });

  test('on-this-page links go to each section', async function (assert) {
    const before = window.location.hash;
    await visit('/components/meter');
    const links = findAll('nav[aria-label="On this page"] a');
    assert.deepEqual(
      links.map((a) => a.getAttribute('href')),
      SECTIONS.map((id) => `#${id}`),
    );
    await click(links[4]!);
    assert.dom('#api').isFocused();
    assert.strictEqual(window.location.hash, '#api');
    history.replaceState(
      history.state,
      '',
      window.location.pathname + window.location.search + before,
    );
  });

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
      assert.deepEqual(sections(), SECTIONS);
      assert.true(findAll('[data-example-preview]').length > 0);
    });
  }

  test('the sidebar lists the instrument, chart and sync model pages under Instruments', async function (assert) {
    await visit('/components');
    for (const slug of [...INSTRUMENTS, 'sync-model']) {
      assert
        .dom(`[data-docs-group="Instruments"] a[href="/components/${slug}"]`)
        .exists(slug);
    }
  });

  test('the gallery links the sync model page, where one model drives several instruments', async function (assert) {
    await visit('/instruments');
    await click('a[href="/components/sync-model"]');
    assert
      .dom('[data-docs-group="Instruments"] a[aria-current="page"]')
      .exists();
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
      await click(tab('Data changing over time'));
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
      const label = () => /@label="([^"]+)"/.exec(code())![1]!;
      assert.true(code().includes("from 'eva-ember'"), 'is a full module');
      assert.dom('[data-example-preview] .eu-field-label').hasText(label());

      await click(tab('Code'));
      await click('[data-doc-part="preview"] [data-copy]');
      assert.deepEqual(written, [code()]);
      assert
        .dom('[data-doc-part="preview"] [data-copy-status]')
        .hasText('Copied');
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

module('Acceptance | component index and getting started', function (hooks) {
  setupApplicationTest(hooks);

  const results = () =>
    findAll('[data-index] a').map((a) => a.getAttribute('href'));

  test('the index finds a component by any of its names', async function (assert) {
    await visit('/components');
    assert.true(results().length >= 60, `${results().length} listed`);
    for (const [wanted, href] of [
      ['EvaSystemMap', '/components/system-map'],
      ['EvaTopoMap', '/components/topo-map'],
      ['logic flow', '/components/flow'],
      ['eva-post', '/components/post-layer'],
      ['EvaMeter', '/components/meter'],
      ['rangeFill', '/components/slider'],
      ['SystemMapCascade', '/components/system-map'],
      ['EvaCountdownDigits', '/components/countdown'],
    ] as const) {
      await fillIn('[data-index-search]', wanted);
      assert.true(
        results().includes(href),
        `${wanted}: ${results().join(' ')}`,
      );
      assert.true(results().length <= 3, `${wanted} narrows the list`);
    }
    await fillIn('[data-index-search]', 'no such thing');
    assert.deepEqual(results(), []);
  });

  test('Enter in the search opens the first match, and Escape clears it', async function (assert) {
    await visit('/components');
    await fillIn('[data-index-search]', 'EvaTopoMap');
    await triggerKeyEvent('[data-index-search]', 'keydown', 'Escape');
    assert.true(results().length >= 60);
    await fillIn('[data-index-search]', 'EvaTopoMap');
    await triggerKeyEvent('[data-index-search]', 'keydown', 'Enter');
    assert.strictEqual(currentURL(), '/components/topo-map');
  });

  test('getting started is linked from the docs and covers setup', async function (assert) {
    await visit('/components');
    await click('[data-docs-landing] a[href="/components/getting-started"]');
    const text = find('[data-guide]')!.textContent;
    for (const needle of [
      'pnpm add eva-daisyui',
      '@import "eva-daisyui";',
      '@source',
      '@fontsource',
      'data-theme="eva-original"',
      'CDN',
    ]) {
      assert.true(text.includes(needle), needle);
    }
  });

  const entries = () =>
    findAll('nav[aria-label="Documentation"] a').map((a) => [
      a.textContent.trim().replace(/\s+/g, ' '),
      a.getAttribute('aria-current'),
    ]);
  const marked = (current?: string) =>
    ['Index', 'Getting started', 'Eva class names'].map((name) => [
      name,
      name === current ? 'page' : null,
    ]);

  test('the docs section links mark the current page', async function (assert) {
    for (const [url, current] of [
      ['/components', 'Index'],
      ['/components/getting-started', 'Getting started'],
      ['/components/class-names', 'Eva class names'],
      ['/components/button', undefined],
    ] as const) {
      await visit(url);
      assert.deepEqual(entries(), marked(current), url);
    }
  });

  test('following a docs section link moves the mark', async function (assert) {
    await visit('/components/button');
    await click(
      'nav[aria-label="Documentation"] a[href="/components/getting-started"]',
    );
    assert.strictEqual(currentURL(), '/components/getting-started');
    assert.deepEqual(entries(), marked('Getting started'));
  });

  test('the docs landing page calls to Getting started', async function (assert) {
    await visit('/components');
    assert
      .dom('[data-docs-landing] a.btn-primary')
      .hasText('Getting started')
      .hasAttribute('href', '/components/getting-started');
    await click('[data-docs-landing] a.btn[href="/components/class-names"]');
    assert.strictEqual(currentURL(), '/components/class-names');
  });

  test('the Overview page leads into the docs', async function (assert) {
    await visit('/');
    await click('main a.btn-primary[href="/components/getting-started"]');
    assert.strictEqual(currentURL(), '/components/getting-started');
    await visit('/');
    await click('main a.btn[href="/components"]');
    assert.strictEqual(currentURL(), '/components');
  });
});
