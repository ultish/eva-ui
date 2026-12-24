// A display that sleeps mid-run stops headless Chrome drawing, and the browser
// checks fail. startDemo() and the scripts that serve their own page call this.
import { spawn } from 'node:child_process';

let holding = false;

/** Holds the macOS display awake until this process ends, however it ends. */
export function holdAwake() {
  if (holding) return;
  holding = true;
  // -w: caffeinate watches this process and ends with it. No pipe is shared and
  // nothing waits for it. Where there is no caffeinate, the error is ignored.
  spawn('caffeinate', ['-d', '-w', String(process.pid)], { stdio: 'ignore' })
    .on('error', () => {})
    .unref();
}
