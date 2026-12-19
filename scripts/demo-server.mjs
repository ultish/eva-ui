// Serves this checkout's demo on a free port, so a browser check
// never talks to a server another checkout is running.
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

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
  const port = await freePort();
  const preview = process.env.EVA_DEMO_PREVIEW === '1';
  const server = spawn(
    'node_modules/.bin/vite',
    // --bypass-lock: vite otherwise refuses to start while another dev server of
    // this project is running, such as one left up by `pnpm start`.
    [
      ...(preview ? ['preview'] : ['--bypass-lock']),
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '--strictPort',
    ],
    { cwd: DEMO, env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' } },
  );
  // also covers an exit that skips stop(), such as a passed deadline
  process.on('exit', () => server.kill());
  let log = '';
  await new Promise((resolve, reject) => {
    const fail = (reason) => {
      clearTimeout(timer);
      server.kill();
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
  return { url: `http://127.0.0.1:${port}`, stop: () => server.kill() };
}
