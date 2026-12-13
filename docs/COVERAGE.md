# Coverage: daisyUI components and Eva components

Status snapshot as of 2026-12-13; the task list is `../PLAN.md`, which is the source of truth for what is left. "Verified" means seen in the demo pages in the browser; it does **not** mean pixel-compared with the live Eva page unless stated.

Legend: **O/M/Mo** = Original / Modern / Mono. ✅ done and seen · 🟡 styled in CSS, not yet seen in the demo · ⬜ not started · — not applicable.

## A. daisyUI v5 components (60 files in `daisyui/components`)

| daisyUI | Eva counterpart | Status | Notes |
|---|---|---|---|
| btn (+ join) | Button, Toggle Group (as join) | ✅ O M Mo | O/M compared with live Eva pages; join demoed with a pressed button |
| badge | Badge | ✅ O M Mo | Eva names `badge-nominal`, `badge-emergency`, `badge-monolith` alias success, error, neutral |
| card | Card | ✅ O M Mo | base card and the episode / monolith / chamber variants (`.eva-card-*`) compared with live Eva |
| alert | Alert | ✅ O M Mo | compared with live Eva; hazard-stripe emergency (Modern/Mono 1px hatch), kanji + title head |
| input, textarea | Input, Textarea | ✅ O M Mo | clear-button group ⬜ |
| select | Select | ✅ O M Mo | open list styled (customizable select), O/M compared with live Eva; kanji column ⬜; Choices addon ✅ (`integrations/choices.css`) |
| file-input | — | ✅ O M Mo | field rule plus styled button (D7) |
| checkbox, radio | Checkbox, Radio Group | ✅ O M Mo | O compared with live Eva |
| toggle | Switch | ✅ O M Mo | |
| range | Slider | ✅ O M Mo | needs `range-fill` modifier for the fill |
| progress | Progress | ✅ O M Mo | |
| tab | Tabs | ✅ O M Mo | compared with live Eva; `.eva-tabs` panel |
| table | Table | ✅ O M Mo | compared with live Eva |
| tooltip | Tooltip | ✅ O M Mo | compared with live Eva; hover exercised by `scripts/popups.mjs`; floating-ember tooltips opened in the tests |
| collapse | Accordion, Collapsible | ✅ O M Mo | compared with live Eva; `.eva-accordion`, `.eva-collapsible` |
| menu | — (derived from select item) | ✅ O M Mo | |
| modal | Dialog, Alert Dialog | ✅ O M Mo | compared open with live Eva; alert dialog is `.eva-emergency` + `.eva-hazard` |
| dropdown | Popover | ✅ O M Mo | compared open with live Eva (`.eva-popover`); also opened as a menu dropdown |
| kbd, stat, navbar, divider, link, label, fieldset | — | ✅ O M Mo | styled from the guide's rules (D7) |
| toast | Toast | ⬜ | daisyUI's toast is layout only; Eva toast needs alert-style item + slide-in |
| validator | — (Eva has no invalid state) | ⬜ | by D4 we add none |
| loading, skeleton, steps, timeline, breadcrumbs, pagination (join), avatar, indicator, status, rating, swap, filter, list, stack, text-rotate, countdown, otp, radial-progress, calendar, carousel, chat, diff, dock, drawer, fab, footer, hero, mask, mockup-*, megamenu, hover3d, hovergallery, aura | none | ⬜ | no Eva equivalent. They already pick up the theme colours (keys point at Eva tokens) and square corners; fonts, frames and label type are not Eva-styled. **Decided (THEME-GUIDE D7): themed by colour only** until an app needs one |

## B. Eva components (42) and where each lives

**Built from daisyUI parts (CSS in `eva-daisyui`)**

