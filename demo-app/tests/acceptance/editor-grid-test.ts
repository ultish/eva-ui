import {
  click,
  find,
  findAll,
  triggerEvent,
  visit,
  waitUntil,
} from '@ember/test-helpers';
import { module, test } from 'qunit';
import { setupApplicationTest } from 'demo-app/tests/helpers';

type Rgb = [number, number, number];

// Values from EVA-UI's tokens (vars.css) as the Eva table header and cells show them.
// The Modern and Mono table is a card with a transparent header; `rule` is the line
// under the header, as painted over the header fill.
const EXPECTED: Record<
  string,
  {
    page: Rgb;
    header: Rgb;
    headerText: Rgb;
    rule: Rgb;
    cells: Rgb;
    accent: Rgb;
    ink: Rgb;
    surface: Rgb;
    frame: string;
    tint: RegExp;
    body: RegExp;
    mono: RegExp;
  }
> = {
  'eva-original': {
    page: [6, 4, 5],
    header: [18, 9, 10],
    headerText: [240, 135, 36],
    // --eu-border (50% accent) over the header, not the softer cell line.
    rule: [129, 72, 23],
    cells: [6, 4, 5],
    accent: [240, 135, 36],
    ink: [244, 232, 220],
    surface: [11, 6, 7],
    frame: '2px rgb(240, 135, 36)',
    tint: /^color\(srgb 0\.94\d* 0\.529\d* 0\.141\d* \/ 0\.1\)$/,
    body: /^"?Barlow Condensed/,
    mono: /^"?Share Tech Mono/,
  },
  'eva-modern': {
    page: [9, 9, 11],
    header: [24, 24, 27],
    headerText: [138, 115, 63],
    rule: [47, 47, 50],
    cells: [24, 24, 27],
    accent: [213, 180, 101],
    ink: [250, 250, 250],
    surface: [15, 15, 18],
    frame: '1px rgba(255, 255, 255, 0.1)',
    tint: /^color\(srgb 0\.835\d* 0\.705\d* 0\.396\d* \/ 0\.1\)$/,
    body: /^"?Geist"?,/,
    mono: /^"?Geist Mono/,
  },
  'eva-mono': {
    page: [10, 10, 10],
    header: [23, 23, 23],
    headerText: [138, 138, 138],
    rule: [46, 46, 46],
    cells: [23, 23, 23],
    accent: [233, 233, 233],
    ink: [255, 255, 255],
    surface: [14, 14, 14],
    frame: '1px rgba(255, 255, 255, 0.1)',
    tint: /^color\(srgb 0\.913\d* 0\.913\d* 0\.913\d* \/ 0\.1\)$/,
    body: /^"?Geist"?,/,
    mono: /^"?Geist Mono/,
  },
};

const rgb = ([r, g, b]: Rgb) => `rgb(${r}, ${g}, ${b})`;

const style = (selector: string, pseudo?: string) =>
  getComputedStyle(find(selector)!, pseudo);

/** Every icon under the selector is filled with the theme's ink. */
function assertInkIcons(assert: Assert, selector: string, ink: Rgb) {
  // Paths with no fill are an icon's invisible bounding box.
  const paths = findAll(`${selector} svg path`).filter(
    (path) => getComputedStyle(path).fill !== 'none',
  );
  assert.true(paths.length > 0, `${selector}: has icons`);
  for (const path of paths) {
    assert.strictEqual(
      getComputedStyle(path).fill,
      rgb(ink),
      `${selector}: icon`,
    );
  }
}

/** Opens the link popover the way a user does: caret in the editor, then hover. */
async function hoverLink() {
  const editor = find('[data-milkdown-ember-editor] .ProseMirror')!;
  const link = find('[data-milkdown-ember-editor] .ProseMirror a')!;
  (editor as HTMLElement).focus();
  link.scrollIntoView({ block: 'center' });
  const box = link.getBoundingClientRect();
  await triggerEvent(link, 'mousemove', {
    clientX: box.left + box.width / 2,
    clientY: box.top + box.height / 2,
  });
  await waitUntil(() => find('.milkdown-link-preview[data-show="true"]'), {
    timeout: 4000,
  });
}

