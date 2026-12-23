# Post layer (bloom, grain, vignette)

`eva-ember-post` draws Eva's WebGPU post layer over the Modern and Mono themes, never over Original. The "Post FX" switch in the demo header turns it off.

## Sub-features

- `effects` bloom, grain and vignette change the pixels of `/instruments` in Modern and Mono; Mono has no halation (`data-halation="off"`).
- `sources` the Topo Map (canvas and header badge) and the native `<progress>` fill on `/feedback` glow in Modern and Mono, with and without reduced motion.
- `takeover` the layer lifts into a full-viewport Emergency and comes back.
- `switch` the header switch, the `P` key and `?post=0` turn it off; it comes back.
- `no-webgpu` without `navigator.gpu`, or without an adapter, the gallery renders with no layer and no console errors.

## How to get to it (user POV)

- Open `/instruments?theme=eva-modern` (`SKILL.md`, Launch) and use the "Post FX" switch in the header.

## Driving it with post.mjs

Preconditions: Chrome with WebGPU (headless Chrome on macOS has it). No server needs to be running; no network.

```sh
node scripts/post.mjs --out "${YAGURA_EVIDENCE:-$(mktemp -d)}"
```

The `glows` lines measure the share of pixels the bloom pass lights inside the part (`progress` lines: filled part / past the value).
Expect a `step: …` line before each step, only `ok` lines for the checks, the output directory, then `post: ok`, and exit status 0. It writes `<theme>-{on,off}.png`. A quiet run takes about a minute and a half. A page load has no limit of its own; the whole run stops at `--deadline <seconds>` (default 400) with `post: deadline of <n>s passed during step: <step>`.
On a machine whose Chrome has no WebGPU adapter it fails at `WebGPU adapter`: report the effects as unverified there.

## Gotchas

- `pnpm screenshots`, `scripts/progress.mjs` and `scripts/controls.mjs` open the demo with `?post=0`, as they do the live page: bloom and grain would change the pixels they compare.
- Look at the screenshots: a pixel count shows the layer draws, not that it looks like the live one (live: `https://www.ff.bio/ui/evangelion/components/countdown?theme=modern`).
