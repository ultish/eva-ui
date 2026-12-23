# Eva class names

Every class name eva-daisyui adds beyond standard daisyUI v5, and a CSS block that makes the aliases and variants work in a standard daisyUI theme.

The component rules of `eva-daisyui` are scoped to `[data-theme^="eva-"]`, so the names on this page have no Eva styling under a standard theme such as `light` or `dark`.

Classes that daisyUI v5 already has (`btn-success`, `badge-neutral`, `progress-error`) are not listed: they work in every theme.

## Aliases of a daisyUI class

| Eva name | daisyUI class | Meaning | How they look different in the Eva themes |
| --- | --- | --- | --- |
| `btn-nominal` | `btn-success` | A safe or nominal action. | Nothing visible. |
| `btn-emergency` | `btn-error` | A destructive or emergency action. | Nothing visible. |
| `btn-monolith` | `btn-neutral` | The black monolith button, in the serif or wide face. | The solid button looks the same. With `btn-outline` or `btn-soft`, `btn-monolith` draws its label in near-black, while `btn-neutral` uses the theme's `--color-neutral`. |
| `badge-nominal` | `badge-success` | Nominal or ok. | Nothing visible. |
| `badge-emergency` | `badge-error` | Alarm. | Nothing visible. |
| `badge-monolith` | `badge-neutral` | Ivory on black. | Nothing visible. |

## Extra variants of a daisyUI component

| Class | Component | What it does | Nearest daisyUI equivalent |
| --- | --- | --- | --- |
| `badge-plate` | badge | A solid alarm plate in Original; bare alarm-coloured type in Modern and Mono. | `badge-error`. In the Eva themes that one is outlined in Original; in standard themes it is already filled, so the block gives both the same look. |
| `progress-grey` | progress | A grey bar, for a reading with no state. | None. `progress-neutral` is the closest; the block mixes the text colour into the page colour. |
| `progress-sm` | progress | A thinner bar, half the height of the plain one in Original. | None: daisyUI has no progress sizes. A height utility such as `h-1` does the same. |
| `progress-lg` | progress | A taller bar, one and a half times the height of the plain one in Original. | None. A height utility such as `h-3` does the same. |

## CSS for the standard daisyUI themes

For the aliases and variants, paste this block into your own stylesheet after `@plugin "daisyui";`. It uses only daisyUI's theme variables and component hooks, and it leaves the Eva themes as they are.

```css
/*
 * eva-daisyui's alias and variant class names for the standard daisyUI themes.
 * Paste after `@plugin "daisyui";`. Each rule skips the Eva themes, so it
 * changes nothing where eva-daisyui styles these names itself.
 */
@layer utilities {
  /* daisyUI's own layer for its colour and size modifiers */
  @layer daisyui.l1.l2 {
    .btn-nominal:where(:not([data-theme^="eva-"] *)) {
      --btn-color: var(--color-success);
      --btn-fg: var(--color-success-content);
      --btn-soft-bg: initial;
    }

    .btn-emergency:where(:not([data-theme^="eva-"] *)) {
      --btn-color: var(--color-error);
      --btn-fg: var(--color-error-content);
      --btn-soft-bg: initial;
    }

    .btn-monolith:where(:not([data-theme^="eva-"] *)) {
      --btn-color: var(--color-neutral);
      --btn-fg: var(--color-neutral-content);
      --btn-soft-bg: var(--color-neutral-content) 80%;
      --btn-rest-fg: initial;
    }

    .badge-nominal:where(:not([data-theme^="eva-"] *)) {
      --badge-color: var(--color-success);
      --badge-fg: var(--color-success-content);
    }

    .badge-emergency:where(:not([data-theme^="eva-"] *)) {
      --badge-color: var(--color-error);
      --badge-fg: var(--color-error-content);
    }

    .badge-monolith:where(:not([data-theme^="eva-"] *)) {
      --badge-color: var(--color-neutral);
      --badge-fg: var(--color-neutral-content);
    }

    .badge-plate:where(:not([data-theme^="eva-"] *)) {
      --badge-color: var(--color-error);
      --badge-fg: var(--color-error-content);
    }

    .progress-grey:where(:not([data-theme^="eva-"] *)) {
      color: color-mix(
        in oklab,
        var(--color-base-content) 45%,
        var(--color-base-100)
      );
    }

    .progress-sm:where(:not([data-theme^="eva-"] *)) {
      height: 0.25rem;
    }

    .progress-lg:where(:not([data-theme^="eva-"] *)) {
      height: 0.75rem;
    }
  }
}
```

