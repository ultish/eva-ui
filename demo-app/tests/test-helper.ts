import '@warp-drive/ember/install';
import Application from 'demo-app/app';
import config from 'demo-app/config/environment';
import * as QUnit from 'qunit';
import { setApplication } from '@ember/test-helpers';
import { setup } from 'qunit-dom';
import { start as qunitStart, setupEmberOnerrorValidation } from 'ember-qunit';

export function start() {
  // The test build runs in development mode, so keep the app under test from
  // booting itself or writing to the address bar.
  config.locationType = 'none';
  setApplication(
    Application.create({
      ...config.APP,
      autoboot: false,
      rootElement: '#ember-testing',
    }),
  );

  setup(QUnit.assert);
  setupEmberOnerrorValidation();

  qunitStart();
}
