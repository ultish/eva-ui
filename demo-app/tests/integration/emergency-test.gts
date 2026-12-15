import { on } from '@ember/modifier';
import {
  click,
  find,
  findAll,
  render,
  triggerKeyEvent,
  waitUntil,
} from '@ember/test-helpers';
import { tracked } from '@glimmer/tracking';
import { EvaEmergency, EvaEmergencyTrigger } from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

class State {
  @tracked open = false;
  log: string[] = [];
  raise = () => (this.open = true);
  change = (open: boolean) => {
    this.log.push(`open ${open}`);
    this.open = open;
  };
  acknowledge = () => this.log.push('acknowledge');
}

const dialog = () => document.querySelector<HTMLDialogElement>('.eu-emg');
const gone = () => waitUntil(() => !dialog());
const locked = () => document.documentElement.style.overflow;
const tiles = () =>
  findAll('.eu-emg-tile').map((tile) => ({
    x: parseFloat((tile as HTMLElement).style.left),
    delay: parseFloat((tile as HTMLElement).style.getPropertyValue('--emg-d')),
    text: tile.textContent.trim(),
  }));

async function renderControlled(state: State) {
  await render(
    <template>
      <button type="button" id="raise" {{on "click" state.raise}}>Raise</button>
      <EvaEmergency
        @open={{state.open}}
        @onOpenChange={{state.change}}
        @onAcknowledge={{state.acknowledge}}
        @code="K4-ALM-0712"
        @message="Cage pressure lost."
      />
    </template>,
  );
}

module('Integration | Component | emergency', function (hooks) {
  setupRenderingTest(hooks);

  test('raising it shows a modal alarm with focus on ACKNOWLEDGE', async function (assert) {
    const state = new State();
    await renderControlled(state);
    assert.dom('.eu-emg', document.body).doesNotExist();

    await click('#raise');

    const alarm = dialog()!;
    assert.true(alarm.matches(':modal'));
    assert.strictEqual(alarm.getAttribute('role'), 'alertdialog');
    const named = (attribute: string) =>
      document
        .getElementById(alarm.getAttribute(attribute)!)!
        .textContent.trim();
    assert.strictEqual(named('aria-labelledby'), 'EMERGENCY');
    assert.strictEqual(named('aria-describedby'), 'Cage pressure lost.');
    assert.strictEqual(find('.eu-emg-code')!.textContent, 'K4-ALM-0712');
    assert.strictEqual(
      document.activeElement!.textContent.trim(),
      'ACKNOWLEDGE',
    );
    assert.strictEqual(locked(), 'hidden');
    assert.true(tiles().length > 10);
    assert.true(tiles().every((tile) => tile.text === 'EMERGENCY'));
    assert.strictEqual(Math.max(...tiles().map((tile) => tile.delay)), 2800);
  });

  test('ACKNOWLEDGE and Escape close it and give focus back', async function (assert) {
    const state = new State();
    await renderControlled(state);

    await click('#raise');
    await click('.eu-emg-ack');
    await gone();
    assert.deepEqual(state.log, ['acknowledge', 'open false']);
    assert.strictEqual(locked(), '');
    assert.strictEqual(document.activeElement, find('#raise'));

    state.log = [];
    await click('#raise');
    await triggerKeyEvent(dialog()!, 'keydown', 'Escape');
    await gone();
    assert.deepEqual(state.log, ['open false']);
    assert.strictEqual(locked(), '');
    assert.strictEqual(document.activeElement, find('#raise'));
  });

  test('when not dismissible only the parent closes it', async function (assert) {
    const state = new State();
    state.open = true;
    await render(
      <template>
        <EvaEmergency
          @open={{state.open}}
          @onOpenChange={{state.change}}
          @dismissible={{false}}
        />
      </template>,
    );
    assert.dom('.eu-emg-ack', document.body).doesNotExist();
    await triggerKeyEvent(dialog()!, 'keydown', 'Escape');
    assert.deepEqual(state.log, []);
    assert.true(dialog()!.open);

    state.open = false;
    await gone();
    assert.strictEqual(locked(), '');
  });

  test('a sweep from the right starts at the right, in the given time', async function (assert) {
    await render(
      <template>
        <EvaEmergency
          @open={{true}}
          @from="right"
          @igniteMs={{800}}
          @label="EVACUATE"
        />
      </template>,
    );
    const all = tiles();
    const first = all.filter((tile) => tile.delay === 0);
    const middle = window.innerWidth / 2;
    assert.notStrictEqual(first.length, 0);
    assert.deepEqual(
      first.filter((tile) => tile.x <= middle),
      [],
    );
    assert.strictEqual(Math.max(...all.map((tile) => tile.delay)), 800);
    assert.true(all.every((tile) => tile.text === 'EVACUATE'));
  });

  test('the trigger raises its own takeover', async function (assert) {
    await render(<template><EvaEmergencyTrigger class="btn" /></template>);
    assert.dom('button.btn').hasText('RAISE EMERGENCY');
    await click('button.btn');
    assert.true(dialog()!.open);
    await click('.eu-emg-ack');
    await gone();
    assert.dom('.eu-emg', document.body).doesNotExist();
  });
});
