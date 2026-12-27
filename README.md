# eva-ui

[EVA-UI](https://www.ff.bio/ui/evangelion), the Evangelion component library for React, ported to Ember, Tailwind CSS v4 and daisyUI v5. It has three themes: Original, Modern and Mono.

- [Demo and docs](https://ultish.github.io/eva-ui/): every component in all three themes
- [Getting started](packages/eva-daisyui/docs/getting-started.md): install, CSS imports, fonts and themes

## Original source

The design and the React components this repo is ported from are EVA-UI's, released under the MIT License.

- Site: <https://www.ff.bio/ui/evangelion>
- Component pages: `https://www.ff.bio/ui/evangelion/components/<name>`, for example [Logic Flow](https://www.ff.bio/ui/evangelion/components/flow)
- Source: the site's shadcn registry, for example [`eva-flow.json`](https://www.ff.bio/r/eva-flow.json)

`reference/evangelion-react/` holds a read-only copy of the React source, used to check the port.

## Packages

| Package | Contents |
|---|---|
| [`eva-daisyui`](packages/eva-daisyui/README.md) | The three themes for daisyUI. CSS only, usable without Ember |
| [`eva-ember`](packages/eva-ember/README.md) | Alarms, instruments, charts, form helpers and the theme service |
| [`eva-ember-flow`](packages/eva-ember-flow/README.md) | Logic Flow, a pannable and zoomable graph |
| [`eva-ember-topo`](packages/eva-ember-topo/README.md) | System Map and Topo Map |
| [`eva-ember-post`](packages/eva-ember-post/README.md) | Optional WebGPU bloom, grain and vignette |

Each README shows how to install its package from npm.

## Development

Needs Node.js 20.19 or later and pnpm.

```sh
pnpm install
cd demo-app && pnpm start
```

The demo runs at <http://localhost:4200>. [`PLAN.md`](PLAN.md) is the task list, and [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md) covers the tokens and styling rules.

### Releasing

All five packages share one version. Set it in each `packages/*/package.json`, merge to `main`, then push a matching tag from `main`:

```sh
git tag vX.Y.Z && git push origin vX.Y.Z
```

[`release.yml`](.github/workflows/release.yml) checks the packages and publishes them to npm.

## License

MIT. Each package includes a `LICENSE` file. The copyright in EVA-UI remains with its author.
