import {
  click,
  fillIn,
  find,
  findAll,
  render,
  select,
  settled,
  triggerEvent,
  waitUntil,
} from '@ember/test-helpers';
import {
  EvaTopoMap,
  type EvaTopoMarker,
  type EvaTopoSpike,
  type EvaTopoZone,
  type TopoSurface,
} from 'eva-ember-topo';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';
import TopoRegionDemo from 'demo-app/components/topo-region-demo.gts';

const nativeRaf = window.requestAnimationFrame.bind(window);
const frame = () => new Promise((r) => nativeRaf(() => r(null)));

// Web Mercator, written from the definition: where on Earth a plane position of this patch is.
const CENTRE = { lat: 35.3, lng: 139.6 };
const RADIUS_KM = 5;
const ZOOM = 11;
function at(px: number, pz: number) {
  const n = 2 ** ZOOM;
  const rad = Math.PI / 180;
  const halfTiles =
    (RADIUS_KM * 1000) / ((40075016.686 * Math.cos(CENTRE.lat * rad)) / n);
  const cx = ((CENTRE.lng + 180) / 360) * n;
  const cy = ((1 - Math.asinh(Math.tan(CENTRE.lat * rad)) / Math.PI) / 2) * n;
  return {
    lat:
      Math.atan(Math.sinh(Math.PI * (1 - (2 * (cy + pz * halfTiles)) / n))) /
      rad,
    lng: ((cx + px * halfTiles) / n) * 360 - 180,
  };
}

/** A level Terrarium tile at 600 m, so the map needs no file. */
function levelTile() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 4;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgb(130,88,0)';
  ctx.fillRect(0, 0, 4, 4);
  return canvas.toDataURL('image/png');
}
const geo = (): TopoSurface => ({
  type: 'geo',
  ...CENTRE,
  radiusKm: RADIUS_KM,
  zoom: ZOOM,
  tileUrl: levelTile(),
});

async function drawn(maps = findAll('.eu-tm')) {
  await settled();
  for (const map of maps) {
    await waitUntil(() => map.querySelector('canvas[data-painted]'), {
      timeout: 4000,
    });
  }
  // Past the spike eruption and the camera easing.
  const end = performance.now() + 2500;
  while (performance.now() < end) await frame();
}

function pixels(map: Element) {
  const canvas = map.querySelector('canvas')!;
  const copy = document.createElement('canvas');
  copy.width = canvas.clientWidth;
  copy.height = canvas.clientHeight;
  const ctx = copy.getContext('2d')!;
  ctx.drawImage(canvas, 0, 0, copy.width, copy.height);
  return ctx.getImageData(0, 0, copy.width, copy.height);
}
/** Centre of the pixels that clearly differ between two maps, and how many there are. */
function changed(map: Element, plain: Element) {
  const a = pixels(map);
  const b = pixels(plain);
  let x = 0;
  let y = 0;
  let count = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    const delta = [0, 1, 2].reduce(
      (sum, c) => sum + Math.abs(a.data[i + c]! - b.data[i + c]!),
      0,
    );
    if (delta < 60) continue;
    x += (i / 4) % a.width;
    y += Math.floor(i / 4 / a.width);
    count++;
  }
  return { x: x / count, y: y / count, count };
}
function labelAt(map: Element, text: string) {
  const label = [...map.querySelectorAll('.eu-tm-route-tag')].find(
    (l) => l.textContent.trim() === text,
  )!;
  const box = map.querySelector('.eu-tm-stage')!.getBoundingClientRect();
  const own = label.getBoundingClientRect();
  return {
    x: own.x + own.width / 2 - box.x,
    y: own.y + own.height / 2 - box.y,
  };
}
const near = (
  assert: Assert,
  actual: { x: number; y: number },
  expected: { x: number; y: number },
  message: string,
) => {
  assert.true(
    Math.hypot(actual.x - expected.x, actual.y - expected.y) < 3,
    `${message}: ${actual.x.toFixed(1)},${actual.y.toFixed(1)} is ${expected.x.toFixed(1)},${expected.y.toFixed(1)}`,
  );
};

