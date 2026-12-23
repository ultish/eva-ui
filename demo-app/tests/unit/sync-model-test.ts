import { SyncModel, syncPreset, type SyncChannel } from 'eva-ember';
import { module, test } from 'qunit';

/** A clock the test moves by hand, in seconds. */
const clock = (start = 100) => {
  const c = { t: start, now: () => c.t };
  return c;
};

/** Two quiet channels, so every number follows from the options. */
const CHANNELS: SyncChannel[] = [
  { id: 'a', label: 'LINK A', noise: 0, target: 40, drift: 10 },
  { id: 'b', label: 'LINK B', noise: 0 },
];

module('Unit | sync model', function () {
  test('controlled offsets give the readings', function (assert) {
    const model = new SyncModel(CHANNELS, { offsets: { a: 60, b: -10 } });
    const r = model.reading;
    assert.strictEqual(r.ratio.toFixed(1), '74.2'); // (cos 60 + cos 10) / 2
    assert.strictEqual(r.worst.label, 'LINK A');
    assert.strictEqual(r.worst.offset, 60);
    assert.strictEqual(r.worst.ms.toFixed(1), '166.7'); // 60/360 of a 1 Hz cycle
    assert.deepEqual(r.out, ['a']);
    assert.strictEqual(r.state, 'out');
    assert.deepEqual(r.states, { a: 'out', b: 'lock' });
  });

  test('offsets wrap into -180..180', function (assert) {
    const model = new SyncModel(CHANNELS, { offsets: { a: 190, b: -180 } });
    assert.deepEqual(model.reading.offsets, { a: -170, b: 180 });
  });

  test('states step with hysteresis at the limit and at half of it', function (assert) {
    const time = clock();
    const model = new SyncModel(CHANNELS, { offsets: { a: 0 } }, time.now);
    const at = (a: number) => {
      time.t += 0.2;
      model.update({ offsets: { a } });
      model.frame();
      return model.reading.states['a'];
    };
    assert.strictEqual(at(16), 'drift', 'past half the 30° limit');
    assert.strictEqual(at(14), 'drift', 'held just under half');
    assert.strictEqual(at(13), 'lock');
    assert.strictEqual(at(31), 'out', 'past the limit');
    assert.strictEqual(at(29), 'out', 'held just under the limit');
    assert.strictEqual(at(28), 'drift');
  });

  test('a scenario change eases from where the channels are', function (assert) {
    const time = clock();
    const model = new SyncModel(CHANNELS, { duration: 4000 }, time.now);
    assert.strictEqual(model.reading.offsets['a'], 0, 'locked');

    model.update({ scenario: 'drifting', duration: 4000 });
    time.t += 2;
    model.frame();
    assert.strictEqual(model.reading.offsets['a'], 20, 'half way');
    time.t += 2;
    model.frame();
    assert.strictEqual(model.reading.offsets['a'], 40, 'there');
    assert.strictEqual(model.reading.offsets['b'], 0);
    assert.strictEqual(model.reading.state, 'out');
  });

  test('paused, a scenario change stays near the old offsets until unpaused', function (assert) {
    const time = clock();
    const model = new SyncModel(
      CHANNELS,
      { paused: true, duration: 4000 },
      time.now,
    );
    model.update({ scenario: 'drifting', paused: true, duration: 4000 });
    model.frame();
    assert.strictEqual(model.reading.offsets['a'], 0, 'the start, not 40');

    time.t += 4;
    model.update({ scenario: 'drifting', paused: false, duration: 4000 });
    model.frame();
    assert.strictEqual(model.reading.offsets['a'], 40, 'timed from the change');
  });

  test('paused and on screen, a scenario change draws one frame near the old offsets', async function (assert) {
    const time = clock();
    const options = { paused: true, duration: 4000 };
    const model = new SyncModel(CHANNELS, options, time.now);
    const el = document.createElement('div');
    document.body.append(el);
    const drawn: number[] = [];
    const unsubscribe = model.subscribe((f) => drawn.push(f.offsets[0]!));
    const unobserve = model.observe(el);
    const wait = () => new Promise((r) => setTimeout(r, 200));
    await wait();
    drawn.length = 0;

    model.update({ ...options, scenario: 'drifting' });
    await wait();
    assert.deepEqual(drawn, [0], 'one frame, not at the new offset of 40');

    time.t += 2;
    await wait();
    assert.deepEqual(drawn, [0], 'no more frames while paused');

    unobserve();
    unsubscribe();
    el.remove();
  });

  test('lost, a channel slips on at its drift rate', function (assert) {
    const time = clock();
    const model = new SyncModel(
      CHANNELS,
      { scenario: 'lost', duration: 0 },
      time.now,
    );
    time.t += 2;
    model.frame();
    assert.strictEqual(model.reading.offsets['a']!.toFixed(1), '60.0');
    assert.strictEqual(model.reading.drift.toFixed(1), '10.0');
    assert.strictEqual(model.reading.fastest.label, 'LINK A');
  });

  test('spread scales how far the channels fan apart', function (assert) {
    const model = new SyncModel(CHANNELS, {
      scenario: 'drifting',
      spread: 2,
    });
    assert.strictEqual(model.reading.offsets['a'], 80);
  });

  test('onStateChange is told of each step, and only of steps', function (assert) {
    const time = clock();
    const seen: string[] = [];
    const options = {
      duration: 4000,
      onStateChange: (r: { state: string }) => seen.push(r.state),
    };
    const model = new SyncModel(CHANNELS, options, time.now);
    model.update({ ...options, scenario: 'drifting' });
    for (let i = 0; i < 20; i++) {
      time.t += 0.25;
      model.frame();
    }
    assert.deepEqual(seen, ['drift', 'out']);
  });

  test('each frame carries 12 s of history, newest last', function (assert) {
    const time = clock();
    const model = new SyncModel(CHANNELS, { offsets: { a: 0 } }, time.now);
    let history: Float32Array | undefined;
    const unsubscribe = model.subscribe((f) => (history = f.history[0]));
    model.update({ offsets: { a: 45 } });
    time.t += 1;
    model.frame();
    unsubscribe();
    assert.strictEqual(history?.length, 240);
    assert.strictEqual(history?.[239], 45);
    assert.strictEqual(history?.[0], 0);
  });

  test('the presets escalate from all in phase to lost', function (assert) {
    const settled = (alert: Parameters<typeof syncPreset>[0]) => {
      const { channels, scenario, threshold } = syncPreset(alert);
      const quiet = channels.map((c) => ({ ...c, noise: 0 }));
      return new SyncModel(quiet, { scenario, threshold }).reading;
    };
    assert.strictEqual(settled('standby').state, 'lock');
    assert.strictEqual(settled('contact').state, 'drift');
    assert.deepEqual(settled('critical').out, ['l3', 'l5']);
    assert.strictEqual(syncPreset('berserk').scenario, 'lost');
    assert.strictEqual(syncPreset('berserk').duration, 3000);
  });
});
