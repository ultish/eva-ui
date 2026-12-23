// GitHub Pages has no rewrite rules, so each route of the built demo gets a copy
// of index.html: <route>.html answers /<route> with a 200, and 404.html answers
// everything else. Run by `pnpm build:pages` in demo-app.
import { copyFileSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEMO = fileURLToPath(new URL('../demo-app', import.meta.url));
const DIST = join(DEMO, 'dist');

const galleries = [...readFileSync(join(DEMO, 'app/pages.ts'), 'utf8').matchAll(/route: '([^']+)'/g)].map((m) => m[1]);
const slugs = readdirSync(join(DEMO, 'app/docs/content')).map((f) => f.replace('.json', ''));
// components/index.html is for /components/, a folder of the pages below it
const files = [
  '404.html',
  'components/index.html',
  ...[...galleries, 'components', 'components/getting-started', 'components/class-names', ...slugs.map((s) => `components/${s}`)].map((route) => `${route}.html`),
];

for (const file of files) {
  mkdirSync(dirname(join(DIST, file)), { recursive: true });
  copyFileSync(join(DIST, 'index.html'), join(DIST, file));
}
console.log(`pages: wrote ${files.length} copies of index.html`);