## Eva-only parts

### Rows and captions

Component page: [checkbox](checkbox.md)

| Class | Purpose | Belongs on | Eva variables it reads |
| --- | --- | --- | --- |
| `eva-row` | The strip that holds control and label. | A `label` around a checkbox, radio or toggle | `--eu-border-soft` `--fx-card-2` |
| `eva-row-label` | The label text. | A `span` in `.eva-row` | `--eva-telop` |
| `eva-jp` | A Japanese caption in the mincho face. | A `span` in a row, alert, accordion title or hazard block, or on its own | `--eu-accent` `--eu-muted` `--eva-mincho` `--fx-yellow-mid` |

### Hazard bar

Component page: [hazard](hazard.md)

| Class | Purpose | Belongs on | Eva variables it reads |
| --- | --- | --- | --- |
| `eva-hazard` | The stripe. | An empty `div`; first child of `.modal-box` in an alarm dialog | `--eu-alert` `--eu-bg` `--fx-line` `--fx-red` |

### Alert

Component page: [alert](alert.md)

| Class | Purpose | Belongs on | Eva variables it reads |
| --- | --- | --- | --- |
| `eva-alert-head` | Heading row. | A `div` inside `.alert > div` | None |
| `eva-alert-title` | Title. | A `span` in `.eva-alert-head` | `--eva-telop` |

### Dialog

Component page: [dialog](dialog.md)

| Class | Purpose | Belongs on | Eva variables it reads |
| --- | --- | --- | --- |
| `eva-dialog-jp` | Kanji above the title. | A `span` above the title in `.modal-box` | `--eu-alert` `--eva-mincho` |

### Alert dialog

Component page: `alert-dialog.md` in the `eva-ember` package.

| Class | Purpose | Belongs on | Eva variables it reads |
| --- | --- | --- | --- |
| `eva-emergency` | The alarm frame. | `.modal-box` | `--eu-alert` `--eu-alert-glow` `--fx-overlay` `--fx-red` `--fx-red-fill` |

### Cards

Component page: [card](card.md)

| Class | Purpose | Belongs on | Eva variables it reads |
| --- | --- | --- | --- |
| `eva-card-episode` | Episode title card. | `.card` | `--fx-ink` `--fx-line-2` `--fx-white` |
| `eva-ep-kicker` | The episode number. | A `div` in `.eva-card-episode` | `--eva-serif` |
| `eva-ep-jp` | Stacked kanji, one `span` per line. | A `div` in `.eva-card-episode` | `--eva-mincho` |
| `eva-ep-sub` | The rule-topped subtitle. | A `div` in `.eva-card-episode` | `--eva-telop` |
| `eva-card-monolith` | Council monolith card. | `.card` | `--fx-ink` `--fx-line-2` `--fx-white` |
| `eva-mono-top` | The monolith’s top line. | A `div` in `.eva-card-monolith` | `--eva-mono` |
| `eva-mono-num` | Its outlined numeral. | A `div` in `.eva-card-monolith` | `--eva-display` |
| `eva-mono-label` | Its red-ruled label. | A `div` in `.eva-card-monolith` | `--eu-alert` `--eva-telop` `--fx-red` `--fx-white` |
| `eva-card-chamber` | Clipped vote card. | `.card`, with `data-vote` for the other two fills | `--eu-accent` `--fx-blue` `--fx-blue-lit` `--fx-ink` `--fx-overlay` `--fx-red` `--fx-red-fill` `--fx-yellow` |
| `eva-chamber-code` | The vote card’s code line. | A `div` in `.eva-card-chamber` | `--eva-mono` |
| `eva-chamber-name` | Its name line. | A `div` in `.eva-card-chamber` | `--eva-telop` |
| `eva-chamber-verdict` | Its verdict line. | A `div` in `.eva-card-chamber` | `--eva-mono` `--eva-telop` |

