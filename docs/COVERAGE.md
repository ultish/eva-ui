# Coverage: daisyUI components and Eva components

Status snapshot as of 2026-12-13; the task list is `../PLAN.md`, which is the source of truth for what is left. "Verified" means seen in the demo pages in the browser; it does **not** mean pixel-compared with the live Eva page unless stated.

Legend: **O/M/Mo** = Original / Modern / Mono. ✅ done and seen · 🟡 styled in CSS, not yet seen in the demo · ⬜ not started · — not applicable.

## A. daisyUI v5 components (60 files in `daisyui/components`)

| daisyUI | Eva counterpart | Status | Notes |
|---|---|---|---|
| btn (+ join) | Button, Toggle Group (as join) | ✅ O M Mo | O/M compared with live Eva pages; join demoed with a pressed button |
| badge | Badge | ✅ O M Mo | |
| card | Card | ✅ O M Mo | episode / monolith / chamber variants ⬜ |
| alert | Alert | ✅ O M Mo | O hazard-stripe emergency variant ⬜ |
| input, textarea | Input, Textarea | ✅ O M Mo | clear-button group ⬜ |
| select | Select | ✅ O M Mo | open list styled (customizable select), O/M compared with live Eva; kanji column ⬜; Choices addon ⬜ |
| file-input | — | ✅ O M Mo | field rule plus styled button (D7) |
| checkbox, radio | Checkbox, Radio Group | ✅ O M Mo | O compared with live Eva |
| toggle | Switch | ✅ O M Mo | |
| range | Slider | ✅ O M Mo | needs `range-fill` modifier for the fill |
| progress | Progress | ✅ O M Mo | |
| tab | Tabs | ✅ O M Mo | |
| table | Table | ✅ O M Mo | |
| tooltip | Tooltip | ✅ O M Mo | hover exercised by `scripts/popups.mjs` |
| collapse | Accordion, Collapsible | ✅ O M Mo | number/kanji columns ⬜ |
| menu | — (derived from select item) | ✅ O M Mo | |
| modal | Dialog, Alert Dialog | ✅ O M Mo | Dialog opened; O/M compared with live Eva. Alert Dialog, kanji caption and hazard bar ⬜ |
| dropdown | Popover | ✅ O M Mo | opened as a menu dropdown; Eva's popover content layout ⬜ |
| kbd, stat, navbar, divider, link, label, fieldset | — | ✅ O M Mo | styled from the guide's rules (D7) |
| toast | Toast | ⬜ | daisyUI's toast is layout only; Eva toast needs alert-style item + slide-in |
| validator | — (Eva has no invalid state) | ⬜ | by D4 we add none |
| loading, skeleton, steps, timeline, breadcrumbs, pagination (join), avatar, indicator, status, rating, swap, filter, list, stack, text-rotate, countdown, otp, radial-progress, calendar, carousel, chat, diff, dock, drawer, fab, footer, hero, mask, mockup-*, megamenu, hover3d, hovergallery, aura | none | ⬜ | no Eva equivalent. They already pick up the theme colours (keys point at Eva tokens) and square corners; fonts, frames and label type are not Eva-styled. **Decided (THEME-GUIDE D7): themed by colour only** until an app needs one |

## B. Eva components (42) and where each lives

**Built from daisyUI parts (CSS in `eva-daisyui`)**

| Eva component | Via | Status |
|---|---|---|
| Accordion, Collapsible | `collapse` | ✅ (columns ⬜) |
| Alert, Alert Dialog, Dialog | `alert`, `modal` | alert ✅, Dialog ✅, Alert Dialog ⬜ |
| Badge, Button, Card, Checkbox, Input, Textarea, Progress, Radio, Select, Slider, Switch, Table, Tabs, Tooltip | same-named daisyUI | ✅ (see A) |
| Popover | `dropdown` / floating-ember | 🟡 (dropdown done; popover layout ⬜) |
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

| Addon | Demo | Status | Notes |
|---|---|---|---|
| milkdown-ember 0.2.2 | Forms | ✅ O M Mo | body, headings, code, selection, table, slash menu (seen in O and M); toolbar, link popover, mention, diff and image block styled or inherited but not exercised. Code has no syntax colours (Eva defines none) |
| glide-data-grid-ember 0.6.0 | Data | ✅ O M Mo | header and cell type read from the Eva `.table`; re-read on theme change; read-only cells, so overlay editors are not themed |
| choices-ember, floating-ember | — | ⬜ | Phase 3 |

## D. Theme verification

| Theme | Gallery seen in browser | Compared against live Eva page | Not yet exercised |
|---|---|---|---|
| Original | ✅ | button, checkbox, dialog, select list | toast, focus states |
| Modern | ✅ | button, dialog, select list | toast, focus states |
| Mono | ✅ | none | toast, focus states |
