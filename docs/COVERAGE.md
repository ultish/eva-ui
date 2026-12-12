# Coverage: daisyUI components and Eva components

Status snapshot as of 2026-12-13; the task list is `../PLAN.md`, which is the source of truth for what is left. "Verified" means seen in the demo pages in the browser; it does **not** mean pixel-compared with the live Eva page unless stated.

Legend: **O/M/Mo** = Original / Modern / Mono. ✅ done and seen · 🟡 styled in CSS, not yet seen in the demo · ⬜ not started · — not applicable.

## A. daisyUI v5 components (60 files in `daisyui/components`)

| daisyUI | Eva counterpart | Status | Notes |
|---|---|---|---|
| btn (+ join) | Button, Toggle Group (as join) | ✅ O M Mo | O/M compared with live Eva pages; join border fixed, not demoed |
| badge | Badge | ✅ O M Mo | |
| card | Card | ✅ O M Mo | episode / monolith / chamber variants ⬜ |
| alert | Alert | ✅ O M Mo | O hazard-stripe emergency variant ⬜ |
| input, textarea | Input, Textarea | ✅ O M Mo | clear-button group ⬜ |
| select | Select (trigger) | ✅ O M Mo | Eva's custom list = choices-ember ✅ (`integrations/choices.css`) |
| file-input | — | 🟡 | shares the input rule |
| checkbox, radio | Checkbox, Radio Group | ✅ O M Mo | O compared with live Eva |
| toggle | Switch | ✅ O M Mo | |
| range | Slider | ✅ O M Mo | needs `range-fill` modifier for the fill |
| progress | Progress | ✅ O M Mo | |
| tab | Tabs | ✅ O M Mo | |
| table | Table | ✅ O M Mo | |
| tooltip | Tooltip | ✅ O M Mo | daisyUI tooltip shown with `tooltip-open`; hover exercised on the floating-ember tooltips |
| collapse | Accordion, Collapsible | ✅ O M Mo | number/kanji columns ⬜ |
| menu | — (derived from select item) | ✅ O M Mo | |
| modal | Dialog, Alert Dialog | 🟡 | not opened in the demo |
| dropdown | Popover | 🟡 | `dropdown-content` not in the demo; Popover is shown through floating-ember |
| kbd, stat, navbar, divider, link, label, fieldset | — | 🟡 | styled, not in the demo |
| toast | Toast | ⬜ | daisyUI's toast is layout only; Eva toast needs alert-style item + slide-in |
| validator | — (Eva has no invalid state) | ⬜ | by D4 we add none |
| loading, skeleton, steps, timeline, breadcrumbs, pagination (join), avatar, indicator, status, rating, swap, filter, list, stack, text-rotate, countdown, otp, radial-progress, calendar, carousel, chat, diff, dock, drawer, fab, footer, hero, mask, mockup-*, megamenu, hover3d, hovergallery, aura | none | ⬜ | no Eva equivalent. They already pick up the theme colours (keys point at Eva tokens) and square corners; fonts, frames and label type are not Eva-styled. Derive from the guide's rules when needed |

## B. Eva components (42) and where each lives

**Built from daisyUI parts (CSS in `eva-daisyui`)**

| Eva component | Via | Status |
|---|---|---|
| Accordion, Collapsible | `collapse` | ✅ (columns ⬜) |
| Alert, Alert Dialog, Dialog | `alert`, `modal` | alert ✅, dialogs 🟡 |
| Badge, Button, Card, Checkbox, Input, Textarea, Progress, Radio, Select, Slider, Switch, Table, Tabs, Tooltip | same-named daisyUI | ✅ (see A) |
| Popover | `dropdown` / floating-ember | ✅ floating-ember (O M Mo); `dropdown` 🟡 |
| Toast | `toast` + `alert` | ⬜ |
| Toggle Group | `join` of `btn` + `aria-pressed` | 🟡 (pressed state done) |
| Segmented Control | `join` of `btn` (new `.eva-seg`) | ⬜ |

**Not in daisyUI: need new Ember components (`eva-ember` unless noted)**

| Eva component | Package | Difficulty | Status |
|---|---|---|---|
| Alert Flash | eva-ember | low | ⬜ |
| Emergency Hex | eva-ember | low | ⬜ |
| Countdown (7-seg + chassis) | eva-ember | low | ⬜ (not daisyUI's `countdown`, which is a number flipper) |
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

That is **21 components** with no daisyUI equivalent (plus the optional post layer), **11 more** that need new classes or markup on top of daisyUI (card variants, segmented control, toggle group, toast, popover, accordion columns, hazard bar, kanji caption, select list, alert/dialog hazard), and the rest map directly.

## C. Your addons in the demo

| Addon | Status | Notes |
|---|---|---|
| choices-ember 0.1.7 | ✅ O M Mo | single and multiple select; `@theme="default"` only (the `daisy` preset's utility classes override the Eva skin). Selected item draws Eva's ▶ in a 14px column; the per-item kanji column is demo content and is not drawn |
| floating-ember 0.2.0 | ✅ O M Mo | tooltip (modifier, component with arrow) and popover; `@modal` and `TooltipGroup` not shown |
| glide-data-grid-ember | ⬜ | Phase 3 |
| milkdown-ember | ⬜ | Phase 3 |

## D. Theme verification

| Theme | Gallery seen in browser | Compared against live Eva page | Not yet exercised |
|---|---|---|---|
| Original | ✅ | button, checkbox, select list, tooltip, popover | modal, dropdown, toast, button focus states |
| Modern | ✅ | button, select list, tooltip, popover | modal, dropdown, toast, button focus states |
| Mono | ✅ | select list, tooltip, popover | same as Modern |

Select list, tooltip and popover comparison (live pages with `?post=0`):

- Select list: the ▶ indicator (9px, item colour, selected item only), 14px column, 8px gap, 32px text start, frame width and item type match.
- Tooltip and popover: frame width and colour, padding, and the Modern/Mono shadow match. Tooltip type (11.5px mono) matches.
- Differences: in Modern and Mono the live surfaces (select list, tooltip, popover) are `#18181b` / `#171717` (`--fx-overlay`), while ours are `base-200` (`#0f0f12` / `#0e0e0e`), as `THEME-GUIDE.md` section 8 specifies. In Original the live surfaces show no glow with `?post=0`; ours keep the glow that section 8 specifies. The live popover body is 14px telop; ours sets 12px mono on the surface.
