// Keeps a browser check's answer the same on a busy machine as on a quiet one.
// The dev server can reload every page it serves at any time (Vite does after
// optimising a dependency), and what was read across a reload says nothing: the
// guard drops it and runs those checks again. A slow page load is no fault, so
// no navigation has a limit of its own: the script's deadline bounds the run.
// What vite printed since the page was opened goes out with the line that says so.
// Used by popups.mjs, theme-switcher.mjs and a11y.mjs.

const ATTEMPTS = 3;

export function reloadGuard(page, demo) {
  // a session for each document: detaching it rejects whatever it still waits on
  let cdp;
  // set while the checks rely on the document in the tab
  let armed = false;
  // what the attempt under way knows about the pages it has read
  let loaded = false;
  let replaced = false;
  // where vite's log stood when the page in the tab was opened, and when the
  // first page the attempt under way has read was
  let opened = demo.logMark();
  let since;
  /** What vite printed since then: the reason for a reload, if it was vite's. */
  const tell = async (log) => {
    // the browser can see the reload before vite's line has come down the pipe
    await new Promise((resolve) => setTimeout(resolve, 500));
    const lines = demo.logSince(since ?? opened);
    if (!lines.length) log('     vite logged nothing since the page was opened');
    for (const line of lines) log(`     vite: ${line}`);
  };
  const detach = () => cdp?.detach().catch(() => {});
  /**
   * False once the marked document is gone. Not enough by itself: a reload that
   * lands before load() sets the marker puts it on a document goto() never saw.
   */
  const intact = () => page.evaluate(() => window.__checkLoaded === true).catch(() => false);
  page.on('domcontentloaded', () => {
    if (!armed) return;
    replaced = true;
    detach();
  });
  // also covers the reload that setViewport makes for a touch screen
  page.setDefaultNavigationTimeout(0);

  return {
    get cdp() {
      return cdp;
    },

    async load(url, options) {
      // the page this attempt has been reading, before it is navigated away
      if (loaded && !(await intact())) replaced = true;
      armed = false;
      opened = demo.logMark();
      since ??= opened;
      await page.goto(url, { ...options, timeout: 0 });
      // from here on, a new document is not the one goto() saw load
      armed = true;
      await detach();
      cdp = await page.createCDPSession();
      await page.evaluate(() => (window.__checkLoaded = true));
      loaded = true;
    },

    /**
     * A PNG in base64, as page.screenshot() takes it. Not page.screenshot():
     * Chrome never answers a capture that a reload lands on, and puppeteer would
     * hold its screenshot lock for it.
     */
    async screenshot({ clip, fullPage = false } = {}) {
      const { data } = await cdp.send('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: fullPage || !!clip,
        ...(clip && { clip: { ...clip, scale: 1 } }),
      });
      return data;
    },

    /**
     * Runs `checks(record, tries)` until it has read pages that stayed, three
     * times at most. The checks put what they have to say in `record.lines` and
     * their failures in `record.failed`; both are held until the attempt proves
     * to count. Returns the failures. `where` starts with the theme and names the
     * page. A check that carries on from an earlier one's page must load its own
     * when `tries` is past 1.
     */
    async attempt(where, { viewport, log }, checks) {
      for (let tries = 1; ; tries++) {
        const record = { lines: [], failed: [] };
        let error;
        loaded = false;
        replaced = false;
        since = undefined;
        cdp = await page.createCDPSession();
        if (tries > 1) {
          // a check cut short can leave a button or Shift held down
          await page.mouse.reset();
          await page.keyboard.up('Shift');
        }
        // every time: a reload that lands on a screenshot leaves the tab at the window's own size
        await page.setViewport(viewport);
        armed = true;
        await checks(record, tries).catch((e) => (error = e));
        armed = false;
        await detach();
        if (!replaced && (await intact())) {
          for (const line of record.lines) log(line);
          if (error) throw error;
          return record.failed;
        }
        if (tries === ATTEMPTS) {
          const line = `${where}: the page reloaded under all ${tries} attempts${error ? `, last: ${error.message}` : ''}`;
          log(`FAIL ${line}`);
          await tell(log);
          return [line];
        }
        log(`     ${where}: the page reloaded under the check, checking it again`);
        await tell(log);
      }
    },
  };
}
