# demo-app

This README outlines the details of collaborating on this Ember application.
A short introduction of this app could easily go here.

## Prerequisites

You will need the following things properly installed on your computer.

- [Git](https://git-scm.com/)
- [Node.js](https://nodejs.org/)
- [pnpm](https://pnpm.io/)
- [Google Chrome](https://google.com/chrome/)

## Installation

- `git clone <repository-url>` this repository
- `cd demo-app`
- `pnpm install`

## Running / Development

- `pnpm start`
- Visit your app at [http://localhost:4200](http://localhost:4200).
- Visit your tests at [http://localhost:4200/tests](http://localhost:4200/tests).

### Code Generators

Make use of the many generators for code, try `pnpm ember help generate` for more details

### Running Tests

- `pnpm test`

### Linting

- `pnpm lint`
- `pnpm lint:fix`

### Building

- `pnpm vite build --mode development` (development)
- `pnpm build` (production)

### Deploying

The demo is published at <https://ultish.github.io/eva-ui/> by GitHub Pages. `.github/workflows/pages.yml` builds and deploys it on every push to `main`, and on demand from the Actions tab. Pull requests do not deploy. Before the upload it runs `scripts/pages-check.mjs` on the build, so a build that fails the check is not deployed; CI runs the same check on every pull request, in its `Subpath check` job.

Once, in the repository on GitHub: **Settings > Pages > Source: GitHub Actions**. The deployment fails until that is set.

The site is served from a subpath, so the workflow runs `pnpm build:pages` with `EVA_BASE_PATH=/eva-ui/`. Unset, the base path is `/`, which is what `pnpm start`, `pnpm build` and the tests use. `build:pages` also writes `<route>.html` for each route and a `404.html`, because GitHub Pages has no rewrite rules. In app code, link to a file in `public/` with `asset()` from `app/asset.ts`, never with a leading `/`.

To check the subpath build as GitHub Pages would serve it (needs Google Chrome), from the repo root:

```sh
node scripts/pages-check.mjs
```

## Further Reading / Useful Links

- [ember.js](https://emberjs.com/)
- [Vite](https://vite.dev)
- Development Browser Extensions
  - [ember inspector for chrome](https://chrome.google.com/webstore/detail/ember-inspector/bmdblncegkenkacieihfhpjfppoconhi)
  - [ember inspector for firefox](https://addons.mozilla.org/en-US/firefox/addon/ember-inspector/)
