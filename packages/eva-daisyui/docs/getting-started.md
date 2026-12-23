# Getting started

Install the packages in an Ember app, import the CSS and fonts, choose a theme and work offline.

## 1. Pack and install the packages

Nothing is published to a registry yet. In a checkout of eva-ui, build a tarball of each package you want. `eva-daisyui` is the CSS; `eva-ember` has most components. `eva-ember-topo` (System Map, Topo Map), `eva-ember-flow` (Logic Flow) and `eva-ember-post` (post layer) are optional.

```
# in the eva-ui checkout
pnpm install
for p in eva-daisyui eva-ember eva-ember-topo eva-ember-flow eva-ember-post; do
  (cd packages/$p && pnpm pack --pack-destination /tmp/eva)
done

# in your Ember app (Vite, Ember 6 or later)
pnpm add /tmp/eva/eva-*.tgz
pnpm add -D tailwindcss @tailwindcss/vite daisyui
```

## 2. Add Tailwind to Vite

Add the plugin to `vite.config.mjs`, keeping the plugins the app already has.

```
import { defineConfig } from 'vite';
import { extensions, classicEmberSupport, ember } from '@embroider/vite';
import { babel } from '@rollup/plugin-babel';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    tailwindcss(),
    classicEmberSupport(),
    ember(),
    babel({ babelHelpers: 'runtime', extensions }),
  ],
});
```

## 3. CSS imports

Order matters: Tailwind, then daisyUI, then `eva-daisyui`. Tailwind does not scan `node_modules`, so add one `@source` for each Ember package you installed, relative to this file.

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";

@source "../../node_modules/eva-ember/dist";
@source "../../node_modules/eva-ember-topo/dist";
@source "../../node_modules/eva-ember-flow/dist";
@source "../../node_modules/eva-ember-post/dist";
```

## 4. Load the stylesheet through Vite

Import the CSS from `app/app.ts` so that Vite and Tailwind compile it, and delete the `<link href="/@embroider/virtual/app.css">` line from `index.html`, which would serve it uncompiled. Add this line at the top of `app/app.ts`:

```
import './styles/app.css';
```

## Fonts

`eva-daisyui` imports its fonts from `@fontsource` packages, which are its dependencies. Your build copies the files into `dist`, so there is nothing to link and no font host. Do not add a `<link>` to a font service. Shippori Mincho's kanji is most of their weight.

```
/* already included by @import "eva-daisyui" */
@import "eva-daisyui/fonts.css";
```

## 5. Choose a theme

There are three: `eva-original`, `eva-modern` and `eva-mono`. Set one on `<html>` in `index.html`; without it the Eva colours are not defined. A container can carry its own `data-theme`.

```
<html data-theme="eva-original">
```

## Switching themes at run time

The `theme` service of `eva-ember` sets the attribute, remembers the choice and reads `?theme=`. Inject it in the application controller or a template's class and declare the query param. See the theme service page.

```
// app/controllers/application.ts
import Controller from '@ember/controller';
import { tracked } from '@glimmer/tracking';

export default class ApplicationController extends Controller {
  queryParams = ['theme'];

  @tracked theme: string | null = null;
}

// in your application template's class
@service declare theme: ThemeService;
// then this.theme.select('eva-mono')
```

## 6. Use a component

Import from the package name in a `.gts` template. daisyUI classes (`btn`, `card`, `input`) take the Eva look by themselves.

```
import { EvaMeter } from 'eva-ember';

<template>
  <main class="space-y-4 p-6">
    <h1 class="text-xl uppercase">Sync</h1>
    <EvaMeter @label="CPU LOAD" @value={{64}} />
    <button type="button" class="btn btn-primary">Engage</button>
  </main>
</template>
```

## Offline use

Every dependency comes from npm and is bundled; nothing loads from a CDN or another host at run time. For an air-gapped build, fill the pnpm store (or a private registry) on a connected machine, copy it with the tarballs, and run `pnpm install --offline`. The one thing you may have to supply is Topo Map's image assets: it has no default tile URL, so geo, tiles and heightmap surfaces need files your app serves.

```
pnpm install --offline
pnpm build   # dist/ needs no network
```
