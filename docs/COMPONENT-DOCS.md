# Component pages

Each documented component has a page at `/components/<slug>` and a markdown file, both made from the same sources. Add one like this.

## Layout

The docs area is under `/components`, reached from **Docs** in the main navigation. `app/templates/docs.gts` holds the sidebar (`components/docs-nav.gts`: filter, grouped list, current page marked; behind a picker button below the `lg` breakpoint) beside the page. The route is named `docs`, because Ember reserves `templates/components/`; the URL is not `/docs`, which is the folder of the markdown files.

A page (`components/doc-page.gts`) has two parts:

1. **Preview**: one live example at a time, tabs to switch when there are several, and Preview / Code tabs with copy.
2. **How to use**: When to use it, Install and setup, Import, Basic usage, API, Accessibility and keyboard, Themes, Related, with "On this page" links (`/components/<slug>#api`). It holds text and code only, never a live example.

Nothing in the content files is new for this layout:

- **Sidebar group:** the gallery page that shows the page's specimen (`app/pages.ts`). A page no gallery shows is under Foundations.
- **Import:** the examples' `import` statements from packages other than Ember's.
- **Basic usage:** the source of the first example, so put the plainest one first.

The index at `/components` searches titles, specimen names and exported names. Getting started (`/components/getting-started`, `docs/getting-started.md`) is written in `demo-app/app/docs/getting-started.json`; `node scripts/fresh-app.mjs` follows it in a new app.

Eva class names (`/components/class-names`, `docs/class-names.md`) lists what `eva-daisyui` adds beyond daisyUI. Its lists are `demo-app/app/docs/class-names.json`, its copyable CSS is `port-classes.css` beside it, and `scripts/class-names-data.mjs` fills in the variables each class reads. After adding or removing a class in `packages/eva-daisyui/src`, list it or remove it there: `pnpm check:docs` names what is missing. A description comes from a component page's `css.classes` (`from`) where there is one.

## Add a page

1. **Prose:** `demo-app/app/docs/content/<slug>.json`. Copy `button.json` (CSS classes), `meter.json` (component) or `toast.json` (component and service).
   - `slug` is a gallery specimen's `data-component` name. `specimens` lists the gallery specimens the page covers; each of them links to it.
   - The sidebar groups a page by the gallery that shows its specimen. A page with no specimen names its group in `group` (`sync-model.json`), or lands under Foundations.
   - `package` is the package that owns the component and ships its markdown.
   - `sources` lists files under that package's `src/`. Every name `index.ts` exports from them is documented. A CSS-only component has `[]` and a `css` object (classes, markup, attributes, variables).
   - Backticks in prose become code.
   - `install` must include the theme step (`<html data-theme="eva-original">`) on every page: the colour tokens exist only under a theme.
2. **Examples:** `demo-app/app/docs/examples/<slug>-<name>.gts`, one module each, default-exporting what to render. The page shows this file's text, so write it as a user would copy it. Import from the package name.
3. **API:** nothing to type. It is read from the TypeScript. Put a doc comment on every argument, block, the `Element`, each exported type and its members, and each public service member. Write a default as an `@default` tag, and any other `@name` in backticks: TypeScript reads a bare one as a JSDoc tag and ends the description there. Spell out a union's values in its type or its description.
4. A package that gets its first page needs `"docs"` in its `package.json` `files`.
5. Run `pnpm docs:write` and commit what it writes: `demo-app/app/docs/generated.json`, `specimens.json` beside it and `packages/<pkg>/docs/<slug>.md`.
6. `scripts/component-docs.mjs` finds the pages of the Actions, Forms, Feedback, Data and Navigation galleries by itself. A page reached some other way is added there.

The gallery link appears by itself on every specimen a page lists.

## Check

`pnpm check:docs` fails on a missing description, one cut off by a bare `@name`, a type that comes out as `any`, stale output, or anything public with no page: each component, service and modifier a package index exports, and each gallery specimen. CI runs it. `demo-app`'s `build`, `start` and `test` scripts write `llms.txt` and `docs/*.md` into `demo-app/public` (not committed), so the site serves them.