| Eva component | Via | Status |
|---|---|---|
| Accordion, Collapsible | `collapse` | ✅ |
| Alert, Alert Dialog, Dialog | `alert`, `modal` | ✅ |
| Badge, Button, Card, Checkbox, Input, Textarea, Progress, Radio, Select, Slider, Switch, Table, Tabs, Tooltip | same-named daisyUI | ✅ (see A) |
| Card variants | `.card.eva-card-episode` / `-monolith` / `-chamber` | ✅ (chamber takes `data-vote`; the click-to-cycle is demo code) |
| Hazard bar, kanji caption | `.eva-hazard`, `.eva-jp` | ✅ (no live page of their own; the bar is compared with the alert dialog's) |
| Popover | `dropdown` / floating-ember | ✅ (`.eva-popover`; floating-ember surfaces O M Mo; base `dropdown` positioning is CSS only) |
| Toast | `toast` + `alert` | ⬜ |
| Toggle Group | `join` of `btn` + `aria-pressed` | 🟡 (pressed state done) |
| Segmented Control | `join` of `btn` (new `.eva-seg`) | ⬜ |

**Not in daisyUI: need new Ember components (`eva-ember` unless noted)**

| Eva component | Package | Difficulty | Status |
|---|---|---|---|
| Alert Flash | eva-ember | low | ✅ O M Mo, compared with the live page |
| Emergency Hex | eva-ember | low | ✅ O M Mo, compared with the live page |
| Countdown (7-seg + chassis) | eva-ember | low | ✅ O M Mo, compared with the live page (not daisyUI's `countdown`, which is a number flipper) |
| Meter, Level Bars | eva-ember | low | ⬜ |
| Stat Tile, Status Plate | eva-ember | low | ⬜ |
| Area Chart | eva-ember | low-med | ⬜ |
| Bar Chart, Line Chart | eva-ember | med | ⬜ |
| Hex Field (A.T. field) | eva-ember | med | ⬜ |
| Waveform (Harmonics) | eva-ember | med | ⬜ |
| Emergency (full-viewport) | eva-ember | med | ⬜ |
| Scope, Phase Plot, Offset Strips, Sync Block | eva-ember | med | ⬜ |
| Connectors | eva-ember | med-high | ⬜ |
| System Map | eva-ember-topo | med-high | ⬜ |
| Topo Map | eva-ember-topo | high | ⬜ |
| Logic Flow | eva-ember-flow | high | ⬜ |
| Post layer (bloom, grain, vignette) | eva-ember-post | high | ⬜ |

That is **21 components** with no daisyUI equivalent (plus the optional post layer), **11 more** that need new classes or markup on top of daisyUI (segmented control, toggle group and toast still open; card variants, popover, accordion columns, hazard bar, kanji caption, select list and alert/dialog hazard done), and the rest map directly.

## C. Your addons in the demo

| Addon | Demo | Status | Notes |
|---|---|---|---|
| choices-ember 0.1.7 | Forms | ✅ O M Mo | single and multiple select; `@theme="default"` only (the `daisy` preset's utility classes override the Eva skin). Selected item draws Eva's ▶ in a 14px column; the per-item kanji column is demo content and is not drawn |
| floating-ember 0.2.0 | Feedback | ✅ O M Mo | tooltip (modifier, component with arrow) and popover; `@modal` and `TooltipGroup` not shown |
| milkdown-ember 0.2.2 | Forms | ✅ O M Mo | body, headings, code, selection (text and table cells). Opened and measured in all three themes: selection toolbar, slash menu, block handle, code language list, link preview and edit, table row/column handles and menus, LaTeX editor, image block (empty and loaded). Not in the demo, so never opened: mention, diff, top bar, AI (styled from addon variables or not at all). Code has no syntax colours (Eva defines none) |
| glide-data-grid-ember 0.6.0 | Data | ✅ O M Mo | header, cell type and fills read from the Eva `.table`; re-read on theme change; read-only cells, so overlay editors are not themed |

## D. Theme verification

| Theme | Gallery seen in browser | Compared against live Eva page | Not yet exercised |
|---|---|---|---|
| Original | ✅ | accordion, alert, alert dialog, badge, button, card, checkbox, collapsible, dialog, popover, select list, table, tabs, tooltip, alert flash, emergency hex, countdown | toast, focus states |
| Modern | ✅ | accordion, alert, alert dialog, badge, button, card, collapsible, dialog, popover, select list, table, tabs, tooltip, alert flash, emergency hex, countdown | toast, focus states |
| Mono | ✅ | accordion, alert, alert dialog, badge, card, collapsible, dialog, popover, select list, table, tabs, tooltip, alert flash, emergency hex, countdown | toast, focus states |

Known differences on the compared pages, left to the open Button and Input comparison item in `PLAN.md` (Phase 1b):

- Original buttons outside dialog actions and the collapsible header are daisyUI's 40px; Eva's are 33px (`padding: 8px 14px`). This includes the popover, tooltip and dialog triggers on the demo page. Modern and Mono are 40px on both.
- The unit designation input in the dialog is 40px (`padding-inline: 12px`) against Eva's 36px (`padding: 8px 10px`), in all three themes, so the open dialog is 4px taller. In Original its label is also 13px high against Eva's 12px.

Choices list, floating-ember tooltip and popover comparison (live pages with `?post=0`):

- Choices list: the ▶ indicator (9px, item colour, selected item only), 14px column, 8px gap, 32px text start, frame width and item type match.
- Tooltip and popover: frame width and colour, padding, and the Modern/Mono shadow match. Tooltip type (11.5px mono) matches.
- Differences: in Modern and Mono the live surfaces (select list, tooltip, popover) are `#18181b` / `#171717` (`--fx-overlay`), as is our native select list, while the addon surfaces are `base-200` (`#0f0f12` / `#0e0e0e`), as `THEME-GUIDE.md` section 8 specifies. In Original the live surfaces show no glow with `?post=0`; ours keep the glow that section 8 specifies.

Instruments comparison (Alert Flash, Emergency Hex, Countdown):

- Modern and Mono set type in the bundled `Geist Sans` (static `@fontsource/geist-sans`, 400 to 800). Before, the stack asked for `Geist`, which no bundled face declares, so every component fell back to a system sans. The fix applies to all components.
- The live page uses the variable `Geist` face. In the alert card the word is 1.071 of the card width against 1.054 live (Original: 0.700 against 0.701).
- Computed styles and box sizes were compared at 390px with touch, 800px and 1400px in all three themes, with the demo given the live shell's text styles and card widths. What still differs:
  - Modern and Mono: from the same static face, running text is up to 3px wider per label and up to 2% wider in the flash words, and the hex word's box is 1 to 4px shorter at the same width.
  - Font family lists differ by name only (the live site adds its own fallback faces and renames Shippori Mincho).
  - Demo shell, not the components: at 390px the 200px hex tile shrinks to its row (163px, live 144 to 154px). In Modern and Mono the page scrolls sideways (442px) because of the header's theme switcher, on every demo page.
  - The live tempo lamps include a hidden `input`; ours are buttons with `role="radio"`.

