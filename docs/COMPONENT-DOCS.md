# Component pages

Each documented component has a page at `/components/<slug>` and a markdown file, both made from the same sources. Add one like this.

## Add a page

1. **Prose:** `demo-app/app/docs/content/<slug>.json`. Copy `button.json` (CSS classes), `meter.json` (component) or `toast.json` (component and service).
   - `slug` is the gallery specimen's `data-component` name. `specimens` lists the gallery specimens the page covers.
   - `package` is the package that owns the component and ships its markdown.
   - `sources` lists files under that package's `src/`. Every name `index.ts` exports from them is documented. A CSS-only component has `[]` and a `css` object (classes, markup, attributes, variables).
   - Backticks in prose become code.
   - `install` must include the theme step (`<html data-theme="eva-original">`) on every page: the colour tokens exist only under a theme.
2. **Examples:** `demo-app/app/docs/examples/<slug>-<name>.gts`, one module each, default-exporting what to render. The page shows this file's text, so write it as a user would copy it. Import from the package name.
3. **API:** nothing to type. It is read from the TypeScript. Put a doc comment on every argument, block, the `Element`, each exported type and its members, and each public service member. Write a default as an `@default` tag.
4. A package that gets its first page needs `"docs"` in its `package.json` `files`.
5. Run `pnpm docs:write` and commit what it writes: `demo-app/app/docs/generated.json` and `packages/<pkg>/docs/<slug>.md`.
6. Add the slug to `PAGES` in `scripts/component-docs.mjs` and to the list in `demo-app/tests/acceptance/docs-test.ts`, and its markdown file to the theme step test in `scripts/docs.test.mjs`.

The gallery link appears by itself when the specimen's name has a page.

## Check

`pnpm check:docs` fails on a missing description or stale output, and lists the public components that have no page yet. CI runs it. `demo-app`'s `build`, `start` and `test` scripts write `llms.txt` and `docs/*.md` into `demo-app/public` (not committed), so the site serves them.
