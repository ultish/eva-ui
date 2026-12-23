'use strict';

if (typeof module !== 'undefined') {
  module.exports = {
    // EVA_TEST_FILTER: a QUnit filter, set by prove.sh to run some modules only
    test_page:
      'tests/index.html?hidepassed' +
      (process.env.EVA_TEST_FILTER
        ? `&filter=${encodeURIComponent(process.env.EVA_TEST_FILTER)}`
        : ''),
    cwd: 'dist',
    disable_watching: true,
    launch_in_ci: ['Chrome'],
    launch_in_dev: ['Chrome'],
    browser_start_timeout: 120,
    browser_args: {
      Chrome: {
        ci: [
          // --no-sandbox is needed when running Chrome inside a container
          process.env.CI ? '--no-sandbox' : null,
          '--headless',
          '--disable-dev-shm-usage',
          // without a GPU (a CI runner) WebGL needs SwiftShader, which Chrome
          // only hands out on request
          '--enable-unsafe-swiftshader',
          '--mute-audio',
          '--remote-debugging-port=0',
          '--window-size=1440,900',
        ].filter(Boolean),
      },
    },
  };
}
