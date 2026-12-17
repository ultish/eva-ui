import { array, hash } from '@ember/helper';
import {
  click,
  fillIn,
  find,
  findAll,
  render,
  settled,
  triggerKeyEvent,
  waitUntil,
} from '@ember/test-helpers';
import { tracked } from '@glimmer/tracking';
import {
  EvaAlertDialog,
  EvaField,
  EvaInputGroup,
  EvaSegmented,
  EvaToastStack,
  EvaToggleGroup,
} from 'eva-ember';
import { module, test } from 'qunit';
import { setupRenderingTest } from 'demo-app/tests/helpers';

const texts = (selector: string) =>
  findAll(selector).map((el) => el.textContent?.trim());
const attrs = (selector: string, name: string) =>
  findAll(selector).map((el) => el.getAttribute(name));
const focused = () => document.activeElement?.textContent?.trim();
const press = (key: string) =>
  triggerKeyEvent(document.activeElement!, 'keydown', key);

class State {
  @tracked value = 'standby';
  @tracked pressed: string[] = ['amygdala'];
  @tracked text = '418-AAA';
  @tracked open = false;
}

module('Integration | Eva widgets', function (hooks) {
  setupRenderingTest(hooks);

  test('toasts stack newest first, keep three, and dismiss', async function (assert) {
    const toast = this.owner.lookup('service:toast');
    await render(<template><EvaToastStack /></template>);
    assert.dom('.eva-toast-stack').hasAttribute('aria-live', 'polite');

    toast.push({ message: 'one', jp: '冷却完了', variant: 'mint' });
    toast.push({ message: 'two' });
    toast.push({ message: 'three', variant: 'emergency' });
    toast.push({ message: 'four' });
    await settled();
    assert.deepEqual(texts('.eva-toast-msg'), ['four', 'three', 'two']);
    assert.deepEqual(attrs('.eva-toast', 'data-variant'), [
      'amber',
      'emergency',
      'amber',
    ]);

    await click('.eva-toast:nth-child(2) [aria-label="Dismiss notification"]');
    assert.deepEqual(texts('.eva-toast-msg'), ['four', 'two']);
  });

  test('a toast with a duration goes away by itself, others stay', async function (assert) {
    const toast = this.owner.lookup('service:toast');
    await render(<template><EvaToastStack /></template>);
    toast.push({ message: 'stays' });
    toast.push({ message: 'goes', duration: 50 });
    await settled();
    assert.deepEqual(texts('.eva-toast-msg'), ['goes', 'stays']);
    await waitUntil(() => findAll('.eva-toast').length === 1);
    assert.deepEqual(texts('.eva-toast-msg'), ['stays']);
  });

  test('segmented control is one radio group driven by click and arrows', async function (assert) {
    const state = new State();
    const onChange = (value: string) => (state.value = value);
    await render(
      <template>
        <EvaSegmented
          @label="Condition"
          @value={{state.value}}
          @onChange={{onChange}}
          @options={{array
            (hash value="standby" label="STANDBY" tone="mint")
            (hash value="contact" label="CONTACT")
            (hash value="critical" label="CRITICAL" tone="alert")
          }}
        />
      </template>,
    );
    const items = '[role="radiogroup"][aria-label="Condition"] [role="radio"]';
    assert.deepEqual(attrs(items, 'aria-checked'), ['true', 'false', 'false']);
    assert.deepEqual(attrs(items, 'tabindex'), ['0', '-1', '-1']);
    assert.deepEqual(attrs(items, 'data-tone'), ['mint', null, 'alert']);

    await click(findAll(items)[1]!);
    assert.strictEqual(state.value, 'contact');

    (findAll(items)[1] as HTMLElement).focus();
    await press('ArrowRight');
    assert.strictEqual(state.value, 'critical');
    assert.strictEqual(focused(), 'CRITICAL');
    await press('ArrowDown');
    assert.strictEqual(state.value, 'standby', 'wraps');
    await press('ArrowLeft');
    assert.strictEqual(state.value, 'critical', 'wraps backwards');
    assert.deepEqual(attrs(items, 'tabindex'), ['-1', '-1', '0']);
  });

  test('toggle group presses independently; arrows only move focus', async function (assert) {
    const state = new State();
    const onChange = (value: string[]) => (state.pressed = value);
    await render(
      <template>
        <EvaToggleGroup
          @label="Channels"
          @value={{state.pressed}}
          @onChange={{onChange}}
          @options={{array
            (hash value="amygdala" label="Amygdala")
            (hash value="parietal" label="Parietal")
            (hash value="motor" label="Motor")
          }}
        />
      </template>,
    );
    const items = '[role="group"][aria-label="Channels"] button';
    assert.deepEqual(attrs(items, 'aria-pressed'), ['true', 'false', 'false']);
    assert.deepEqual(attrs(items, 'tabindex'), ['0', '-1', '-1']);

    await click(findAll(items)[2]!);
    assert.deepEqual(state.pressed, ['amygdala', 'motor']);
    await click(findAll(items)[0]!);
    assert.deepEqual(state.pressed, ['motor']);

    (findAll(items)[0] as HTMLElement).focus();
    await press('ArrowLeft');
    assert.strictEqual(focused(), 'Motor', 'wraps');
    await press('Home');
    assert.strictEqual(focused(), 'Amygdala');
    await press('End');
    assert.strictEqual(focused(), 'Motor');
    assert.deepEqual(state.pressed, ['motor'], 'moving presses nothing');
    assert.deepEqual(attrs(items, 'tabindex'), ['-1', '-1', '0']);
  });

  test('the field label names its control; CLR empties and refocuses', async function (assert) {
    const state = new State();
    const onInput = (value: string) => (state.text = value);
    await render(
      <template>
        <EvaField @label="Access code" as |field|>
          <EvaInputGroup
            id={{field.id}}
            @value={{state.text}}
            @onInput={{onInput}}
          />
        </EvaField>
      </template>,
    );
    const input = find('input') as HTMLInputElement;
    assert.strictEqual(input.labels?.[0]?.textContent?.trim(), 'Access code');
    assert.dom(input).hasValue('418-AAA');

    await click('.eva-input-clear');
    assert.strictEqual(state.text, '');
    assert.dom(input).hasValue('');
    assert.strictEqual(document.activeElement, input);
    assert.dom('.eva-input-clear').doesNotExist('nothing left to clear');

    await fillIn(input, 'abc');
    assert.strictEqual(state.text, 'abc');
    assert.dom('.eva-input-clear').hasText('CLR');
  });

  test('alert dialog opens modally on the safe choice and reports the answer', async function (assert) {
    const state = new State();
    const answers: boolean[] = [];
    const onClose = (confirmed: boolean) => {
      answers.push(confirmed);
      state.open = false;
    };
    await render(
      <template>
        <EvaAlertDialog
          @open={{state.open}}
          @title="Sever cable?"
          @cancel="Abort"
          @confirm="Sever"
          @onClose={{onClose}}
        >Battery reserve only.</EvaAlertDialog>
      </template>,
    );
    const dialog = find('dialog') as HTMLDialogElement;
    const buttons = () => findAll('dialog button') as HTMLButtonElement[];
    assert.false(dialog.open);
    assert.dom(dialog).hasAttribute('role', 'alertdialog');
    const named = (name: string) =>
      document.getElementById(dialog.getAttribute(name)!)!.textContent?.trim();
    assert.strictEqual(named('aria-labelledby'), 'Sever cable?');
    assert.strictEqual(named('aria-describedby'), 'Battery reserve only.');

    state.open = true;
    await settled();
    assert.true(dialog.matches(':modal'));
    assert.strictEqual(focused(), 'Abort');

    buttons()[1]!.click();
    await waitUntil(() => answers.length === 1);
    state.open = true;
    await settled();
    buttons()[0]!.click();
    await waitUntil(() => answers.length === 2);
    state.open = true;
    await settled();
    // what Escape does to a modal dialog
    dialog.requestClose();
    await waitUntil(() => answers.length === 3);
    assert.deepEqual(answers, [true, false, false]);
    assert.false(dialog.open);
  });

  test('a disabled or read-only input group offers no way to clear its value', async function (assert) {
    class Value {
      @tracked text = 'TOKYO-3';
      @tracked disabled = false;
      @tracked readonly = false;
      set = (value: string) => (this.text = value);
    }
    const value = new Value();
    await render(
      <template>
        <EvaInputGroup
          @value={{value.text}}
          @onInput={{value.set}}
          disabled={{value.disabled}}
          readonly={{value.readonly}}
        />
      </template>,
    );
    const root = document.documentElement;
    for (const theme of ['eva-original', 'eva-modern', 'eva-mono']) {
      root.dataset['theme'] = theme;
      for (const state of ['disabled', 'readonly'] as const) {
        value[state] = true;
        await settled();
        assert.dom('.eva-input-clear').isNotVisible(`${theme} ${state}`);
        // even a scripted click must not clear it
        document.querySelector<HTMLElement>('.eva-input-clear')?.click();
        assert.strictEqual(value.text, 'TOKYO-3', `${theme} ${state}`);
        value[state] = false;
        await settled();
      }
      assert.dom('.eva-input-clear').isVisible(`${theme} editable`);
    }
    await click('.eva-input-clear');
    assert.strictEqual(value.text, '');
    delete root.dataset['theme'];
  });
});
