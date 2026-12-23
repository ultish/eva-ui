# eva-ui verification map

Read `../SKILL.md` first, then the page for what you changed.

| page | covers |
|---|---|
| [eva-ui.md](eva-ui.md) | the whole repo from a fresh checkout |
| [ci.md](ci.md) | the GitHub workflow: its steps pass, and each fails when its check does; the subpath check job; a busy or hung test page |
| [compare-with-live.md](compare-with-live.md) | local style oracle, then the manual live-page comparison |
| [popups-and-keyboard.md](popups-and-keyboard.md) | modal, dropdown, tooltip, select, popover, alert dialog, toast, segmented control, toggle group, input clear, Topo Map fullscreen dialog and region controls, Markdown editor Tab, keyboard use, theme switcher focus ring, Tab through every page, reduced motion |
| [packages.md](packages.md) | what `pnpm pack` puts in each of the five packages (README, licence, metadata, examples), and the demo build's sizes |
| [pages.md](pages.md) | the GitHub Pages build under `/eva-ui/`: deep links, 404 page, Topo Map images, markdown links, llms.txt |
| [post-layer.md](post-layer.md) | the WebGPU bloom, grain and vignette, its switch, and the page without WebGPU |
| [component-docs.md](component-docs.md) | the per-component detail pages, their copy buttons, the generated markdown and llms.txt, and the docs check |
| [docs-nav.md](docs-nav.md) | the Index, Getting started and Eva class names entries, their current-page mark and focus ring, and the calls to action on the docs landing and Overview pages |
| [docs-width.md](docs-width.md) | the widths of the docs landing, Getting started and Eva class names pages: full-width blocks, the paragraph maximum, the index columns, no sideways overflow |
| [class-names.md](class-names.md) | the Eva class names page, the CSS block it shows (standard and Eva themes), and the check that keeps the list in step with the CSS |
| [logic-flow.md](logic-flow.md) | standalone Ember tests for sample geometry, breach updates and camera controls; the Instruments gallery tests; motion in the built demo |
| [logic-flow-interaction.md](logic-flow-interaction.md) | Logic Flow drag, selection, delete, keyboard, Space and zoom limits, by mouse and touch |

Rules for every page:

- Use all three themes. Modern and Mono differ from Original in structure, not only colour.
- Start your own server on a free port; never reuse or stop one you did not start.
- Proof goes outside the checkout.
- `pnpm check:styles` and `prove.sh` do not fetch `www.ff.bio`. A manual live comparison you could not drive (no network to `www.ff.bio`) is unverified.
