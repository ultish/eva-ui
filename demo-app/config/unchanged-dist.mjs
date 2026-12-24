import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const ADDON_DIST = /\/packages\/[^/]+\/dist\//;
const hash = (text) => createHash('sha1').update(text).digest('hex');

/**
 * Building the addons again (install, start, build, test, lint:types) rewrites
 * every file of packages/*\/dist, mostly with the content it already had. Vite
 * goes by the write and reloads every open page. This drops the update for a
 * file whose content is what the server last read.
 */
export function unchangedDist() {
  const seen = new Map();
  return {
    name: 'eva-unchanged-dist',
    apply: 'serve',
    async transform(_code, id) {
      const file = id.split('?')[0];
      // the file on disk: `_code` may already be another plugin's output
      if (ADDON_DIST.test(file) && !seen.has(file)) {
        const source = await readFile(file, 'utf8').catch(() => undefined);
        if (source !== undefined) seen.set(file, hash(source));
      }
    },
    async hotUpdate({ type, file, read }) {
      if (type !== 'update' || !seen.has(file)) return;
      const now = hash(await read());
      if (now === seen.get(file)) return [];
      seen.set(file, now);
    },
  };
}