const GRID = '[data-component="data-grid"]';

/**
 * Counts canvas pixels of a colour between two heights (CSS px) of the painted
 * grid. The header is the top of the grid, the rows are below it.
 */
function painted(colour: Rgb, top: number, bottom: number) {
  let count = 0;
  for (const canvas of findAll(`${GRID} canvas`) as HTMLCanvasElement[]) {
    const scale = canvas.width / parseFloat(canvas.style.width || '0');
    if (!canvas.width || !Number.isFinite(scale)) continue;
    const height =
      Math.min(canvas.height, Math.ceil(bottom * scale)) - top * scale;
    if (height < 1) continue;
    const { data } = canvas
      .getContext('2d')!
      .getImageData(0, top * scale, canvas.width, height);
    for (let i = 0; i < data.length; i += 4) {
      if (
        data[i + 3] === 255 &&
        colour.every((c, k) => Math.abs(data[i + k]! - c) <= 3)
      )
        count++;
    }
  }
  return count;
}

const header = (colour: Rgb) => painted(colour, 2, 28);
const rows = (colour: Rgb) => painted(colour, 40, 130);

async function assertGridPainted(assert: Assert, name: string) {
  const want = EXPECTED[name]!;
  // Thresholds: a background covers thousands of pixels, text a few dozen.
  const done = () =>
    header(want.header) > 2000 &&
    header(want.headerText) > 10 &&
    rows(want.cells) > 5000 &&
    rows(want.ink) > 10;
  await waitUntil(done, { timeout: 4000 }).catch(() => {});
  assert.true(header(want.header) > 2000, `${name}: header background`);
  assert.true(header(want.headerText) > 10, `${name}: header text`);
  assert.true(rows(want.cells) > 5000, `${name}: cell background`);
  // The header is 38px tall; its rule is the last line of it.
  assert.true(
    painted(want.rule, 35, 40) > 200,
    `${name}: rule under the header`,
  );
  assert.true(rows(want.ink) > 10, `${name}: cell text`);
}

const themeButton = (name: string) =>
  findAll('[aria-label="Theme"] button').find(
    (b) => b.textContent?.trim() === name,
  )!;

