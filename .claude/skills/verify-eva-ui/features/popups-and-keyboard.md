# Popups and keyboard use

Modal, dropdown, tooltip and select list open and are readable in every theme, and the modal and select work from the keyboard.

## Sub-features

- `mouse` real click and hover open each popup with readable text.
- `keyboard` Tab to the trigger, Enter (modal) or Space (select) opens, Escape closes, focus returns.

## How to get to it (user POV)

- Modal and tooltip on Feedback, dropdown on Navigation, select on Forms.

## Driving it with scripts/popups.mjs

Preconditions: Chrome. No network needed.

```sh
node scripts/popups.mjs --out "${YAGURA_EVIDENCE:-$(mktemp -d)}/popups"
```

Expect exit status 0 and, on stdout:

- a `step: …` line before each step;
- one line per check, starting `ok` or `FAIL`, all of them `ok`, including `ok   <theme> modal keyboard: …` and `ok   <theme> select keyboard: …`;
- the output directory on its own line, then `popups: ok` last.

The directory holds `<theme>-page-<route>.png` for every gallery page, and `<theme>-{modal,tooltip,dropdown,select}.png`.

## Gotchas

- CSS `:hover` and the select picker react only to real input, so test helpers and `element.click()` in the console prove nothing about them.
- Chrome does not open a closed select with Enter.
- Dropdown and tooltip have no scripted keyboard check yet.
- Park the mouse before checking that a tooltip is hidden.