### Segmented control

Component page: `segmented-control.md` in the `eva-ember` package.

| Class | Purpose | Belongs on | Eva variables it reads |
| --- | --- | --- | --- |
| `eva-seg` | The frame. The component renders it. | A `div` with `role="radiogroup"` | `--eu-accent` `--eu-bg` `--fx-card-2` |
| `eva-seg-item` | One segment. | A `button` with `role="radio"` in `.eva-seg`, with `data-tone` for mint or alarm | `--eu-accent` `--eu-accent-ink` `--eu-alert` `--eu-alert-lift` `--eu-border-soft` `--eu-ease-out` `--eu-mint` `--eu-muted` `--eva-telop` `--fx-grey` `--fx-line-2` `--fx-red` `--fx-red-fill` `--fx-white` |

### Toggle group

Component page: `toggle-group.md` in the `eva-ember` package.

| Class | Purpose | Belongs on | Eva variables it reads |
| --- | --- | --- | --- |
| `eva-toggle-group` | The wrapping row. The component renders it. | A `div` around `.btn[aria-pressed]` buttons | None |

### Tabs

Component page: [tabs](tabs.md)

| Class | Purpose | Belongs on | Eva variables it reads |
| --- | --- | --- | --- |
| `eva-tabs` | The frame. | A `div` around `.tabs.tabs-box` and the panel | `--eu-border` `--fx-card` `--fx-line` |
| `eva-tabpanel` | The panel. | A `div` in `.eva-tabs`, after the tab list | `--eva-mono` |

### Field and input group

Component page: `input.md` in the `eva-ember` package.

| Class | Purpose | Belongs on | Eva variables it reads |
| --- | --- | --- | --- |
| `eva-field` | The field wrapper. | A `div` around a label and its control | None |
| `eva-field-label` | The caps label. | The `label` in `.eva-field` | `--eu-accent` `--eva-telop` |
| `eva-input-group` | The framed row. | A `div` around `.input` and the clear button | `--eu-bg` `--eu-border` `--fx-line-2` |
| `eva-input-clear` | The CLR button. | A `button` after `.input` in `.eva-input-group` | `--eu-accent` `--eu-border-soft` `--eu-surface` `--eva-mono` |

### Toast

Component page: `toast.md` in the `eva-ember` package.

| Class | Purpose | Belongs on | Eva variables it reads |
| --- | --- | --- | --- |
| `eva-toast-stack` | The column the toasts stack in. | A `div`, often inside daisyUI's `.toast` for position | None |
| `eva-toast` | One telop message, with `data-variant` for mint or emergency. | A `div` in `.eva-toast-stack` | `--eu-accent` `--eu-alert` `--eu-alert-glow` `--eu-ease-out` `--eu-mint` `--eu-surface` `--fx-line` `--fx-overlay` `--fx-red` `--fx-red-fill` |
| `eva-toast-jp` | Its kanji. | A `span` in `.eva-toast` | `--eu-accent` `--eu-alert` `--eu-mint` `--eva-mincho` |
| `eva-toast-msg` | Its message. | A `span` in `.eva-toast` | `--eu-ink` `--eva-mono` `--eva-telop` |
| `eva-toast-x` | Its dismiss button. | A `button` in `.eva-toast` | `--eu-border-soft` `--eu-muted` |

