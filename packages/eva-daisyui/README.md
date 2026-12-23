# eva-daisyui

The Evangelion (EVA-UI) look for daisyUI v5, as three themes: `eva-original`, `eva-modern` and `eva-mono`. CSS only, no JavaScript. Use it in any Tailwind CSS v4 app; the `eva-ember*` packages are styled by it.

## Install

Not published to a registry yet. Build a tarball in a checkout of this repo, then add it to your app:

```sh
pnpm install
cd packages/eva-daisyui && pnpm pack --pack-destination /tmp
cd /path/to/your-app && pnpm add /tmp/eva-daisyui-0.0.1.tgz
```

## Setup

Needs Tailwind CSS v4 and daisyUI v5 (peer dependencies). Import after both, so Eva's overrides sort after daisyUI's layers:

```css
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";
```

Then set the theme on `<html>` (or any container):

```html
<html data-theme="eva-original">
```

The fonts come from `@fontsource` packages and your build bundles them, so nothing loads from a CDN. Shippori Mincho's kanji is most of their weight.

The import includes skins for `choices-ember`, `floating-ember`, `milkdown-ember` and `glide-data-grid-ember`. They match nothing when the addon is absent. If you use one, load its own CSS in `layer(components)`.

`docs/` in this package has one markdown file per documented component. The list is partial so far.

MIT. A port of EVA-UI; see `LICENSE`.