module('Integration | Component | topo map geo placement', function (hooks) {
  setupRenderingTest(hooks);

  test('markers given by lat/lng land at their plane positions, at the centre and off it', async function (assert) {
    const surface = geo();
    const markers: EvaTopoMarker[] = [
      { id: 'c', label: 'CENTRE', ...CENTRE },
      { id: 'o', label: 'OFF', ...at(0.5, -0.4) },
    ];
    await render(
      <template>
        <EvaTopoMap @surface={{surface}} @markers={{markers}} />
      </template>,
    );
    assert.deepEqual(
      findAll('.eu-tm-hotspot').map((b) => b.getAttribute('aria-label')),
      ['CENTRE, coordinates 0.00, 0.00', 'OFF, coordinates 0.50, -0.40'],
    );
    await click('[aria-label^="OFF"]');
    const { lat, lng } = at(0.5, -0.4);
    assert
      .dom('.eu-tm-callout-meta')
      .includesText(`${lat.toFixed(2)}°N ${lng.toFixed(2)}°E · 600M`);
  });

  for (const [px, pz] of [
    [0, 0],
    [0.45, -0.35],
  ] as const) {
    test(`a spike given by lat/lng erupts at plane ${px}, ${pz}`, async function (assert) {
      const surface = geo();
      const byGeo: EvaTopoSpike[] = [at(px, pz)];
      const byPlane: EvaTopoSpike[] = [{ x: px, z: pz }];
      await render(
        <template>
          <div style="width: 600px">
            <EvaTopoMap @surface={{surface}} @view="top" @height={{300}} />
            <EvaTopoMap
              @surface={{surface}}
              @view="top"
              @height={{300}}
              @spikes={{byGeo}}
            />
            <EvaTopoMap
              @surface={{surface}}
              @view="top"
              @height={{300}}
              @spikes={{byPlane}}
            />
          </div>
        </template>,
      );
      const maps = findAll('.eu-tm');
      await drawn(maps);
      const got = changed(maps[1]!, maps[0]!);
      const want = changed(maps[2]!, maps[0]!);
      assert.true(want.count > 100, `the spike shows (${want.count} pixels)`);
      near(assert, got, want, 'spike');
    });
  }

  test('zones given by lat/lng and km cover the same ground as plane zones', async function (assert) {
    const surface = geo();
    const square: [number, number][] = [
      [-0.6, -0.5],
      [-0.1, -0.5],
      [-0.1, 0],
      [-0.6, 0],
    ];
    const byGeo: EvaTopoZone[] = [
      {
        id: 'p',
        label: 'POLY',
        tone: 'red',
        points: square.map(([x, z]) => at(x, z)),
      },
      { id: 'c', label: 'DISC', tone: 'red', ...at(0.4, 0.2), radiusKm: 1.5 },
      { id: 'm', label: 'MID', tone: 'red', ...CENTRE, radiusKm: 0.5 },
    ];
    const byPlane: EvaTopoZone[] = [
      { id: 'p', label: 'POLY', tone: 'red', points: square },
      { id: 'c', label: 'DISC', tone: 'red', x: 0.4, z: 0.2, radius: 0.3 },
      { id: 'm', label: 'MID', tone: 'red', x: 0, z: 0, radius: 0.1 },
    ];
    await render(
      <template>
        <div style="width: 600px">
          <EvaTopoMap @surface={{surface}} @view="top" @height={{300}} />
          <EvaTopoMap
            @surface={{surface}}
            @view="top"
            @height={{300}}
            @zones={{byGeo}}
          />
          <EvaTopoMap
            @surface={{surface}}
            @view="top"
            @height={{300}}
            @zones={{byPlane}}
          />
        </div>
      </template>,
    );
    const maps = findAll('.eu-tm');
    await drawn(maps);
    for (const label of ['POLY', 'DISC', 'MID']) {
      near(assert, labelAt(maps[1]!, label), labelAt(maps[2]!, label), label);
    }
    const got = changed(maps[1]!, maps[0]!);
    const want = changed(maps[2]!, maps[0]!);
    assert.true(want.count > 500, `the zones show (${want.count} pixels)`);
    near(assert, got, want, 'tinted ground');
    assert.true(
      Math.abs(got.count - want.count) < want.count * 0.08,
      `tinted area ${got.count} is ${want.count}`,
    );
  });
});

const map = () => find('[aria-label="Region map"]')!;
const coords = () =>
  map()
    .querySelector('.eu-tm-telemetry')!
    .textContent.replace(/\s+/g, ' ')
    .trim();
const highest = () =>
  map().querySelector('.eu-tm-ruler-val')!.textContent.trim();
const markerNames = () =>
  [...map().querySelectorAll('.eu-tm-hotspot')].map(
    (b) => b.getAttribute('aria-label')!.split(',')[0],
  );
const zoneNames = () =>
  [...map().querySelectorAll('.eu-tm-route-tag')].map((l) =>
    l.textContent.trim(),
  );
const layerNames = () =>
  [...map().querySelectorAll('.eu-tm-layer-item')].map((l) =>
    l.textContent.trim(),
  );
/** Found by accessible name, through its label element. */
function control(name: string) {
  const label = findAll('label').find(
    (l) => l.textContent.replace(/\s+/g, ' ').trim() === name,
  )!;
  return label.control as HTMLInputElement;
}
const content = () => ({
  markers: markerNames(),
  zones: zoneNames(),
  layers: layerNames(),
});
async function loaded(top?: string) {
  await settled();
  await waitUntil(() => map().querySelector('canvas[data-painted]'), {
    timeout: 4000,
  });
  await waitUntil(() => highest() !== top && !coords().includes('LOADING'), {
    timeout: 4000,
  });
}
const tileRequests = () =>
  performance
    .getEntriesByType('resource')
    .map((e) => new URL(e.name))
    .filter(
      (u) =>
        u.pathname.startsWith('/topo/') ||
        (u.protocol.startsWith('http') && u.origin !== location.origin),
    );

