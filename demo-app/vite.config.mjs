import { defineConfig } from 'vite';
import { extensions, classicEmberSupport, ember } from '@embroider/vite';
import { babel } from '@rollup/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import basePath from './config/base-path.cjs';
import { unchangedDist } from './config/unchanged-dist.mjs';

export default defineConfig({
  base: basePath,
  plugins: [
    tailwindcss(),
    classicEmberSupport(),
    ember(),
    // extra plugins here
    unchangedDist(),
    babel({
      babelHelpers: 'runtime',
      extensions,
    }),
  ],
});