### Popover

Component page: [floating-tooltip](floating-tooltip.md)

| Class | Purpose | Belongs on | Eva variables it reads |
| --- | --- | --- | --- |
| `eva-popover` | Pass as `@contentClass` for a popover. | `.dropdown-content`, or the content of a floating popover | `--fx-overlay` |
| `eva-pop-jp` | Kanji inside a popover. | A `div` in `.eva-popover` | `--eu-alert` `--eva-mincho` |
| `eva-pop-title` | The popover’s title. | A heading in `.eva-popover` | `--eu-accent` `--eva-telop` |
| `eva-pop-desc` | The popover’s description. | A `p` in `.eva-popover` | `--eu-muted` `--eva-mono` |

### Accordion

Component page: [accordion](accordion.md)

| Class | Purpose | Belongs on | Eva variables it reads |
| --- | --- | --- | --- |
| `eva-accordion` | The frame. | A `div` around `.collapse` items | `--eu-accent` `--eu-border` `--eu-border-soft` `--eu-ease-out` `--eva-frame` `--fx-card-2` |
| `eva-acc-num` | The number column. | A `span` in `.collapse-title` | `--eu-accent` `--eva-mono` |

### Collapsible

Component page: [collapsible](collapsible.md)

| Class | Purpose | Belongs on | Eva variables it reads |
| --- | --- | --- | --- |
| `eva-collapsible` | Eva's header layout. | `.collapse` | `--eu-border` `--eu-border-soft` `--eu-ink` `--eva-frame` `--fx-card-2` `--fx-white` |
| `eva-coll-jp` | Kanji above the title. | A `div` in `.collapse-title` | `--eu-accent` `--eva-mincho` |
| `eva-when-open` | A label shown only while open. | A `span` in the header button | None |
| `eva-when-closed` | A label shown only while closed. | A `span` in the header button | None |
| `eva-kv-row` | A label and value row. | A `div` in `.collapse-content`, with the value in `strong` | `--eu-ink` `--eu-muted` `--eva-mono` |

### Data grid

Component page: [data-grid](data-grid.md)

| Class | Purpose | Belongs on | Eva variables it reads |
| --- | --- | --- | --- |
| `eva-grid` | Put it around the grid: it defines the selection colour and the focus ring. | A wrapper around the grid | `--eu-accent` `--eu-ink` |

## Variables a port needs to define

A port of the `eva-*` parts needs these custom properties, including the ones they are built from. The values for each Eva theme are in `eva-daisyui/vars.css`. No ready-made CSS is given for these parts: copy the rules you need from `eva-daisyui`'s source and define the variables for your theme.

- Colours and effects: `--eu-accent`, `--eu-accent-ink`, `--eu-alert`, `--eu-alert-glow`, `--eu-alert-lift`, `--eu-bg`, `--eu-border`, `--eu-border-soft`, `--eu-ease-out`, `--eu-ink`, `--eu-mint`, `--eu-muted`, `--eu-surface`

- Fonts and label type: `--eva-display`, `--eva-frame`, `--eva-mincho`, `--eva-mono`, `--eva-serif`, `--eva-telop`

- Modern and Mono structure: `--fx-blue`, `--fx-blue-lit`, `--fx-card`, `--fx-card-2`, `--fx-grey`, `--fx-ink`, `--fx-line`, `--fx-line-2`, `--fx-overlay`, `--fx-red`, `--fx-red-fill`, `--fx-white`, `--fx-yellow`, `--fx-yellow-mid`

## Not listed

Classes that start with `eu-` are rendered by the Ember components themselves (instruments, charts, connectors, flow and maps). You do not write them by hand, so they are not listed. Third-party class names that the integration files restyle (Choices, Milkdown and its editor, React Flow style names and the data grid) belong to those libraries and are not listed either.
