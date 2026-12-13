// Bounds a browser script: prints each step before it starts, and if the whole
// run outlives the deadline, names the step it was in and exits 1. The browser is
// killed here; the demo server is killed by demo-server.mjs as the process exits.
export function deadline(script, seconds) {
  let current = 'starting';
  let browser;
  const timer = setTimeout(() => {
    console.error(
      `${script}: deadline of ${seconds}s passed during step: ${current}`,
    );
    // Not browser.close(): a hung browser may never answer it.
    browser?.process()?.kill('SIGKILL');
    process.exit(1);
  }, seconds * 1000);
  return {
    step(label) {
      current = label;
      console.log(`step: ${label}`);
    },
    watch(launched) {
      browser = launched;
    },
    done() {
      clearTimeout(timer);
    },
  };
}
