// Follows getting started (demo-app/app/docs/getting-started.json) in a new
// Ember app outside the workspace, with locally packed packages, then builds it,
// type-checks it and renders it. Needs the npm registry and Google Chrome.
//   node scripts/fresh-app.mjs [--keep <empty dir>]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const PACKAGES = ['eva-daisyui', 'eva-ember', 'eva-ember-topo', 'eva-ember-flow', 'eva-ember-post'];
const flag = process.argv.indexOf('--keep');
const work = flag > 0 ? resolve(process.argv[flag + 1]) : mkdtempSync(join(tmpdir(), 'eva-fresh-'));
const run = (command, args, cwd) => {
  console.log(`$ ${command} ${args.join(' ')}`);
  execFileSync(command, args, { cwd, stdio: 'inherit' });
};
const guide = JSON.parse(readFileSync('demo-app/app/docs/getting-started.json', 'utf8'));
const step = (file) => guide.steps.find((s) => s.file === file).code;

mkdirSync(join(work, 'tarballs'), { recursive: true });
for (const name of PACKAGES) run('pnpm', ['pack', '--pack-destination', join(work, 'tarballs')], join('packages', name));
run('pnpm', ['dlx', 'ember-cli@6.12', 'new', 'fresh-app', '--pnpm', '--typescript', '--strict', '--skip-git'], work);
const app = join(work, 'fresh-app');
const edit = (file, change) => writeFileSync(join(app, file), change(readFileSync(join(app, file), 'utf8')));

// steps 1 to 6, as the page gives them
run('pnpm', ['add', ...readdirSync(join(work, 'tarballs')).map((f) => join(work, 'tarballs', f))], app);
run('pnpm', ['add', '-D', 'tailwindcss', '@tailwindcss/vite', 'daisyui'], app);
for (const file of ['vite.config.mjs', 'app/styles/app.css', 'app/templates/application.gts'])
  writeFileSync(join(app, file), step(file) + '\n');
edit('app/app.ts', (text) => `import './styles/app.css';\n${text}`);
edit('index.html', (text) =>
  text.replace(/\s*<link[^>]*virtual\/app\.css">/, '').replace('<html>', '<html data-theme="eva-original">'),
);

run('pnpm', ['build'], app);
run('pnpm', ['lint:types'], app);

const DIST = join(app, 'dist');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  let file = join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!existsSync(file) || statSync(file).isDirectory()) file = join(DIST, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
});
let state;
const external = [];
try {
  const page = await browser.newPage();
  page.on('request', (r) => r.url().startsWith(base) || r.url().startsWith('data:') || external.push(r.url()));
  await page.goto(base, { waitUntil: 'networkidle0' });
  state = await page.evaluate(async () => {
    await document.fonts.ready;
    const style = (s) => document.querySelector(s) && getComputedStyle(document.querySelector(s));
    return {
      meter: document.querySelector('main')?.textContent.includes('CPU LOAD') ?? false,
      primary: style('.btn-primary')?.backgroundColor,
      token: getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim(),
      fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family),
      button: style('.btn-primary')?.fontFamily,
    };
  });
  await page.screenshot({ path: join(process.env.YAGURA_EVIDENCE ?? work, 'fresh-app.png') });
} finally {
  await browser.close();
  server.close();
}
console.log(JSON.stringify(state), 'external requests:', external.length);
const ok = state.meter && state.token && state.primary !== 'rgba(0, 0, 0, 0)' && state.fonts.length > 0 && external.length === 0;
if (flag < 0) rmSync(work, { recursive: true, force: true });
if (!ok) process.exit(1);
console.log(`fresh-app: ok${flag > 0 ? ` (kept in ${app})` : ''}`);
