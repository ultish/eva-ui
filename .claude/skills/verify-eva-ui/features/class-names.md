# Eva class names

The Docs area has an "Eva class names" page at `/components/class-names`: every class `eva-daisyui` adds beyond daisyUI v5, and a CSS block that makes the aliases and variants work in a standard daisyUI theme. The same content is `/docs/class-names.md`, linked from `llms.txt` and packed with `eva-daisyui`.

## Run

From the repo root:

```sh
sh -c 'pnpm install --offline --frozen-lockfile &&
node --test scripts/docs.test.mjs &&
node scripts/docs.mjs check &&
pnpm --dir demo-app build &&
node scripts/class-names.mjs --out "${YAGURA_EVIDENCE:-$(mktemp -d)}"'
```

Under yagura: `yagura evidence run --page class-names --timeout 900 -- sh -c '…'` with the same command. Needs Google Chrome (or `CHROME_PATH`). No network.

## Expect

- The tests pass. They show the check naming a class added to the CSS and not listed, and a listed class gone from the CSS, and that an `eu-*` class needs no entry.
- `docs: ok`.
- `class-names: ok`, with no `FAIL` line. The page is reached from the docs landing page and from Getting started, and by its address, at 1440 and 390 with no sideways scroll. The CSS block read off the page, compiled with Tailwind and daisyUI alone, gives each alias the background, text and border colours of its daisyUI class under `light` and `dark` (plain, outline, soft, disabled and hover), and each variant differs from the plain component. Compiled with `eva-daisyui`, adding the block changes no computed style in the three Eva themes.
- In the three Eva themes, `btn-primary`, `btn-error`, `btn-emergency`, `btn-neutral` and `btn-monolith` with each of `btn-outline`, `btn-soft`, `btn-dash`, `btn-ghost` and `btn-link` have the computed label colour of the plain button of the same name, and no lower contrast, at rest and under a real mouse hover. `btn-neutral` and `btn-monolith` also reach 4.5:1. The two names of each pair (error and emergency, neutral and monolith) compute the same label colour, fill, border and font. Each line prints the colours and the ratio of the styled and the plain button. `buttons-<theme>.png` in the output directory shows the buttons.
- A toggled `btn-link` on `btn-primary`, `btn-error` and `btn-emergency` (`btn-active`, `aria-pressed="true"` in a join, a checked checkbox) has the computed label colour of the plain button of the same role, and the label is not the colour of its fill, at rest and under a real mouse hover. Each line prints both contrast ratios. `toggled-links-<theme>.png` shows them.
- `note <theme>: standalone Toggle …` lines print the label and contrast of a `btn-link` with `aria-pressed` outside a join. Nothing is required of them.
- `note <theme>: btn-success|btn-nominal|btn-info …` lines print the same measurements for the other coloured names. Nothing is required of them; `docs/COVERAGE.md` says where they differ from the plain button.
- `note` lines say where an Eva alias and its daisyUI class differ in an Eva theme. The page must say the same.
- Screenshots of the page and of the block under `light` and `dark` are in the output directory. Look at them.
- `node scripts/component-docs.mjs --nav` also checks that `pnpm pack` of `eva-daisyui` lists `class-names.md` (features/component-docs.md), and `node scripts/pages-check.mjs` opens the page under `/eva-ui/` (features/pages.md).

## Nothing else changes

After a change to the button CSS, compare with the CSS of the base branch (build first, as in Run):

```sh
node scripts/class-names.mjs --against origin/main --out "${YAGURA_EVIDENCE:-$(mktemp -d)}"
```

Expect `class-names: ok`, and for each Eva theme `ok … other buttons compute at rest and hover as at origin/main (0: )`: untoggled, disabled and standalone Toggle buttons in every role and style, and toggled ones except the `btn-link` of the three roles above, have every computed style they have with that ref's CSS.

## The tarball holds the markdown

```sh
sh -c 'T=$(mktemp -d); (cd packages/eva-daisyui && pnpm pack --pack-destination "$T" >/dev/null) && tar -xzOf "$T"/*.tgz package/docs/class-names.md | cmp - packages/eva-daisyui/docs/class-names.md && echo "packed: ok"; s=$?; rm -rf "$T"; exit $s'
```

Expect `packed: ok` and exit 0.

## A fault fails the check

```sh
sh -c 'T=$(mktemp -d); for p in demo-app/app packages; do mkdir -p "$T/$p"; (cd $p && tar -cf - --exclude node_modules --exclude dist --exclude declarations .) | tar -xf - -C "$T/$p"; done
css="$T/packages/eva-daisyui/src/components.css"
printf "\n.btn-frantic { color: var(--eu-ink); }\n" >> "$css"
node scripts/docs.mjs check --root "$T"; a=$?
sed -i.bak "/btn-frantic/d; s/\.eva-toast-x/.btn/g" "$css"
sed -i.bak "s/\.eva-toast-x/.btn/g" "$T/packages/eva-daisyui/src/modern.css"
node scripts/docs.mjs check --root "$T"; b=$?
rm -rf "$T"; echo "added exit $a, removed exit $b"; test $a = 1 && test $b = 1'
```

Expect `class-names: .btn-frantic is in the CSS but not listed …`, then `class-names: .eva-toast-x is listed but not in the CSS`, then `added exit 1, removed exit 1` and exit 0.
