import { tracked } from '@glimmer/tracking';
import {
  click,
  find,
  findAll,
  render,
  settled,
  triggerEvent,
  waitUntil,
} from '@ember/test-helpers';
import {
  EvaTopoMap,
  type EvaTopoLayer,
  type EvaTopoMarker,
  type EvaTopoZone,
  type TopoSurface,
} from 'eva-ember-topo';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';
import TopoMapDemo from 'demo-app/components/topo-map-demo.gts';

const MARKERS: EvaTopoMarker[] = [
  {
    id: 'a',
    label: 'ALPHA',
    detail: 'first site',
    x: -0.3,
    z: 0.2,
    tone: 'red',
    altitude: 100,
  },
  { id: 'b', label: 'BRAVO', x: 0.4, z: -0.2, tone: 'mint' },
];
const hdr = { title: 'TOPOLOGY', subtitle: 'SECTOR 07' };
const SURFACE = {
  type: 'custom' as const,
  seed: 3,
  range: [0, 2000] as [number, number],
};

const nativeRaf = window.requestAnimationFrame.bind(window);
const frame = () => new Promise((r) => nativeRaf(() => r(null)));
const canvasOf = () => find('.eu-tm-canvas') as HTMLCanvasElement;

class State {
  @tracked markers: EvaTopoMarker[] = MARKERS;
  @tracked yaw = 22;
  @tracked width = 'width: 700px';
  @tracked show = true;
  @tracked zones: EvaTopoZone[] = [];
  @tracked showZones = true;
  @tracked showLabels = true;
  @tracked layers: EvaTopoLayer[] = [];
  @tracked surface: TopoSurface = 'flat';
}

const telemetry = () => find('.eu-tm-telemetry span')!.textContent.trim();
/** Frames until the easing camera stops moving. */
async function settledCamera() {
  let last = '';
  let same = 0;
  while (same < 15) {
    await frame();
    same = telemetry() === last ? same + 1 : 0;
    last = telemetry();
  }
  return last;
}
/** Orbit with a real pointer gesture; synthetic pointers cannot be captured. */
async function orbit(dx: number, dy: number) {
  const stage = find('.eu-tm-stage') as HTMLElement;
  stage.setPointerCapture = () => {};
  stage.hasPointerCapture = () => false;
  await triggerEvent(stage, 'pointerdown', {
    button: 0,
    pointerId: 1,
    clientX: 200,
    clientY: 100,
  });
  await triggerEvent(stage, 'pointermove', {
    pointerId: 1,
    clientX: 200 + dx,
    clientY: 100 + dy,
  });
  await triggerEvent(stage, 'pointerup', { button: 0, pointerId: 1 });
}
const viewButton = (name: string) =>
  findAll('.eu-tm-view-btn').find((b) => b.textContent.trim() === name)!;
const ticks = () =>
  findAll('.eu-tm-ruler-val').map((t) => t.textContent.trim());

const zoneLabels = () => findAll('.eu-tm-route-tag') as HTMLElement[];
/** Whether a reader can see the label: painted, and over its stage. */
function shown(label: HTMLElement) {
  if (
    !label.checkVisibility({ opacityProperty: true, visibilityProperty: true })
  )
    return false;
  const stage = label.closest('.eu-tm-stage')!.getBoundingClientRect();
  const own = label.getBoundingClientRect();
  return (
    own.right > stage.left &&
    own.left < stage.right &&
    own.bottom > stage.top &&
    own.top < stage.bottom
  );
}
/** Waits out the label's fade, then asserts it can be seen, or cannot. */
async function assertShown(
  assert: Assert,
  label: HTMLElement,
  expected: boolean,
  message: string,
) {
  await waitUntil(() => shown(label) === expected).catch(() => {});
  assert.strictEqual(shown(label), expected, message);
}
/** Offset of a label's centre from its stage's centre, in stage pixels. */
function labelOffset(label: HTMLElement) {
  const stage = label.closest('.eu-tm-stage') as HTMLElement;
  const box = stage.getBoundingClientRect();
  const own = label.getBoundingClientRect();
  const scale = box.width / stage.offsetWidth;
  return {
    x: (own.x + own.width / 2 - box.x - box.width / 2) / scale,
    y: (own.y + own.height / 2 - box.y - box.height / 2) / scale,
  };
}
/** Mean colour of the map in a square around a point given from the stage's centre. */
function mapColour(x: number, y: number, size = 16) {
  const canvas = canvasOf();
  const copy = document.createElement('canvas');
  copy.width = canvas.clientWidth;
  copy.height = canvas.clientHeight;
  const ctx = copy.getContext('2d')!;
  ctx.drawImage(canvas, 0, 0, copy.width, copy.height);
  const { data } = ctx.getImageData(
    copy.width / 2 + x - size / 2,
    copy.height / 2 + y - size / 2,
    size,
    size,
  );
  const sum = [0, 0, 0];
  for (let i = 0; i < data.length; i++) if (i % 4 < 3) sum[i % 4]! += data[i]!;
  const [r, g, b] = sum.map((n) => n / (data.length / 4)) as [
    number,
    number,
    number,
  ];
  return { r, g, b };
}
const redness = ({ r, g }: { r: number; g: number }) => r - g;
/** Until the map has drawn its current zones and labels at rest. */
async function drawn() {
  await settled();
  await waitUntil(() => canvasOf().dataset['painted'] !== undefined, {
    timeout: 4000,
  });
  for (let i = 0; i < 4; i++) await frame();
}

/** Follows the GL resources made and deleted from now on; `restore` undoes the patching. */
function trackGL() {
  type GL = WebGL2RenderingContext;
  const proto = WebGL2RenderingContext.prototype as unknown as Record<
    string,
    (this: GL, ...args: unknown[]) => unknown
  >;
  const native = new Map<string, (typeof proto)[string]>();
  /** Report each call of a GL method, with its arguments and result. */
  const watch = (
    name: string,
    seen: (ctx: GL, args: unknown[], result: unknown) => void,
  ) => {
    const call = proto[name]!;
    native.set(name, call);
    proto[name] = function (...args) {
      const result = call.apply(this, args);
      seen(this, args, result);
      return result;
    };
  };
  const contexts = new Set<GL>();
  const buffers = new Set<unknown>();
  const programs = new Set<unknown>();
  const textures = new Set<unknown>();
  const uploaders = new Set<GL>();
  watch('createBuffer', (ctx, _, buffer) => {
    contexts.add(ctx);
    buffers.add(buffer);
  });
  watch('deleteBuffer', (_, [buffer]) => buffers.delete(buffer));
  watch('createProgram', (_, __, program) => programs.add(program));
  watch('deleteProgram', (_, [program]) => programs.delete(program));
  // Zone data is a texture of many texels. One-texel textures are Three's own placeholders.
  for (const upload of [
    'texStorage2D',
    'texStorage3D',
    'texImage2D',
    'texImage3D',
  ]) {
    watch(upload, (ctx, args) => {
      const [target, , , width] = args as number[];
      const sized = upload.startsWith('texStorage') || args.length > 6;
      const binding =
        target === ctx.TEXTURE_2D
          ? ctx.TEXTURE_BINDING_2D
          : target === ctx.TEXTURE_2D_ARRAY
            ? ctx.TEXTURE_BINDING_2D_ARRAY
            : target === ctx.TEXTURE_3D
              ? ctx.TEXTURE_BINDING_3D
              : undefined;
      if (binding === undefined || (sized && width === 1)) return;
      textures.add(ctx.getParameter(binding));
      uploaders.add(ctx);
    });
  }
  watch('deleteTexture', (_, [texture]) => textures.delete(texture));
  const restore = () => {
    for (const [name, call] of native) proto[name] = call;
  };
  return { contexts, buffers, programs, textures, uploaders, restore };
}

/** Where each pure hue shows on the map: pixel count and topmost and bottom rows. */
function hues() {
  const canvas = canvasOf();
  const copy = document.createElement('canvas');
  copy.width = canvas.clientWidth;
  copy.height = canvas.clientHeight;
  const ctx = copy.getContext('2d')!;
  ctx.drawImage(canvas, 0, 0, copy.width, copy.height);
  const { data } = ctx.getImageData(0, 0, copy.width, copy.height);
  const seen = () => ({ count: 0, top: Infinity, bottom: -1 });
  const out = { red: seen(), green: seen(), blue: seen(), height: copy.height };
  for (let i = 0; i < data.length; i += 4) {
    const rgb = [data[i]!, data[i + 1]!, data[i + 2]!];
    (['red', 'green', 'blue'] as const).forEach((name, c) => {
      if (rgb[c]! < 70 || rgb.some((v, k) => k !== c && v * 1.8 > rgb[c]!))
        return;
      const row = Math.floor(i / 4 / copy.width);
      out[name].count++;
      out[name].top = Math.min(out[name].top, row);
      out[name].bottom = Math.max(out[name].bottom, row);
    });
  }
  return out;
}

