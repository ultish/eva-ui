import { click, currentURL, findAll, visit } from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';

const NAV = 'nav[aria-label="Component groups"]';

// Every specimen of the gallery: page -> component -> selector -> what it shows.
// Inputs have no text, so they are listed by count.
const PAGES: Record<
  string,
  Record<string, Record<string, string[] | number>>
> = {
  Actions: {
    button: {
      'button.btn': [
        'Primary',
        'Secondary',
        'Nominal',
        'Emergency',
        'Monolith',
        'Ghost',
        'Disabled',
      ],
      'button:disabled': 1,
    },
    join: { '.join button': ['Day', 'Week', 'Month'] },
    badge: {
      '.badge': [
        'Default',
        'Blue',
        'Mint',
        'Emergency',
        'Monolith',
        'Red plate',
      ],
    },
  },
  Forms: {
    input: { 'input.input': 1, 'textarea.textarea': 1 },
    select: { 'select.select option': ['Geofront', 'Tokyo-3'] },
    choices: { '[data-test-choices] .choices': 2 },
    checkbox: {
      'input.checkbox': 2,
      '.eva-row-label': ['LCL Pressurization', 'Umbilical Cable Lock'],
    },
    radio: { 'input.radio': 1 },
    switch: { 'input.toggle': 1 },
    slider: { 'input.range': 1 },
    'markdown-editor': { '.ProseMirror h1': ['Operation Yashima'] },
    'file-input': { 'input.file-input[type="file"]': 1 },
    fieldset: {
      'legend.fieldset-legend': ['Pilot registration'],
      'fieldset.fieldset input': 2,
    },
  },
  Feedback: {
    alert: {
      '.alert': [
        'MAGI consensus pending. Awaiting third vote.',
        'Synchronisation nominal.',
        'A.T. field output unstable.',
        'EMERGENCY: containment breach in sector 7.',
      ],
    },
    progress: { 'progress.progress': 3 },
    tooltip: { '.tooltip[data-tip="Tooltip"] button': ['Hover target'] },
    'floating-tooltip': { button: ['Modifier', 'With arrow'] },
    popover: { button: ['Details'] },
    dialog: {
      'button[data-open]': ['Open dialog'],
      'dialog.modal': 1,
    },
  },
  Data: {
    card: { '.card-title': ['Unit-01'], '.card button': ['Deploy'] },
    table: {
      'tbody td:first-child': ['EVA-00', 'EVA-01', 'EVA-02'],
    },
    'data-grid': {
      // Canvas text is checked in addons-test; here the grid is on the page.
      '.gdg-root': 1,
    },
    stat: {
      '.stat-title': ['Sync ratio', 'Internal battery'],
      '.stat-value': ['41.3%', '04:53'],
    },
    kbd: { 'kbd.kbd': ['Ctrl', 'K'] },
  },
  Navigation: {
    tabs: { '[role="tab"]': ['Status', 'Log', 'Config'] },
    accordion: { '.collapse-title': ['01 Procedures', '02 Safeties'] },
    menu: { '.menu a': ['Dashboard', 'Telemetry', 'Archive'] },
    popover: {
      '.dropdown > [role="button"]': ['Unit options'],
      '.dropdown-content button': ['Recalibrate', 'Eject plug'],
    },
    navbar: { '.navbar a': ['NERV', 'Operations', 'Personnel'] },
    link: { 'a.link': ['Read the protocol'] },
    divider: { '.divider': ['OR', ''] },
  },
};

const theme = () => document.documentElement.dataset['theme'];

const texts = (selector: string) =>
  findAll(selector).map((el) => el.textContent?.trim());

module('Acceptance | gallery', function (hooks) {
  setupApplicationTest(hooks);

  hooks.beforeEach(() => localStorage.removeItem('eva-theme'));
  hooks.afterEach(() => localStorage.removeItem('eva-theme'));

  test('every gallery specimen is on a page reached from the navigation', async function (assert) {
    await visit('/');
    assert.deepEqual(texts(`${NAV} a`), ['Overview', ...Object.keys(PAGES)]);

    for (const [page, components] of Object.entries(PAGES)) {
      const link = findAll(`${NAV} a`).find(
        (a) => a.textContent?.trim() === page,
      );
      await click(link!);
      assert.strictEqual(currentURL(), `/${page.toLowerCase()}`);

      for (const [component, specimens] of Object.entries(components)) {
        for (const [selector, expected] of Object.entries(specimens)) {
          const scoped = `[data-component="${component}"] ${selector}`;
          // Elements with no text are listed by count instead of by label.
          const shown =
            typeof expected === 'number'
              ? findAll(scoped).length
              : texts(scoped);
          assert.deepEqual(shown, expected, scoped);
        }
      }
    }
  });

  for (const name of ['eva-original', 'eva-modern', 'eva-mono']) {
    test(`?theme=${name} selects ${name} over the stored theme`, async function (assert) {
      localStorage.setItem(
        'eva-theme',
        name === 'eva-mono' ? 'eva-modern' : 'eva-mono',
      );
      await visit(`/forms?theme=${name}`);
      assert.strictEqual(theme(), name);
      assert.dom('button[aria-current="true"]').hasText(name);
    });
  }

  test('an unknown ?theme= falls back to the stored theme', async function (assert) {
    localStorage.setItem('eva-theme', 'eva-modern');
    await visit('/?theme=amber');
    assert.strictEqual(theme(), 'eva-modern');
  });

  test('?theme= is followed when the URL changes and is not remembered', async function (assert) {
    localStorage.setItem('eva-theme', 'eva-modern');
    await visit('/?theme=eva-mono');
    assert.strictEqual(theme(), 'eva-mono');
    assert.strictEqual(localStorage.getItem('eva-theme'), 'eva-modern');

    await visit('/?theme=eva-original');
    assert.strictEqual(theme(), 'eva-original');
    assert.strictEqual(localStorage.getItem('eva-theme'), 'eva-modern');
  });

  test('with no ?theme= and nothing stored the theme is eva-original', async function (assert) {
    await visit('/');
    assert.strictEqual(theme(), 'eva-original');
  });

  test('the switcher overrides ?theme=, is remembered and survives navigation', async function (assert) {
    await visit('/actions?theme=eva-modern');
    const mono = findAll('[aria-label="Theme"] button').find(
      (b) => b.textContent?.trim() === 'eva-mono',
    );
    await click(mono!);
    assert.strictEqual(theme(), 'eva-mono');
    assert.strictEqual(currentURL(), '/actions?theme=eva-mono');
    assert.strictEqual(localStorage.getItem('eva-theme'), 'eva-mono');

    await click(`${NAV} a[href^="/data"]`);
    assert.strictEqual(theme(), 'eva-mono');
    assert.strictEqual(currentURL(), '/data?theme=eva-mono');
  });
});
