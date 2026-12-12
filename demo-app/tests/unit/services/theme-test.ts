import type { ThemeService } from 'eva-ember';
import { module, test } from 'qunit';
import { setupTest } from 'demo-app/tests/helpers';

const attribute = () => document.documentElement.dataset['theme'];

module('Unit | Service | theme', function (hooks) {
  setupTest(hooks);

  const clear = () => {
    localStorage.removeItem('eva-theme');
    delete document.documentElement.dataset['theme'];
  };
  hooks.beforeEach(clear);
  hooks.afterEach(clear);

  test('with nothing stored it sets eva-original', function (assert) {
    const service = this.owner.lookup('service:theme') as ThemeService;
    assert.strictEqual(service.current, 'eva-original');
    assert.strictEqual(attribute(), 'eva-original');
    assert.strictEqual(localStorage.getItem('eva-theme'), null);
  });

  test('a stored value that is not a theme is ignored', function (assert) {
    localStorage.setItem('eva-theme', 'amber');
    const service = this.owner.lookup('service:theme') as ThemeService;
    assert.strictEqual(service.current, 'eva-original');
    assert.strictEqual(attribute(), 'eva-original');
  });

  test('a selected theme is applied and survives a reload', function (assert) {
    const service = this.owner.lookup('service:theme') as ThemeService;
    service.select('eva-mono');
    assert.strictEqual(service.current, 'eva-mono');
    assert.strictEqual(attribute(), 'eva-mono');

    // A reload is a new instance that only has what was persisted.
    delete document.documentElement.dataset['theme'];
    const reloaded = this.owner
      .factoryFor('service:theme')!
      .create() as ThemeService;
    assert.strictEqual(reloaded.current, 'eva-mono');
    assert.strictEqual(attribute(), 'eva-mono');
  });
});
