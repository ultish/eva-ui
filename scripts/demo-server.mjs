// Starts this checkout's demo dev server on a free port, so a browser check
// never talks to a server another checkout is running.
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { holdAwake } from './awake.mjs';

const DEMO = fileURLToPath(new URL('../demo-app', import.meta.url));

const freePort = () =>
  new Promise((resolve, reject) => {
    const probe = createServer().on('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

export async function startDemo() {
  holdAwake();
  const port = await freePort();
  const server = spawn(
    'node_modules/.bin/vite',
    // --bypass-lock: vite otherwise refuses to start while another dev server of
    // this project is running, such as one left up by `pnpm start`.
    [
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '--strictPort',
      '--bypass-lock',
    ],
    // detached: its own process group, so that stopping it also reaches what
    // vite spawns (embroider's `ember build --watch` outlives a lone vite)
    { cwd: DEMO, env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' }, detached: true },
  );
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    try {
      process.kill(-server.pid, 'SIGTERM');
    } catch {
      // the whole group has already exited
    }
  };
  // also covers an exit that skips stop(), such as a passed deadline
  process.on('exit', stop);
  // that group misses the terminal's Ctrl-C, and a signal skips 'exit'
  for (const signal of ['SIGHUP', 'SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      stop();
      // puppeteer's handlers close its browsers; with none, die of the signal
      if (!process.listenerCount(signal)) process.kill(process.pid, signal);
    });
  }
  let log = '';
  await new Promise((resolve, reject) => {
    const fail = (reason) => {
      clearTimeout(timer);
      stop();
      reject(new Error(`demo server ${reason}:\n${log}`));
    };
    const timer = setTimeout(() => fail('did not start'), 60_000);
    const read = (chunk) => {
      log += chunk;
      if (/Local:\s*http/.test(log)) {
        clearTimeout(timer);
        resolve();
      }
    };
    server.stdout.on('data', read);
    server.stderr.on('data', read);
    server.on('exit', () => fail('exited'));
  });
  return {
    url: `http://127.0.0.1:${port}`,
    stop,
    /** A place in what vite has printed, for logSince(). */
    logMark: () => log.length,
    /** The lines vite has printed since that place. */
    logSince: (mark) => log.slice(mark).split('\n').filter((line) => line.trim()),
  };
}
