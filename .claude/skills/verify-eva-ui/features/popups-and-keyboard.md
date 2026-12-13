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

Every line starts `ok`, including `<theme> modal keyboard` and `<theme> select keyboard`, and it ends `popups: ok` with exit status 0.

## Gotchas

- CSS `:hover` and the select picker react only to real input, so test helpers and `element.click()` in the console prove nothing about them.
- Chrome does not open a closed select with Enter.
- Dropdown and tooltip have no scripted keyboard check yet.
- Park the mouse before checking that a tooltip is hidden.
