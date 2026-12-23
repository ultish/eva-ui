# Component pages

Each documented component has a page at `/components/<slug>` and a markdown file, both made from the same sources. Add one like this.

## Add a page

1. **Prose:** `demo-app/app/docs/content/<slug>.json`. Copy `button.json` (CSS classes), `meter.json` (component) or `toast.json` (component and service).
   - `slug` is a gallery specimen's `data-component` name. `specimens` lists the gallery specimens the page covers; each of them links to it.
   - `package` is the package that owns the component and ships its markdown.
   - `sources` lists files under that package's `src/`. Every name `index.ts` exports from them is documented. A CSS-only component has `[]` and a `css` object (classes, markup, attributes, variables).
   - Backticks in prose become code.
   - `install` must include the theme step (`<html data-theme="eva-original">`) on every page: the colour tokens exist only under a theme.
2. **Examples:** `demo-app/app/docs/examples/<slug>-<name>.gts`, one module each, default-exporting what to render. The page shows this file's text, so write it as a user would copy it. Import from the package name.
3. **API:** nothing to type. It is read from the TypeScript. Put a doc comment on every argument, block, the `Element`, each exported type and its members, and each public service member. Write a default as an `@default` tag.
4. A package that gets its first page needs `"docs"` in its `package.json` `files`.
5. Run `pnpm docs:write` and commit what it writes: `demo-app/app/docs/generated.json` and `packages/<pkg>/docs/<slug>.md`.
6. `scripts/component-docs.mjs` finds the pages of the Actions, Forms, Feedback, Data and Navigation galleries by itself. A page reached some other way is added there.

The gallery link appears by itself on every specimen a page lists.

## Check

`pnpm check:docs` fails on a missing description or stale output, and lists the public components that have no page yet. CI runs it. `demo-app`'s `build`, `start` and `test` scripts write `llms.txt` and `docs/*.md` into `demo-app/public` (not committed), so the site serves them.