const RAMP = Array.from({ length: 9 }, (_, r) =>
  Array.from({ length: 9 }, (_, c) => r + c),
);
/** One layer of each kind, bottom to top, in hues the Mono terrain never draws. */
const LAYERS: EvaTopoLayer[] = [
  {
    id: 'heat',
    kind: 'heatmap',
    label: 'HEAT',
    color: '#ff0000',
    surface: RAMP,
    opacity: 1,
  },
  {
    id: 'iso',
    kind: 'contours',
    label: 'ISO',
    color: '#00ff00',
    surface: RAMP,
    opacity: 1,
  },
  {
    id: 'mesh',
    kind: 'grid',
    label: 'MESH',
    color: '#0000ff',
    tone: 'blue',
    opacity: 1,
  },
];
const legend = () =>
  findAll('.eu-tm-layer-item').map((el) => el.textContent.trim());

type RGB = [number, number, number];
/** A PNG data URL with exactly these pixels, row by row. */
function png(rows: RGB[][]) {
  const canvas = document.createElement('canvas');
  canvas.width = rows[0]!.length;
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d')!;
  rows.forEach((row, y) =>
    row.forEach((rgb, x) => {
      ctx.fillStyle = `rgb(${rgb.join(',')})`;
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  return canvas.toDataURL('image/png');
}
const gray = (v: number): RGB => [v, v, v];
/** Terrarium: metres = R * 256 + G + B / 256 - 32768. */
const terrarium = (m: number): RGB => [
  Math.floor((m + 32768) / 256),
  (m + 32768) % 256,
  0,
];
/** Mapbox: metres = -10000 + (R * 65536 + G * 256 + B) * 0.1. */
const mapbox = (m: number): RGB => {
  const v = (m + 10000) * 10;
  return [Math.floor(v / 65536), Math.floor(v / 256) % 256, v % 256];
};
const solid = (rgb: RGB) =>
  png([
    [rgb, rgb],
    [rgb, rgb],
  ]);

/** Holds back every image whose URL is in `urls` until `release(url)`, and records each URL asked for. */
function holdImages(...urls: string[]) {
  const native = Object.getOwnPropertyDescriptor(
    HTMLImageElement.prototype,
    'src',
  )!;
  const held = new Map<string, HTMLImageElement>();
  const asked: string[] = [];
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    ...native,
    set(this: HTMLImageElement, url: string) {
      asked.push(url);
      if (urls.includes(url)) held.set(url, this);
      else native.set!.call(this, url);
    },
  });
  return {
    asked,
    has: (url: string) => held.has(url),
    /** Delivers the image, and resolves once its load or error has been handled. */
    async release(url: string) {
      const img = held.get(url)!;
      const done = new Promise((r) => {
        img.addEventListener('load', r);
        img.addEventListener('error', r);
      });
      native.set!.call(img, url);
      await done;
      for (let i = 0; i < 3; i++) await frame();
    },
    restore: () =>
      Object.defineProperty(HTMLImageElement.prototype, 'src', native),
  };
}

/** Records the surface callbacks. */
function surfaceLog() {
  const loads: unknown[] = [];
  const errors: string[] = [];
  return {
    loads,
    errors,
    onLoad: (meta: unknown) => loads.push(meta),
    onError: (error: Error) => errors.push(error.message),
    settled: (n = 1) =>
      waitUntil(() => loads.length + errors.length >= n, { timeout: 4000 }),
  };
}

/** Markers toward the four corners of the map, north-west first, row by row. */
const corners = (at: number): EvaTopoMarker[] =>
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].map(([x, z], i) => ({
    id: `p${i}`,
    label: `P${i}`,
    x: x! * at,
    z: z! * at,
  }));
/** The elevation each marker's callout reads. */
async function elevations() {
  const out: string[] = [];
  for (const button of findAll('.eu-tm-hotspot')) {
    await triggerEvent(button, 'focus');
    out.push(find('.eu-tm-callout-meta')!.textContent.split('VAL ')[1]!.trim());
  }
  return out;
}

