import { htmlSafe } from '@ember/template';
import {
  find,
  findAll,
  render,
  settled,
  triggerKeyEvent,
  waitUntil,
} from '@ember/test-helpers';
import { tracked } from '@glimmer/tracking';
import { EvaAlertFlash } from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

class State {
  @tracked open = true;
}

const card = () => document.querySelector<HTMLElement>('.eu-af')!;
const words = () =>
  [...card().querySelectorAll('.eu-af-word')].map((el) => el.textContent);
const style = (name: string) => card().style.getPropertyValue(name);
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

module('Integration | Component | alert-flash', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(() => {
    document.documentElement.dataset['theme'] = 'eva-original';
  });
  hooks.afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  test('each variant has its own word, kanji and tempo', async function (assert) {
    for (const [variant, word, jp, blink, scroll] of [
      ['emergency', 'EMERGENCY', '非常事態', '0.500s', '1.818s'],
      ['danger', 'DANGER', '危険', '0.500s', '5.556s'],
      ['alert', 'ALERT', '警報', '1.000s', '3.333s'],
    ] as const) {
      await render(
        <template>
          <EvaAlertFlash @variant={{variant}} @contained={{true}} />
        </template>,
      );
      assert.dom('[role="alert"]').hasAria('label', `${word} ${jp}`);
      assert.deepEqual(words(), new Array(6).fill(word));
      assert.strictEqual(style('--af-blink'), blink);
      assert.strictEqual(style('--af-scroll'), scroll);
    }
  });

  test('a style attribute adds to the tempo variables and wins where both set one', async function (assert) {
    class Caller {
      @tracked style = htmlSafe('margin-top: 7px; --af-blink: 2s');
      @tracked rate = 2;
    }
    const caller = new Caller();
    await render(
      <template>
        <EvaAlertFlash
          @rate={{caller.rate}}
          @contained={{true}}
          style={{caller.style}}
        />
      </template>,
    );
    assert.strictEqual(style('--af-blink'), '2s', 'caller wins');
    assert.strictEqual(style('--af-scroll'), '1.818s');
    assert.strictEqual(style('margin-top'), '7px');

    caller.style = htmlSafe('margin-top: 9px');
    await settled();
    assert.strictEqual(style('margin-top'), '9px');
    assert.strictEqual(style('--af-blink'), '0.500s');
    assert.strictEqual(style('--af-scroll'), '1.818s');

    caller.rate = 1;
    await settled();
    assert.strictEqual(style('--af-blink'), '1.000s');
    assert.strictEqual(style('margin-top'), '9px');
  });

  test('the blink rate never exceeds 3 per second', async function (assert) {
    await render(
      <template><EvaAlertFlash @rate={{20}} @contained={{true}} /></template>,
    );
    assert.strictEqual(style('--af-blink'), '0.333s');
  });

  test('centred, or at speed 0, the word holds still', async function (assert) {
    await render(
      <template>
        <EvaAlertFlash @word="LOCKDOWN" @align="center" @contained={{true}} />
      </template>,
    );
    assert.deepEqual(words(), ['LOCKDOWN']);
    const track = () => getComputedStyle(card().querySelector('.eu-af-track')!);
    assert.strictEqual(track().animationName, 'none');

    await render(
      <template><EvaAlertFlash @speed={{0}} @contained={{true}} /></template>,
    );
    assert.strictEqual(track().animationName, 'none');

    await render(<template><EvaAlertFlash @contained={{true}} /></template>);
    assert.strictEqual(track().animationName, 'eu-af-scroll');
  });

  test('full screen it covers the page, holds it still and Escape asks to close', async function (assert) {
    const state = new State();
    let done = 0;
    const onDone = () => done++;
    const root = document.documentElement;
    const before = root.style.overflow;

    await render(
      <template>
        <EvaAlertFlash @open={{state.open}} @onDone={{onDone}} />
      </template>,
    );
    assert.strictEqual(card().parentElement, document.body);
    assert.strictEqual(root.style.overflow, 'hidden');
    await triggerKeyEvent(document.body, 'keydown', 'Escape');
    assert.strictEqual(done, 1);

    state.open = false;
    await settled();
    assert.strictEqual(card(), null);
    assert.strictEqual(root.style.overflow, before);
    await triggerKeyEvent(document.body, 'keydown', 'Escape');
    assert.strictEqual(done, 1);
  });

  test('contained it stays in its parent and leaves the page alone', async function (assert) {
    let done = 0;
    const onDone = () => done++;
    const before = document.documentElement.style.overflow;
    await render(
      <template>
        <div id="box">
          <EvaAlertFlash @contained={{true}} @onDone={{onDone}} />
        </div>
      </template>,
    );
    assert.strictEqual(card().parentElement, find('#box'));
    assert.strictEqual(document.documentElement.style.overflow, before);
    await triggerKeyEvent(document.body, 'keydown', 'Escape');
    assert.strictEqual(done, 0);
    assert.strictEqual(findAll('.eu-af').length, 1);
  });

  test('onDone fires after the duration', async function (assert) {
    let done = 0;
    const onDone = () => done++;
    await render(
      <template>
        <EvaAlertFlash
          @contained={{true}}
          @duration={{150}}
          @onDone={{onDone}}
        />
      </template>,
    );
    assert.strictEqual(done, 0);
    await waitUntil(() => done === 1);
    await wait(250);
    assert.strictEqual(done, 1, 'once');
  });
});