module('Acceptance | editor and data grid', function (hooks) {
  setupApplicationTest(hooks);

  hooks.beforeEach(() => localStorage.removeItem('eva-theme'));
  hooks.afterEach(() => localStorage.removeItem('eva-theme'));

  for (const [name, want] of Object.entries(EXPECTED)) {
    test(`milkdown wears ${name}`, async function (assert) {
      await visit(`/forms?theme=${name}`);
      const editor = '[data-milkdown-ember-editor] .ProseMirror';

      assert.dom(`${editor} h1`).hasText('Operation Yashima');
      assert.true(want.body.test(style(`${editor} p`).fontFamily), 'body font');
      assert.strictEqual(style(`${editor} p`).color, rgb(want.ink), 'body ink');
      assert.true(
        want.body.test(style(`${editor} h1`).fontFamily),
        'heading font',
      );
      assert.strictEqual(style(`${editor} h1`).textTransform, 'uppercase');
      assert.true(
        want.mono.test(style(`${editor} p code`).fontFamily),
        'inline code font',
      );
      // CodeMirror mounts when its block scrolls into view.
      find(`${editor} .milkdown-code-block`)!.scrollIntoView();
      await waitUntil(() => find(`${editor} .cm-line span`), { timeout: 8000 });
      assert.true(
        want.mono.test(style(`${editor} .cm-content`).fontFamily),
        'code block font',
      );
      // Code highlighting brings no colour of its own.
      for (const token of findAll(`${editor} .cm-line span`)) {
        assert.strictEqual(getComputedStyle(token).color, rgb(want.ink));
      }
      // The colour the Eva table header has in this theme.
      assert.strictEqual(
        style(`${editor} th p`).color,
        rgb(want.headerText),
        'table header ink',
      );
      assert.strictEqual(
        style(`${editor} p`, '::selection').backgroundColor,
        rgb(want.accent),
        'selection',
      );
      assert.strictEqual(
        style('[data-milkdown-ember-editor]').borderTopLeftRadius,
        '0px',
      );
    });

    test(`the link popover icons are readable in ${name}`, async function (assert) {
      await visit(`/forms?theme=${name}`);
      await waitUntil(() => find('[data-milkdown-ember-editor] a'));
      await hoverLink();
      assertInkIcons(assert, '.milkdown-link-preview .link-preview', want.ink);

      const buttons = findAll('.milkdown-link-preview .button');
      await triggerEvent(buttons[buttons.length - 2]!, 'pointerdown');
      await waitUntil(() => find('.milkdown-link-edit .confirm path'), {
        timeout: 4000,
      });
      assertInkIcons(assert, '.milkdown-link-edit .confirm', want.ink);
    });

    test(`the table menu and cell selection are themed in ${name}`, async function (assert) {
      await visit(`/forms?theme=${name}`);
      const table = '[data-milkdown-ember-editor] .milkdown-table-block';
      await waitUntil(() => find(`${table} .button-group svg`));

      const menu = style(`${table} .button-group`);
      assert.strictEqual(menu.backgroundColor, rgb(want.surface), 'menu fill');
      assert.strictEqual(
        `${menu.borderTopWidth} ${menu.borderTopColor}`,
        want.frame,
        'menu frame',
      );
      assertInkIcons(assert, `${table} .button-group`, want.ink);
      for (const handle of findAll(`${table} .cell-handle`)) {
        assert.strictEqual(
          getComputedStyle(handle).backgroundColor,
          rgb(want.surface),
          'handle fill',
        );
      }
      assertInkIcons(assert, `${table} .cell-handle`, want.ink);

      await click(`${table} [data-role="row-drag-handle"]`);
      await waitUntil(() => find(`${table} .selectedCell`), { timeout: 4000 });
      const tint = style(`${table} .selectedCell`, '::after').backgroundColor;
      assert.true(want.tint.test(tint), `selected cell tint, got ${tint}`);
    });

    test(`the data grid paints in ${name}`, async function (assert) {
      await visit(`/data?theme=${name}`);
      await assertGridPainted(assert, name);
    });
  }

  test('switching theme repaints the data grid without a reload', async function (assert) {
    await visit('/data?theme=eva-original');
    await assertGridPainted(assert, 'eva-original');
    const canvas = find(`${GRID} canvas`);

    for (const name of ['eva-modern', 'eva-mono', 'eva-original']) {
      await click(themeButton(name));
      await assertGridPainted(assert, name);
    }
    assert.strictEqual(find(`${GRID} canvas`), canvas, 'same grid instance');
    assert.strictEqual(header(EXPECTED['eva-mono']!.headerText), 0);
  });

  test('the selected cell is tinted with the accent', async function (assert) {
    await visit('/data?theme=eva-modern');
    await assertGridPainted(assert, 'eva-modern');
    // 10% of the Modern accent #d5b465 over its card colour #18181b.
    const tint: Rgb = [43, 40, 34];
    assert.strictEqual(rows(tint), 0);

    const grid = find(`${GRID} .gdg-root`)!;
    grid.scrollIntoView();
    const box = grid.getBoundingClientRect();
    // The first cell, under the 38px header. The grid takes these as offsets
    // from its on-screen box, ignoring the test container's CSS scale.
    const at = {
      clientX: box.left + 40,
      clientY: box.top + 60,
      button: 0,
      buttons: 1,
    };
    const target = document.elementFromPoint(at.clientX, at.clientY)!;
    await triggerEvent(target, 'mousedown', at);
    await triggerEvent(target, 'mouseup', { ...at, buttons: 0 });
    await waitUntil(() => rows(tint) > 1000, { timeout: 4000 }).catch(() => {});
    assert.true(rows(tint) > 1000);
  });
});