module('Integration | Component | topo map geo gallery', function (hooks) {
  setupRenderingTest(hooks);

  test('choosing a region changes the terrain and its overlays', async function (assert) {
    await render(<template><TopoRegionDemo /></template>);
    map().scrollIntoView();
    await loaded('+1,000M');
    const first = { top: highest(), coords: coords(), ...content() };
    assert.deepEqual(first.markers, ['CRATER POST', 'CRATER RIM']);
    assert.deepEqual(first.zones, ['EXCLUSION', 'PERIMETER']);
    await select(control('Region'), 'ridge');
    await loaded(first.top);
    assert.deepEqual(markerNames(), ['RIDGE POST', 'RIDGE RELAY']);
    assert.deepEqual(zoneNames(), ['LANDING', 'WATCH']);
    assert.notStrictEqual(highest(), first.top, 'another terrain');
    assert.notStrictEqual(coords(), first.coords, 'another place');
  });

  test('each toggle shows and hides only its own content', async function (assert) {
    await render(<template><TopoRegionDemo /></template>);
    map().scrollIntoView();
    await loaded('+1,000M');
    const all = content();
    assert.deepEqual(all.layers, ['INDEX GRID', 'ISOLINES', 'THERMAL']);
    const without: [string, ReturnType<typeof content>][] = [
      ['Markers', { ...all, markers: [] }],
      ['Zones', { ...all, zones: [] }],
      ['Thermal', { ...all, layers: ['INDEX GRID', 'ISOLINES'] }],
      ['Isolines', { ...all, layers: ['INDEX GRID', 'THERMAL'] }],
      ['Index grid', { ...all, layers: ['ISOLINES', 'THERMAL'] }],
      ['Spikes', all],
    ];
    for (const [name, expected] of without) {
      await click(control(name));
      assert.false(control(name).checked, `${name} off`);
      assert.deepEqual(content(), expected, `without ${name}`);
      await click(control(name));
      assert.deepEqual(content(), all, `${name} back`);
    }
    // Spikes have no DOM: look at the pixels, with everything else off.
    for (const name of [
      'Markers',
      'Zones',
      'Thermal',
      'Isolines',
      'Index grid',
    ])
      await click(control(name));
    await triggerEvent(map().querySelector('.eu-tm-view-btn')!, 'click');
    await click(control('Spikes'));
    await drawn([map()]);
    const plain = pixels(map()).data;
    // On this bare, level surface only the spike's gauge shows, and it blinks,
    // so one frame proves nothing: watch for a few of its 520 ms periods.
    // Returns the pixels differing from `plain` in the first frame past `over`,
    // or in the most different frame seen.
    async function watch(ms: number, over: number) {
      let most = 0;
      const end = performance.now() + ms;
      while (most <= over && performance.now() < end) {
        await frame();
        const now = pixels(map()).data;
        let differ = 0;
        for (let i = 0; i < plain.length; i += 4)
          if (Math.abs(plain[i]! - now[i]!) > 40) differ++;
        most = Math.max(most, differ);
      }
      return most;
    }
    const still = await watch(1200, 100);
    assert.true(still <= 100, `Spikes off draws no spike (${still} pixels)`);
    await click(control('Spikes'));
    await drawn([map()]);
    const differ = await watch(2000, 100);
    assert.true(
      differ > 100,
      `the spike toggle changes the drawing (${differ} pixels)`,
    );
  });

  test('covered coordinates recentre the map', async function (assert) {
    await render(<template><TopoRegionDemo /></template>);
    map().scrollIntoView();
    await loaded('+1,000M');
    await fillIn(control('Latitude'), '35.31');
    await fillIn(control('Longitude'), '139.66');
    await click('button[type="submit"]');
    await waitUntil(
      () =>
        coords().includes('35.31°N 139.66°E') && !coords().includes('LOADING'),
      { timeout: 4000 },
    );
    assert.dom('[role="alert"]').doesNotExist();
    assert.dom(control('Region')).hasValue('custom');
  });

  test('invalid or uncovered coordinates show an error, keep the map and request nothing', async function (assert) {
    performance.setResourceTimingBufferSize(5000);
    await render(<template><TopoRegionDemo /></template>);
    map().scrollIntoView();
    await loaded('+1,000M');
    const before = { coords: coords(), top: highest(), ...content() };
    performance.clearResourceTimings();
    for (const [lat, lng, message] of [
      ['', '139.66', /latitude/i],
      ['north', '139.66', /latitude/i],
      ['91', '139.66', /latitude/i],
      ['35.31', '200', /longitude/i],
      ['48.85', '2.35', /not covered/i],
      ['35.31', '139.9', /not covered/i],
    ] as const) {
      await fillIn(control('Latitude'), lat);
      await fillIn(control('Longitude'), lng);
      await click('button[type="submit"]');
      assert.dom('[role="alert"]').hasText(message, `${lat}, ${lng}`);
      assert.deepEqual(
        { coords: coords(), top: highest(), ...content() },
        before,
        'the last map stays',
      );
    }
    for (let i = 0; i < 20; i++) await frame();
    assert.deepEqual(
      tileRequests().map(String),
      [],
      'no tile or external request',
    );
  });
});