module('Integration | Component | topo map', function (hooks) {
  setupRenderingTest(hooks);
  hooks.afterEach(() => {
    document.documentElement.dataset.theme = 'eva-original';
  });

  test('view buttons are a pressed-state group and report the choice', async function (assert) {
    const picked: string[] = [];
    const onViewChange = (v: string) => picked.push(v);
    await render(
      <template>
        <EvaTopoMap
          @surface={{SURFACE}}
          @markers={{MARKERS}}
          @onViewChange={{onViewChange}}
        />
      </template>,
    );
    const pressed = () =>
      findAll('.eu-tm-view-btn[aria-pressed="true"]').map((b) =>
        b.textContent.trim(),
      );
    assert.deepEqual(pressed(), ['3D']);
    const top = findAll('.eu-tm-view-btn').find(
      (b) => b.textContent.trim() === 'TOP',
    )!;
    await click(top);
    assert.deepEqual(picked, ['top']);
    assert.deepEqual(pressed(), ['TOP'], 'uncontrolled view follows the click');
    assert.dom('.eu-tm').hasAttribute('role', 'region');
  });

  test('a marker opens its callout on hover and pins on click', async function (assert) {
    await render(
      <template>
        <EvaTopoMap @surface={{SURFACE}} @markers={{MARKERS}} @height={{360}} />
      </template>,
    );
    assert.dom('.eu-tm-hotspot').exists({ count: 2 });
    assert
      .dom('.eu-tm-callout-name')
      .doesNotExist('nothing is displayed before a hover');
    const alpha = find('.eu-tm-hotspot')!;
    assert.true(
      alpha
        .getAttribute('aria-label')!
        .startsWith('ALPHA, coordinates -0.30, 0.20'),
    );
    await triggerEvent(alpha, 'pointerenter');
    assert.dom('.eu-tm-callout-name').hasText('ALPHA');
    assert.dom('.eu-tm-callout-detail').hasText('first site');
    assert.dom('.eu-tm-callout-meta').includesText('GRID -0.30, +0.20 · VAL');
    assert.dom('.eu-tm-callout-tag').doesNotExist();
    await click(alpha);
    assert.dom(alpha).hasAttribute('aria-pressed', 'true');
    assert.dom('.eu-tm-callout-tag').hasText('PINNED');
    await triggerEvent(alpha, 'pointerleave');
    assert
      .dom('.eu-tm-callout-name')
      .hasText('ALPHA', 'the pin keeps the callout');
    await click(alpha);
    assert.dom(alpha).hasAttribute('aria-pressed', 'false');
    assert.dom('.eu-tm-callout-name').doesNotExist();
  });

  test('the canvas skin comes from the theme tokens and follows a theme change', async function (assert) {
    document.documentElement.dataset.theme = 'eva-original';
    await render(
      <template><EvaTopoMap @surface={{SURFACE}} @height={{240}} /></template>,
    );
    await waitUntil(() => canvasOf().dataset['skin'], { timeout: 4000 });
    assert.strictEqual(canvasOf().dataset['skin'], '#020503', 'Original bed');
    document.documentElement.dataset.theme = 'eva-modern';
    await waitUntil(() => canvasOf().dataset['skin'] === '#121215', {
      timeout: 4000,
    });
    assert.strictEqual(canvasOf().dataset['skin'], '#121215', 'Modern bed');
    document.documentElement.dataset.theme = 'eva-mono';
    await waitUntil(() => canvasOf().dataset['skin'] === '#121212', {
      timeout: 4000,
    });
    assert.strictEqual(canvasOf().dataset['skin'], '#121212', 'Mono bed');
  });

  test('leaving the page stops the animation loop and loses the WebGL context', async function (assert) {
    const raf = window.requestAnimationFrame.bind(window);
    let scheduled = 0;
    let counting = false;
    window.requestAnimationFrame = (cb) => {
      if (counting) scheduled++;
      return raf(cb);
    };
    try {
      await render(
        <template>
          <EvaTopoMap
            @surface={{SURFACE}}
            @autoRotate={{true}}
            @height={{240}}
          />
        </template>,
      );
      const canvas = canvasOf();
      await waitUntil(() => canvas.dataset['skin'], { timeout: 4000 });
      const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
      assert.ok(gl, 'the map drew with WebGL');
      assert.false(gl!.isContextLost(), 'context is live while mounted');
      await render(
        <template>
          {{! left the page }}
        </template>,
      );

      await frame();
      counting = true;
      await frame();
      await frame();
      await frame();
      counting = false;
      assert.strictEqual(
        scheduled,
        0,
        'no frame is requested after the map is gone',
      );
      assert.true(gl!.isContextLost(), 'the WebGL context was released');
    } finally {
      window.requestAnimationFrame = raf;
    }
  });

  const openButton = () =>
    find('[aria-label="Open fullscreen"]') as HTMLButtonElement;
  const dialog = () => find('.eu-tm-fs-dialog') as HTMLDialogElement | null;
  const painted = () =>
    waitUntil(() => canvasOf()?.dataset['painted'] !== undefined, {
      timeout: 4000,
    });

  test('the fullscreen button moves the map into a modal dialog and back', async function (assert) {
    await render(
      <template>
        <EvaTopoMap
          @surface={{SURFACE}}
          @header={{hdr}}
          @height={{240}}
          @ariaLabel="Sector"
        >
          <:fullscreenFooter><span class="hint">ESC TO CLOSE</span></:fullscreenFooter>
        </EvaTopoMap>
      </template>,
    );
    assert.dom('.hint').doesNotExist('no footer inline');
    await click(openButton());
    assert.true(dialog()!.matches(':modal'), 'a modal dialog is open');
    assert.dom(dialog()).hasAttribute('aria-label', 'TOPOLOGY');
    assert.dom('.eu-tm').exists({ count: 1 });
    assert.dom('.eu-tm-fs-dialog > .eu-tm.eu-tm--fs').exists();
    assert.dom('.eu-tm-fs-dialog .hint').hasText('ESC TO CLOSE');
    assert.dom('.eu-tm-placeholder').hasStyle({ height: '296px' });
    assert.true(
      dialog()!.contains(document.activeElement),
      'focus moved into the dialog',
    );
    await painted();
    const stage = find('.eu-tm-stage') as HTMLElement;
    assert.strictEqual(
      canvasOf().clientHeight,
      stage.clientHeight,
      'the canvas fills the stage',
    );
    assert.true(
      stage.clientHeight > 240,
      'the stage grew past its inline height',
    );

    await click('[aria-label="Exit fullscreen"]');
    await waitUntil(() => !dialog());
    await settled();
    assert.dom('.eu-tm-placeholder').doesNotExist();
    assert.dom('.hint').doesNotExist();
    assert.strictEqual(
      document.activeElement,
      openButton(),
      'focus returned to the open button',
    );
  });

  test('leaving fullscreen disposes its loop, renderer, geometry, materials and textures', async function (assert) {
    const { contexts, buffers, programs, textures, restore } = trackGL();
    const raf = window.requestAnimationFrame.bind(window);
    const zones: EvaTopoZone[] = [
      { id: 'z', label: 'Z', x: 0, z: 0, radius: 0.3 },
    ];
    /** Frames requested over ten frames: one spinning map asks for one each. */
    const rate = async () => {
      let scheduled = 0;
      window.requestAnimationFrame = (cb) => {
        scheduled++;
        return raf(cb);
      };
      for (let i = 0; i < 10; i++) await frame();
      window.requestAnimationFrame = raf;
      return scheduled;
    };
    try {
      await render(
        <template>
          <EvaTopoMap
            @surface={{SURFACE}}
            @markers={{MARKERS}}
            @zones={{zones}}
            @autoRotate={{true}}
            @height={{240}}
          />
        </template>,
      );
      await painted();
      const held = () => [buffers.size, programs.size, textures.size];
      const inline = held();
      const looping = await rate();
      for (const round of [1, 2]) {
        await click(openButton());
        await painted();
        assert.deepEqual(
          held(),
          inline,
          `round ${round}: fullscreen holds one map's resources`,
        );
        const fullscreen = [...contexts].at(-1)!;
        assert.false(fullscreen.isContextLost());
        await click('[aria-label="Exit fullscreen"]');
        await waitUntil(() => !dialog());
        await painted();
        assert.true(
          fullscreen.isContextLost(),
          `round ${round}: the fullscreen renderer is gone`,
        );
        assert.deepEqual(
          held(),
          inline,
          `round ${round}: and so are its buffers, programs and textures`,
        );
        assert.strictEqual(
          [...contexts].filter((c) => !c.isContextLost()).length,
          1,
          'one live context',
        );
        assert.true(
          Math.abs((await rate()) - looping) <= 1,
          `round ${round}: one animation loop`,
        );
      }
      await render(
        <template>
          {{! left }}
        </template>,
      );
      assert.deepEqual(held(), [0, 0, 0]);
    } finally {
      window.requestAnimationFrame = raf;
      restore();
    }
  });

  for (const [theme, title] of [
    ['eva-original', { size: '15px', line: '16.5px' }],
    ['eva-modern', { size: '14px', line: '20px' }],
    ['eva-mono', { size: '14px', line: '20px' }],
  ] as const) {
    test(`${theme}: header type matches the live page`, async function (assert) {
      document.documentElement.dataset.theme = theme;
      await render(
        <template>
          <EvaTopoMap @surface={{SURFACE}} @header={{hdr}} @height={{200}} />
        </template>,
      );
      const root = getComputedStyle(find('.eu-tm')!);
      assert.strictEqual(root.fontSize, '14px');
      assert.strictEqual(root.lineHeight, '20px');
      const t = getComputedStyle(find('.eu-tm-title')!);
      assert.strictEqual(t.fontSize, title.size);
      assert.strictEqual(t.lineHeight, title.line);
      const family = (el: Element) => getComputedStyle(el).fontFamily;
      // Original sets its own families on these two
      for (const [selector, message] of theme === 'eva-original'
        ? []
        : [
            ['.eu-tm-sub', 'sub inherits the sans family'],
            ['.eu-tm-view-btn', 'buttons inherit the sans family'],
          ]) {
        assert.strictEqual(
          family(find(selector!)!),
          family(find('.eu-tm')!),
          message,
        );
      }
    });
  }

  test('only a headerless map with controls keeps the ruler clear of the top-right buttons', async function (assert) {
    await render(
      <template>
        <EvaTopoMap
          @surface={{SURFACE}}
          @header={{hdr}}
          @elevationRuler={{true}}
          @height={{460}}
        />
      </template>,
    );
    assert.dom('.eu-tm-hud').doesNotHaveAttribute('data-has-top-right');
    assert.notStrictEqual(getComputedStyle(find('.eu-tm-ruler')!).top, '56px');
    await render(
      <template>
        <EvaTopoMap
          @surface={{SURFACE}}
          @elevationRuler={{true}}
          @height={{460}}
        />
      </template>,
    );
    assert.dom('.eu-tm-hud').hasAttribute('data-has-top-right');
    assert.strictEqual(getComputedStyle(find('.eu-tm-ruler')!).top, '56px');
    await render(
      <template>
        <EvaTopoMap @surface={{SURFACE}} @controls={{false}} />
      </template>,
    );
    assert
      .dom('.eu-tm-hud')
      .hasAttribute(
        'data-has-top-right',
        '',
        'the fullscreen button sits there',
      );
    assert.dom('.eu-tm-floating-views [aria-label="Open fullscreen"]').exists();
    await render(
      <template>
        <EvaTopoMap
          @surface={{SURFACE}}
          @controls={{false}}
          @fullscreen={{false}}
        />
      </template>,
    );
    assert.dom('.eu-tm-hud').doesNotHaveAttribute('data-has-top-right');
    assert.dom('.eu-tm-floating-views').doesNotExist();
  });

  test('the orbited camera survives a resize and new data, and follows view and yaw', async function (assert) {
    const state = new State();
    await render(
      <template>
        <div style={{state.width}}>
          <EvaTopoMap
            @surface={{SURFACE}}
            @markers={{state.markers}}
            @yaw={{state.yaw}}
            @telemetry={{true}}
            @height={{300}}
          />
        </div>
      </template>,
    );
    assert.strictEqual(await settledCamera(), 'AZM 022° · ELV 38°');
    await orbit(-100, 100);
    const moved = await settledCamera();
    assert.notStrictEqual(moved, 'AZM 022° · ELV 38°', 'the drag orbited');

    state.width = 'width: 360px';
    await settled();
    assert.strictEqual(await settledCamera(), moved, 'resize keeps the orbit');

    state.markers = [...MARKERS];
    await settled();
    assert.strictEqual(
      await settledCamera(),
      moved,
      'new markers keep the orbit',
    );

    state.yaw = 90;
    await settled();
    assert.strictEqual(
      await settledCamera(),
      'AZM 090° · ELV 38°',
      'a new yaw re-frames',
    );

    await click(viewButton('TOP'));
    assert.true(
      (await settledCamera()).startsWith('AZM 000°'),
      'a view change re-frames',
    );
  });

  test('ctrl+scroll is taken only by an interactive map', async function (assert) {
    const taken = () => {
      const e = new WheelEvent('wheel', {
        ctrlKey: true,
        deltaY: 100,
        bubbles: true,
        cancelable: true,
      });
      find('.eu-tm-stage')!.dispatchEvent(e);
      return e.defaultPrevented;
    };
    await render(
      <template><EvaTopoMap @surface={{SURFACE}} @height={{240}} /></template>,
    );
    assert.true(taken(), 'interactive: zooms instead of the page');
    await render(
      <template>
        <EvaTopoMap
          @surface={{SURFACE}}
          @interactive={{false}}
          @height={{240}}
        />
      </template>,
    );
    assert.false(taken(), 'not interactive: the page keeps the scroll');
  });

  test('a readout at zero progress keeps its bar', async function (assert) {
    const readouts = [
      { label: 'ALT', value: '0M', progress: 0 },
      { label: 'ID', value: 'X' },
    ];
    await render(
      <template>
        <EvaTopoMap
          @surface={{SURFACE}}
          @readouts={{readouts}}
          @height={{240}}
        />
      </template>,
    );
    const rows = findAll('.eu-tm-readout-row');
    assert.dom('.eu-tm-readout-bar', rows[0]).exists();
    assert.dom('.eu-tm-readout-bar', rows[1]).doesNotExist();
  });

  test('the local matrix shows its high northeast and low southwest elevations', async function (assert) {
    await render(
      <template>
        <div style="width: 342px"><TopoMapDemo /></div>
      </template>,
    );
    const matrix = find('[aria-label="Local elevation matrix"]')!;
    assert.ok(matrix, 'the gallery offers a local matrix');

    assert.deepEqual(
      Array.from(matrix.querySelectorAll('.eu-tm-ruler-val'), (tick) =>
        tick.textContent.trim(),
      ),
      ['+1,400M', '+1,000M', '+600M', '+200M', '-200M'],
    );
    await waitUntil(() => matrix.querySelector('canvas[data-painted]'));
    for (const [label, sample, direction] of [
      ['NORTHEAST HIGH', 'GRID +0.25, -0.25 · VAL 1,400M', 1],
      ['SOUTHWEST LOW', 'GRID -0.25, +0.25 · VAL -200M', -1],
    ] as const) {
      const marker = Array.from(matrix.querySelectorAll('.eu-tm-hotspot')).find(
        (button) => button.getAttribute('aria-label')?.startsWith(label),
      )!;
      const box = marker.getBoundingClientRect();
      const stage = matrix
        .querySelector('.eu-tm-stage')!
        .getBoundingClientRect();
      const dx = box.x + box.width / 2 - (stage.x + stage.width / 2);
      const dy = box.y + box.height / 2 - (stage.y + stage.height / 2);
      assert.true(direction * dx > 0, `${label} is in the correct column`);
      assert.true(
        Math.abs(dx) < stage.width / 2,
        `${label} is in the correct column`,
      );
      assert.true(direction * dy < 0, `${label} is in the correct row`);
      assert.true(
        Math.abs(dy) < stage.height / 2,
        `${label} is in the correct row`,
      );
      await click(marker);
      assert.dom('.eu-tm-callout-meta', matrix).hasText(sample);
    }
  });

  test('a flat map scales its ruler to the marker altitudes', async function (assert) {
    const high = [{ id: 'h', label: 'HIGH', altitude: 1000 }];
    const range: [number, number] = [0, 200];
    await render(
      <template>
        <EvaTopoMap
          @surface="flat"
          @markers={{high}}
          @elevationRuler={{true}}
        />
      </template>,
    );
    assert.strictEqual(ticks()[0], '+1,400M');
    await render(
      <template>
        <EvaTopoMap @surface="flat" @elevationRuler={{true}} />
      </template>,
    );
    assert.strictEqual(ticks()[0], '+500M');
    await render(
      <template>
        <EvaTopoMap
          @surface="flat"
          @markers={{high}}
          @elevationRange={{range}}
          @elevationRuler={{true}}
        />
      </template>,
    );
    assert.strictEqual(ticks()[0], '+200M');
  });

  const TONES = ['amber', 'red', 'blue', 'yellow', 'mint'] as const;
  const toneReadouts = TONES.map((tone) => ({
    label: tone,
    value: '1',
    progress: 0.5,
    tone,
  }));
  const toneMarkers: EvaTopoMarker[] = TONES.map((tone) => ({
    id: tone,
    label: tone,
    tone,
  }));
  // eva-original: amber and blue are Eva's accent and blue, mint its mint, red its alert.
  const ORIGINAL = {
    amber: 'rgb(240, 135, 36)',
    red: 'rgb(227, 28, 24)',
    blue: 'rgb(76, 150, 255)',
    yellow: 'rgb(245, 200, 46)',
    mint: 'rgb(94, 227, 155)',
  };
  const MODERN = {
    amber: 'rgb(213, 180, 101)',
    red: 'rgb(232, 65, 37)',
    blue: 'rgb(110, 126, 224)',
    yellow: 'rgb(232, 196, 74)',
    mint: 'rgb(152, 166, 240)',
  };
  const all = (colour: string) =>
    Object.fromEntries(TONES.map((t) => [t, colour])) as typeof ORIGINAL;

  for (const { theme, value, bar, tag, ink } of [
    {
      theme: 'eva-original',
      value: ORIGINAL,
      bar: ORIGINAL,
      tag: ORIGINAL,
      ink: 'rgb(6, 4, 5)',
    },
    // Modern and Mono override every tone, as the live page does.
    {
      theme: 'eva-modern',
      value: all('rgb(213, 180, 101)'),
      bar: all('rgb(213, 180, 101)'),
      tag: MODERN,
      ink: 'rgb(18, 18, 21)',
    },
    {
      theme: 'eva-mono',
      value: all('rgb(244, 244, 245)'),
      bar: all('rgb(229, 229, 229)'),
      tag: all('rgb(255, 255, 255)'),
      ink: 'rgb(18, 18, 18)',
    },
  ]) {
    test(`${theme}: toned readouts and PINNED tags have the live page's colours`, async function (assert) {
      document.documentElement.dataset.theme = theme;
      await render(
        <template>
          <EvaTopoMap
            @surface={{SURFACE}}
            @markers={{toneMarkers}}
            @readouts={{toneReadouts}}
            @height={{300}}
          />
        </template>,
      );
      for (const [i, tone] of TONES.entries()) {
        const row = findAll('.eu-tm-readout-row')[i]!;
        assert.strictEqual(
          getComputedStyle(row.querySelector('.eu-tm-readout-v')!).color,
          value[tone],
          `${tone} value`,
        );
        assert.strictEqual(
          getComputedStyle(row.querySelector('.eu-tm-readout-bar > i')!)
            .backgroundColor,
          bar[tone],
          `${tone} bar`,
        );
        await click(findAll('.eu-tm-hotspot')[i]!);
        const pinned = getComputedStyle(find('.eu-tm-callout-tag')!);
        assert.strictEqual(pinned.backgroundColor, tag[tone], `${tone} tag`);
        assert.strictEqual(pinned.color, ink, `${tone} tag ink`);
      }
    });
  }

  test('new marker data keeps the focused hotspot and its focus', async function (assert) {
    const state = new State();
    await render(
      <template>
        <EvaTopoMap
          @surface={{SURFACE}}
          @markers={{state.markers}}
          @height={{300}}
        />
      </template>,
    );
    const button = find('.eu-tm-hotspot') as HTMLButtonElement;
    button.focus();
    await settled();
    state.markers = MARKERS.map((m) => ({ ...m, detail: 'updated' }));
    await settled();
    assert.strictEqual(find('.eu-tm-hotspot'), button, 'same button');
    assert.strictEqual(document.activeElement, button, 'still focused');
    assert.dom('.eu-tm-callout-detail').hasText('updated');
  });

  for (const [how, change] of [
    ['filtered out', (s: State) => (s.markers = MARKERS.slice(1))],
    ['hidden by @showMarkers', (s: State) => (s.show = false)],
  ] as const) {
    test(`a focused hotspot can be ${how}`, async function (assert) {
      const state = new State();
      await render(
        <template>
          <EvaTopoMap
            @surface={{SURFACE}}
            @markers={{state.markers}}
            @showMarkers={{state.show}}
            @height={{300}}
          />
        </template>,
      );
      (find('.eu-tm-hotspot') as HTMLButtonElement).focus();
      await settled();
      assert.dom('.eu-tm-callout-name').hasText('ALPHA');
      change(state);
      await settled();
      assert
        .dom('.eu-tm-callout-name')
        .doesNotExist('nothing is left displayed');
      state.markers = [...MARKERS];
      state.show = true;
      await settled();
      assert
        .dom('.eu-tm-callout-name')
        .doesNotExist('the returning marker is not still hovered');
    });
  }

  test('its buttons take a tap without double-tap zoom or a tap flash', async function (assert) {
    const check = (selector: string) => {
      const found = findAll(selector);
      assert.ok(found.length, `${selector} is on the page`);
      for (const el of found) {
        const style = getComputedStyle(el);
        assert.strictEqual(
          style.touchAction,
          'manipulation',
          `${selector} touch-action`,
        );
        assert.strictEqual(
          style.getPropertyValue('-webkit-tap-highlight-color'),
          'rgba(0, 0, 0, 0)',
          `${selector} tap highlight`,
        );
      }
    };
    await render(
      <template>
        <EvaTopoMap
          @surface={{SURFACE}}
          @markers={{MARKERS}}
          @header={{hdr}}
          @height={{300}}
        />
      </template>,
    );
    check('.eu-tm-views .eu-tm-view-btn');
    check('.eu-tm-hotspot');
    await render(
      <template><EvaTopoMap @surface={{SURFACE}} @height={{300}} /></template>,
    );
    check('.eu-tm-floating-views .eu-tm-view-btn');
  });

  test('zones tint the terrain in their own shape', async function (assert) {
    const state = new State();
    // An L, a circle and a stepped radial, clear of each other. The circle's label gives the map's scale.
    state.zones = [
      {
        id: 'l',
        points: [
          [-0.8, -0.8],
          [-0.2, -0.8],
          { x: -0.2, z: -0.6 },
          [-0.6, -0.6],
          [-0.6, -0.2],
          [-0.8, -0.2],
        ],
        cornerRadius: 0,
      },
      { id: 'circle', label: 'CIRCLE', x: 0.5, z: -0.5, radius: 0.25 },
      { id: 'radial', shape: 'radial', x: 0, z: 0.4, radius: 0.4 },
    ];
    state.showZones = false;
    await render(
      <template>
        <div style="width: 480px">
          <EvaTopoMap
            @surface={{SURFACE}}
            @relief={{0.1}}
            @view="top"
            @zones={{state.zones}}
            @showZones={{state.showZones}}
            @height={{480}}
          />
        </div>
      </template>,
    );
    await drawn();
    const sectors = Array.from(
      { length: 12 },
      (_, i) => ((i + 0.5) / 12) * Math.PI * 2,
    );
    const ring = (radius: number) =>
      sectors.map(
        (a) => [Math.cos(a) * radius, 0.4 + Math.sin(a) * radius] as const,
      );
    const points = {
      'L, west arm': [[-0.7, -0.35]],
      'L, north arm': [[-0.35, -0.7]],
      'L, notch': [[-0.35, -0.35]],
      'circle, inside': [
        [0.5, -0.5],
        [0.67, -0.5],
        [0.5, -0.33],
      ],
      'circle, outside its corner': [[0.72, -0.28]],
      'radial, core': ring(0.26),
      'radial, steps': ring(0.365),
      'radial, outside': ring(0.47),
    } as const;
    state.showZones = true;
    await drawn();
    assert.strictEqual(
      zoneLabels().length,
      1,
      'the labelled zone has its label',
    );
    const unit = labelOffset(zoneLabels()[0]!).x / 0.5;
    assert.true(unit > 50, 'the map is large enough to sample');
    const read = () =>
      Object.fromEntries(
        Object.entries(points).map(([name, list]) => [
          name,
          list.map(([x, z]) => redness(mapColour(x * unit, z * unit, 4))),
        ]),
      );
    const on = read();
    state.showZones = false;
    await drawn();
    const off = read();
    const tinted = (name: keyof typeof points) =>
      on[name]!.map((v, i) => v - off[name]![i]! > 40);
    for (const name of [
      'L, west arm',
      'L, north arm',
      'circle, inside',
      'radial, core',
    ] as const) {
      assert.false(tinted(name).includes(false), `${name} is tinted`);
    }
    for (const name of [
      'L, notch',
      'circle, outside its corner',
      'radial, outside',
    ] as const) {
      assert.false(tinted(name).includes(true), `${name} is bare terrain`);
    }
    const steps = tinted('radial, steps');
    assert.true(steps.includes(true), 'some radial sectors reach out');
    assert.true(steps.includes(false), 'and some stop short');
  });

  test('zones and their labels have separate settings', async function (assert) {
    const state = new State();
    state.zones = [{ id: 'z', label: 'EXCLUSION', x: 0, z: 0, radius: 0.5 }];
    state.showZones = false;
    await render(
      <template>
        <EvaTopoMap
          @surface={{SURFACE}}
          @view="top"
          @zones={{state.zones}}
          @showZones={{state.showZones}}
          @showLabels={{state.showLabels}}
          @height={{320}}
        />
      </template>,
    );
    const tint = () => redness(mapColour(0, 60));
    await drawn();
    const bare = tint();
    assert.dom('.eu-tm-route-tag').doesNotExist('no zones: no label');

    state.showZones = true;
    await drawn();
    assert.dom('.eu-tm-route-tag').hasText('EXCLUSION');
    await assertShown(
      assert,
      zoneLabels()[0]!,
      true,
      'the label is placed on the map',
    );
    assert.true(tint() - bare > 40, 'the zone is tinted');

    state.showLabels = false;
    await drawn();
    assert.dom('.eu-tm-route-tag').doesNotExist('labels off');
    assert.true(tint() - bare > 40, 'the tint stays without its label');

    state.showLabels = true;
    await drawn();
    await assertShown(
      assert,
      zoneLabels()[0]!,
      true,
      'the returning label is placed again',
    );

    state.showZones = false;
    await drawn();
    assert
      .dom('.eu-tm-route-tag')
      .doesNotExist('zones off hides the label too');
    assert.true(Math.abs(tint() - bare) < 5, 'the terrain is bare again');
  });

  test('an updated zone moves its tint and its label', async function (assert) {
    const state = new State();
    state.zones = [{ id: 'z', label: 'WEST', x: -0.5, z: 0, radius: 0.2 }];
    await render(
      <template>
        <div style="width: 480px">
          <EvaTopoMap
            @surface={{SURFACE}}
            @relief={{0.1}}
            @view="top"
            @zones={{state.zones}}
            @height={{480}}
          />
        </div>
      </template>,
    );
    await drawn();
    const label = () => zoneLabels()[0]!;
    assert.strictEqual(zoneLabels().length, 1, 'the zone is labelled');
    const west = labelOffset(label()).x;
    assert.true(west < -40, 'the label is west of centre');
    const at = (x: number) => redness(mapColour(x, 14, 8));
    const before = { west: at(west), east: at(-west) };
    assert.true(before.west - before.east > 40, 'the tint is west');

    state.zones = [{ id: 'z', label: 'EAST', x: 0.5, z: 0, radius: 0.2 }];
    await drawn();
    assert.strictEqual(zoneLabels().length, 1, 'still one label');
    assert.dom(label()).hasText('EAST');
    assert.true(
      Math.abs(labelOffset(label()).x + west) < 4,
      'the label mirrors to the east',
    );
    assert.true(at(-west) - at(west) > 40, 'the tint is east');

    state.zones = [
      { id: 'z', label: 'EAST', x: 0.5, z: 0, radius: 0.2, color: '#0000ff' },
    ];
    await drawn();
    assert.strictEqual(
      getComputedStyle(label()).color,
      'rgb(0, 0, 255)',
      'a custom colour reaches the label',
    );
    await assertShown(assert, label(), true, 'and leaves it on the map');
    const blue = mapColour(-west, 14, 8);
    assert.true(blue.b - blue.r > 40, 'and the tint');

    state.zones = [{ id: 'z', label: 'AWAY', x: 6, z: 0, radius: 0.2 }];
    await drawn();
    await assertShown(
      assert,
      label(),
      false,
      'a label off the stage is hidden',
    );
  });

  test('a zone label sits on the terrain and turns with the camera', async function (assert) {
    const peak = {
      type: 'custom' as const,
      seed: 3,
      roughness: 0,
      features: [{ kind: 'peak' as const, x: 0, z: 0, height: 1, radius: 0.4 }],
    };
    const zones: EvaTopoZone[] = [
      { id: 'z', label: 'SUMMIT', x: 0.3, z: 0, radius: 0.3 },
    ];
    const top: EvaTopoZone[] = [
      { id: 'z', label: 'SUMMIT', x: 0, z: 0, radius: 0.3 },
    ];
    const place = () =>
      zoneLabels()[0] ? labelOffset(zoneLabels()[0]!) : { x: NaN, y: NaN };
    await render(
      <template>
        <EvaTopoMap
          @surface="flat"
          @view="low"
          @zones={{top}}
          @height={{400}}
        />
      </template>,
    );
    await drawn();
    const flat = place();
    await render(
      <template>
        <EvaTopoMap
          @surface={{peak}}
          @view="low"
          @zones={{top}}
          @height={{400}}
        />
      </template>,
    );
    await drawn();
    assert.true(flat.y - place().y > 40, 'the peak lifts the label');

    await render(
      <template>
        <EvaTopoMap
          @surface={{peak}}
          @zones={{zones}}
          @telemetry={{true}}
          @height={{400}}
        />
      </template>,
    );
    await settledCamera();
    const before = place();
    await orbit(-200, 0);
    await settledCamera();
    assert.true(
      Math.hypot(place().x - before.x, place().y - before.y) > 20,
      'an orbit moves the label',
    );
  });

  test('zone tint and label follow the theme', async function (assert) {
    const state = new State();
    state.zones = [
      { id: 'z', label: 'ZONE', x: 0, z: 0, radius: 0.5, tone: 'red' },
    ];
    await render(
      <template>
        <div style="width: 480px">
          <EvaTopoMap
            @surface={{SURFACE}}
            @relief={{0.1}}
            @view="top"
            @zones={{state.zones}}
            @showZones={{state.showZones}}
            @height={{480}}
          />
        </div>
      </template>,
    );
    // Half of the 240px from the centre to the map's edge.
    const edge = () => mapColour(0, 120);
    for (const [theme, bed, colour, expected] of [
      ['eva-original', '#020503', 'rgb(227, 28, 24)', 'red'],
      ['eva-modern', '#121215', 'rgb(232, 65, 37)', 'red'],
      ['eva-mono', '#121212', 'rgb(255, 255, 255)', 'grey'],
    ] as const) {
      document.documentElement.dataset.theme = theme;
      await waitUntil(() => canvasOf().dataset['skin'] === bed, {
        timeout: 4000,
      });
      state.showZones = true;
      await drawn();
      assert.dom('.eu-tm-route-tag').exists();
      assert.strictEqual(
        getComputedStyle(zoneLabels()[0]!).color,
        colour,
        `${theme} label`,
      );
      const on = edge();
      state.showZones = false;
      await drawn();
      const off = edge();
      assert.true(
        on.r - off.r > 15,
        `${theme}: the zone's edge lights the terrain`,
      );
      const spread = Math.max(on.r, on.g, on.b) - Math.min(on.r, on.g, on.b);
      const tint =
        redness(on) - redness(off) > 30 ? 'red' : spread < 3 ? 'grey' : 'other';
      assert.strictEqual(tint, expected, `${theme} tint`);
    }
  });

  for (const width of [716, 342]) {
    test(`the gallery drapes a polygon, a circle and a radial zone at ${width}px`, async function (assert) {
      const box = `width: ${width}px`;
      await render(
        <template>
          <div style={{box}}><TopoMapDemo /></div>
        </template>,
      );
      const map = find('[aria-label="Draped zones"]');
      assert.ok(map, 'the gallery offers a zoned map');
      map!.scrollIntoView();
      await waitUntil(() => map!.querySelector('canvas[data-painted]'), {
        timeout: 4000,
      });
      for (let i = 0; i < 4; i++) await frame();
      const labels = Array.from(
        map!.querySelectorAll<HTMLElement>('.eu-tm-route-tag'),
      );
      assert.deepEqual(
        labels.map((l) => l.textContent.trim()),
        ['POLYGON', 'CIRCLE', 'RADIAL'],
      );
      for (const label of labels)
        await assertShown(
          assert,
          label,
          true,
          `${label.textContent.trim()} is placed on the map`,
        );
    });
  }

  test('leaving the gallery deletes every zone texture, buffer and program it made', async function (assert) {
    const { contexts, buffers, programs, textures, uploaders, restore } =
      trackGL();
    const raf = window.requestAnimationFrame.bind(window);
    try {
      await render(<template><TopoMapDemo /></template>);
      for (const map of findAll('.eu-tm')) {
        map.scrollIntoView();
        await waitUntil(() => map.querySelector('canvas[data-painted]'), {
          timeout: 4000,
        });
      }
      const maps = findAll('.eu-tm').length;
      assert.strictEqual(contexts.size, maps, 'every map drew');
      assert.strictEqual(
        uploaders.size,
        maps,
        'every map uploaded texture data',
      );
      assert.true(buffers.size > 0, 'geometry is on the GPU');
      assert.true(programs.size > 0, 'materials are on the GPU');
      await render(
        <template>
          {{! left the gallery }}
        </template>,
      );
      await frame();
      let scheduled = 0;
      window.requestAnimationFrame = (cb) => {
        scheduled++;
        return raf(cb);
      };
      for (let i = 0; i < 3; i++) await frame();
      assert.strictEqual(scheduled, 0, 'no frame is requested');
      assert.strictEqual(textures.size, 0, 'zone textures');
      assert.strictEqual(buffers.size, 0, 'geometry buffers');
      assert.strictEqual(programs.size, 0, 'material programs');
      assert.true(
        [...contexts].every((c) => c.isContextLost()),
        'renderer contexts',
      );
    } finally {
      window.requestAnimationFrame = raf;
      restore();
    }
  });

  test('layers stack above the terrain and the stack view frames them', async function (assert) {
    document.documentElement.dataset.theme = 'eva-mono';
    await render(
      <template>
        <div style="width: 640px">
          <EvaTopoMap
            @surface={{SURFACE}}
            @layers={{LAYERS}}
            @defaultView="stack"
            @telemetry={{true}}
            @height={{480}}
          />
        </div>
      </template>,
    );
    assert.strictEqual(await settledCamera(), 'AZM 022° · ELV 24°');
    assert.deepEqual(
      legend(),
      ['MESH', 'ISO', 'HEAT'],
      'the legend reads from the top of the stack down',
    );
    assert.dom('.eu-tm-telemetry').includesText('4 LAYERS');
    assert.dom(viewButton('STACK')).hasAttribute('aria-pressed', 'true');
    const seen = hues();
    for (const hue of ['red', 'green', 'blue'] as const)
      assert.true(seen[hue].count > 200, `${hue} layer is drawn`);
    assert.true(
      seen.blue.top < seen.green.top,
      'the grid is above the contours',
    );
    assert.true(
      seen.green.top < seen.red.top,
      'the contours are above the heatmap',
    );
    assert.true(seen.blue.top > 2, 'the top of the stack is inside the view');

    await click(viewButton('3D'));
    assert.strictEqual(
      await settledCamera(),
      'AZM 022° · ELV 26°',
      '3D lowers its pitch for a stack',
    );
  });

  test('layer visibility and the label setting update the stack and the legend', async function (assert) {
    document.documentElement.dataset.theme = 'eva-mono';
    const state = new State();
    state.layers = LAYERS;
    await render(
      <template>
        <div style="width: 640px">
          <EvaTopoMap
            @surface={{SURFACE}}
            @layers={{state.layers}}
            @showLabels={{state.showLabels}}
            @telemetry={{true}}
            @height={{480}}
          />
        </div>
      </template>,
    );
    await settledCamera();
    assert.true(hues().green.count > 200, 'contours drawn');

    state.layers = LAYERS.map((l) => ({ ...l, visible: l.id !== 'iso' }));
    await settled();
    await settledCamera();
    assert.deepEqual(legend(), ['MESH', 'HEAT']);
    assert.strictEqual(hues().green.count, 0, 'the hidden layer is not drawn');
    assert.true(hues().red.count > 200, 'the others are');
    assert.true(hues().blue.count > 200, 'the others are');
    assert.dom('.eu-tm-telemetry').includesText('3 LAYERS');

    state.showLabels = false;
    await settled();
    await settledCamera();
    assert.dom('.eu-tm-layer-legend').doesNotExist('labels off');
    assert.true(hues().red.count > 200, 'the layers stay');
    assert.true(hues().blue.count > 200, 'the layers stay');

    state.showLabels = true;
    state.layers = LAYERS.map((l) => ({ ...l, visible: false }));
    await settled();
    assert.strictEqual(
      await settledCamera(),
      'AZM 022° · ELV 38°',
      'no layers: the single-surface framing',
    );
    assert.dom('.eu-tm-layer-legend').doesNotExist();
    assert
      .dom(
        findAll('.eu-tm-view-btn').find(
          (b) => b.textContent.trim() === 'STACK',
        ) ?? null,
      )
      .doesNotExist();
    assert.strictEqual(hues().red.count + hues().blue.count, 0);

    state.layers = LAYERS;
    await settled();
    await settledCamera();
    assert.deepEqual(legend(), ['MESH', 'ISO', 'HEAT']);
    assert.true(hues().green.count > 200, 'shown again');
  });

  test('an untoned heatmap takes its colours from the theme', async function (assert) {
    const layers: EvaTopoLayer[] = [
      {
        id: 'h',
        kind: 'heatmap',
        surface: [
          [1, 1],
          [1, 1],
        ],
        opacity: 1,
      },
    ];
    const range: [number, number] = [0, 1];
    await render(
      <template>
        <EvaTopoMap
          @surface="flat"
          @elevationRange={{range}}
          @layers={{layers}}
          @view="top"
          @height={{320}}
        />
      </template>,
    );
    await drawn();
    const warm = mapColour(20, 20);
    assert.true(warm.r > warm.g, `amber in Original: ${JSON.stringify(warm)}`);
    assert.true(warm.g > warm.b, `amber in Original: ${JSON.stringify(warm)}`);
    assert.true(
      warm.r - warm.b > 50,
      `amber in Original: ${JSON.stringify(warm)}`,
    );
    assert
      .dom('.eu-tm-layer-legend')
      .doesNotExist('an unlabelled layer has no legend');
    document.documentElement.dataset.theme = 'eva-mono';
    await waitUntil(() => canvasOf().dataset['skin'] === '#121212', {
      timeout: 4000,
    });
    await drawn();
    const grey = mapColour(20, 20);
    assert.true(
      Math.max(grey.r, grey.g, grey.b) - Math.min(grey.r, grey.g, grey.b) < 6,
      `grey in Mono: ${JSON.stringify(grey)}`,
    );
  });

  test('replaced layers free their GPU resources, and so does leaving', async function (assert) {
    const gl = trackGL();
    try {
      const state = new State();
      await render(
        <template>
          <EvaTopoMap
            @surface={{SURFACE}}
            @layers={{state.layers}}
            @telemetry={{true}}
            @height={{300}}
          />
        </template>,
      );
      await drawn();
      const bare = { buffers: gl.buffers.size, programs: gl.programs.size };
      state.layers = LAYERS;
      await drawn();
      await settledCamera();
      const stacked = { buffers: gl.buffers.size, programs: gl.programs.size };
      assert.true(stacked.buffers > bare.buffers, 'layers are on the GPU');
      for (let i = 0; i < 3; i++) {
        state.layers = LAYERS.map((l) => ({
          ...l,
          id: `${l.id}-${i}`,
          density: 6 + i,
        }));
        await drawn();
      }
      assert.deepEqual(
        { buffers: gl.buffers.size, programs: gl.programs.size },
        stacked,
        'superseded layers are gone',
      );
      state.layers = [];
      await drawn();
      assert.deepEqual(
        { buffers: gl.buffers.size, programs: gl.programs.size },
        bare,
        'and all of them when removed',
      );
      state.layers = LAYERS;
      await drawn();
      await render(
        <template>
          {{! left the page }}
        </template>,
      );
      await frame();
      assert.strictEqual(gl.buffers.size, 0, 'geometry buffers');
      assert.strictEqual(gl.programs.size, 0, 'material programs');
    } finally {
      gl.restore();
    }
  });

  for (const width of [716, 342]) {
    test(`the gallery stacks a heatmap, contours and a grid at ${width}px`, async function (assert) {
      const box = `width: ${width}px`;
      await render(
        <template>
          <div style={{box}}><TopoMapDemo /></div>
        </template>,
      );
      const map = find('[aria-label="Stacked layers"]')!;
      assert.ok(map, 'the gallery offers a layered map');
      map.scrollIntoView();
      await waitUntil(() => map.querySelector('canvas[data-painted]'), {
        timeout: 4000,
      });
      assert.deepEqual(
        Array.from(
          map.querySelectorAll<HTMLElement>('.eu-tm-layer-item'),
          (el) => [el.textContent.trim(), el.dataset['tone']],
        ),
        [
          ['INDEX GRID', 'yellow'],
          ['ISOLINES', 'mint'],
          ['THERMAL', 'amber'],
        ],
      );
      assert.dom('.eu-tm-view-btn[aria-pressed="true"]', map).hasText('STACK');
    });
  }

  test('a grayscale heightmap decodes into its elevation range and reports it', async function (assert) {
    const calls = surfaceLog();
    const surface: TopoSurface = {
      type: 'heightmap',
      src: png([
        [gray(0), gray(51)],
        [gray(102), gray(255)],
      ]),
      range: [0, 2550],
    };
    const markers = corners(1);
    await render(
      <template>
        <EvaTopoMap
          @surface={{surface}}
          @markers={{markers}}
          @onSurfaceLoad={{calls.onLoad}}
          @onSurfaceError={{calls.onError}}
        />
      </template>,
    );
    await calls.settled();
    await settled();
    assert.deepEqual(calls.loads, [
      { min: 0, max: 2550, width: 128, height: 128 },
    ]);
    assert.deepEqual(calls.errors, []);
    assert.deepEqual(await elevations(), ['0M', '510M', '1,020M', '2,550M']);
  });

  for (const [encoding, encode] of [
    ['terrarium', terrarium],
    ['mapbox', mapbox],
  ] as const) {
    test(`a ${encoding} DEM tile decodes to its elevations`, async function (assert) {
      const calls = surfaceLog();
      const src = png([
        [encode(-200), encode(300)],
        [encode(900), encode(1500)],
      ]);
      const surface: TopoSurface = { type: 'heightmap', src, encoding };
      const markers = corners(1);
      await render(
        <template>
          <EvaTopoMap
            @surface={{surface}}
            @markers={{markers}}
            @onSurfaceLoad={{calls.onLoad}}
          />
        </template>,
      );
      await calls.settled();
      await settled();
      assert.deepEqual(calls.loads, [
        { min: -200, max: 1500, width: 128, height: 128 },
      ]);
      assert.deepEqual(await elevations(), ['-200M', '300M', '900M', '1,500M']);
    });
  }

  test('a geo surface decodes the DEM tiles from its tileUrl', async function (assert) {
    const calls = surfaceLog();
    const surface: TopoSurface = {
      type: 'geo',
      lat: 35.23,
      lng: 139.02,
      radiusKm: 4,
      tileUrl: solid(terrarium(640)),
    };
    await render(
      <template>
        <EvaTopoMap
          @surface={{surface}}
          @telemetry={{true}}
          @elevationRuler={{true}}
          @onSurfaceLoad={{calls.onLoad}}
        />
      </template>,
    );
    await calls.settled();
    await settled();
    const [meta] = calls.loads as { min: number; max: number }[];
    assert.deepEqual([meta!.min, meta!.max], [640, 640]);
    assert.strictEqual(ticks()[0], '+640M');
    assert.dom('.eu-tm-telemetry').includesText('35.23°N 139.02°E');
  });

  test('tiles are stitched in row and column order', async function (assert) {
    const [nw, ne, sw, se] = [100, 200, 300, 400].map((m) =>
      solid(terrarium(m)),
    );
    const slippy = (x: number, y: number, tileUrl: string) => ({
      z: 5,
      x,
      y,
      tileUrl,
    });
    const heightmap = (src: string) => ({
      type: 'heightmap' as const,
      src,
      encoding: 'terrarium' as const,
    });
    const calls = surfaceLog();
    // Slippy tiles find their place by x and y, whatever order they come in.
    const state = new State();
    state.surface = {
      type: 'tiles',
      tiles: [
        slippy(8, 5, se!),
        slippy(7, 4, nw!),
        slippy(8, 4, ne!),
        slippy(7, 5, sw!),
      ],
    };
    const markers = corners(0.5);
    await render(
      <template>
        <EvaTopoMap
          @surface={{state.surface}}
          @markers={{markers}}
          @onSurfaceLoad={{calls.onLoad}}
        />
      </template>,
    );
    await calls.settled();
    await settled();
    assert.deepEqual(
      await elevations(),
      ['100M', '200M', '300M', '400M'],
      'slippy tiles',
    );
    const [meta] = calls.loads as { min: number; max: number }[];
    assert.deepEqual([meta!.min, meta!.max], [100, 400]);

    state.surface = {
      type: 'tiles',
      tiles: [
        [heightmap(se!), heightmap(sw!)],
        [heightmap(ne!), heightmap(nw!)],
      ],
    };
    await calls.settled(2);
    await settled();
    assert.deepEqual(
      await elevations(),
      ['400M', '300M', '200M', '100M'],
      'rows then columns',
    );
  });

  test('a failed image is reported through onSurfaceError', async function (assert) {
    const calls = surfaceLog();
    const surface: TopoSurface = {
      type: 'heightmap',
      src: '/topo/no-such-heightmap.png',
    };
    await render(
      <template>
        <EvaTopoMap
          @surface={{surface}}
          @onSurfaceLoad={{calls.onLoad}}
          @onSurfaceError={{calls.onError}}
        />
      </template>,
    );
    await calls.settled();
    await settled();
    assert.deepEqual(calls.loads, []);
    assert.deepEqual(calls.errors, [
      'Failed to load elevation image: /topo/no-such-heightmap.png',
    ]);
    assert.dom('.eu-tm-telemetry').hasText('ELEVATION UNAVAILABLE');
  });

  test('a geo or slippy tile without a tileUrl errors without a request', async function (assert) {
    const images = holdImages();
    try {
      const calls = surfaceLog();
      const geo = { type: 'geo', lat: 35, lng: 139 } as unknown as TopoSurface;
      const state = new State();
      state.surface = geo;
      await render(
        <template>
          <EvaTopoMap
            @surface={{state.surface}}
            @onSurfaceLoad={{calls.onLoad}}
            @onSurfaceError={{calls.onError}}
          />
        </template>,
      );
      await calls.settled();
      // One tile with a URL must not be fetched when its neighbour lacks one.
      state.surface = {
        type: 'tiles',
        tiles: [
          { z: 5, x: 7, y: 4, tileUrl: solid(terrarium(1)) },
          { z: 5, x: 8, y: 4 },
        ],
      } as unknown as TopoSurface;
      await calls.settled(2);
      state.surface = {
        type: 'tiles',
        tiles: [[geo]],
      } as unknown as TopoSurface;
      await calls.settled(3);
      assert.strictEqual(calls.errors.length, 3);
      assert.true(
        calls.errors.every((m) => m.includes('tileUrl')),
        calls.errors.join(' | '),
      );
      assert.deepEqual(calls.loads, []);
      assert.deepEqual(images.asked, [], 'no image was requested');
    } finally {
      images.restore();
    }
  });

  test('a slower earlier load never replaces a newer surface', async function (assert) {
    const slow = solid(gray(10));
    const failing = '/topo/slow-missing.png';
    const fast = png([
      [gray(200), gray(200)],
      [gray(200), gray(210)],
    ]);
    const images = holdImages(slow, failing);
    try {
      const calls = surfaceLog();
      const state = new State();
      state.surface = { type: 'heightmap', src: slow };
      const markers = corners(1);
      await render(
        <template>
          <EvaTopoMap
            @surface={{state.surface}}
            @markers={{markers}}
            @telemetry={{true}}
            @onSurfaceLoad={{calls.onLoad}}
            @onSurfaceError={{calls.onError}}
          />
        </template>,
      );
      await waitUntil(() => images.has(slow));
      assert.dom('.eu-tm-telemetry').includesText('LOADING…');
      state.surface = { type: 'heightmap', src: failing };
      await waitUntil(() => images.has(failing));
      state.surface = { type: 'heightmap', src: fast, range: [0, 2550] };
      await calls.settled();
      await images.release(slow);
      await images.release(failing);
      await settled();
      assert.deepEqual(calls.loads, [
        { min: 0, max: 2550, width: 128, height: 128 },
      ]);
      assert.deepEqual(calls.errors, []);
      assert.deepEqual(await elevations(), [
        '2,000M',
        '2,000M',
        '2,000M',
        '2,100M',
      ]);
      assert
        .dom('.eu-tm-telemetry')
        .doesNotIncludeText('ELEVATION UNAVAILABLE');
    } finally {
      images.restore();
    }
  });

  test('leaving while a surface loads frees the map and calls nothing back', async function (assert) {
    const src = solid(gray(30));
    const images = holdImages(src);
    const gl = trackGL();
    const raf = window.requestAnimationFrame.bind(window);
    try {
      const calls = surfaceLog();
      const surface: TopoSurface = { type: 'heightmap', src };
      await render(
        <template>
          <EvaTopoMap
            @surface={{surface}}
            @autoRotate={{true}}
            @onSurfaceLoad={{calls.onLoad}}
            @onSurfaceError={{calls.onError}}
          />
        </template>,
      );
      await waitUntil(() => images.has(src));
      await drawn();
      assert.true(gl.buffers.size > 0, 'resources are on the GPU');
      assert.true(gl.programs.size > 0, 'resources are on the GPU');
      assert.true(gl.textures.size > 0, 'resources are on the GPU');
      await render(
        <template>
          {{! left the page }}
        </template>,
      );
      await images.release(src);
      let scheduled = 0;
      window.requestAnimationFrame = (cb) => {
        scheduled++;
        return raf(cb);
      };
      for (let i = 0; i < 3; i++) await frame();
      assert.strictEqual(scheduled, 0, 'no frame is requested');
      assert.deepEqual(
        [gl.buffers.size, gl.programs.size, gl.textures.size],
        [0, 0, 0],
        'buffers, programs, textures',
      );
      assert.true(
        [...gl.contexts].every((c) => c.isContextLost()),
        'renderer context',
      );
      assert.deepEqual(
        [calls.loads, calls.errors],
        [[], []],
        'no callback after removal',
      );
    } finally {
      window.requestAnimationFrame = raf;
      gl.restore();
      images.restore();
    }
  });

  for (const theme of ['eva-original', 'eva-modern', 'eva-mono']) {
    test(`${theme}: the gallery loads its heightmap, geo and tiles examples from this origin`, async function (assert) {
      document.documentElement.dataset.theme = theme;
      performance.setResourceTimingBufferSize(5000);
      await render(<template><TopoMapDemo /></template>);
      // The highest ruler tick of each loaded range; a map still waiting reads +1,000M.
      for (const [name, top] of [
        ['Heightmap surface', '+2,400M'],
        ['Geo surface', '+1,507M'],
        ['Stitched tiles', '+1,507M'],
      ] as const) {
        const map = find(`[aria-label="${name}"]`)!;
        map.scrollIntoView();
        await waitUntil(() => map.querySelector('canvas[data-painted]'), {
          timeout: 4000,
        });
        const highest = () =>
          map.querySelector('.eu-tm-ruler-val')!.textContent.trim();
        await waitUntil(() => highest() === top, { timeout: 4000 }).catch(
          () => {},
        );
        assert.strictEqual(highest(), top, name);
        assert
          .dom(map.querySelector('.eu-tm-telemetry'))
          .doesNotIncludeText('UNAVAILABLE', name);
      }
      const foreign = performance
        .getEntriesByType('resource')
        .map((e) => new URL(e.name))
        .filter(
          (u) => u.protocol.startsWith('http') && u.origin !== location.origin,
        );
      assert.deepEqual(
        foreign.map(String),
        [],
        'no request leaves this origin',
      );
    });
  }
});
