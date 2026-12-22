# Bundle size

The production build of the demo (`demo-app/dist`), measured on 2026-12-23. The demo is a gallery of every component with every addon, so it is larger than a real app.

## Reproduce

```sh
pnpm install --offline --frozen-lockfile
pnpm --dir demo-app build
node scripts/bundle-size.mjs                                  # print the tables below
node scripts/bundle-size.mjs --check docs/BUNDLE-SIZE.md      # or compare with them
```

Needs Google Chrome (or `CHROME_PATH`). Sizes are KiB (1024 bytes); gzip is Node's default level, each file on its own.

## Sizes

| group | files | raw KiB | gzip KiB |
|---|---|---|---|
| JavaScript | 122 | 4604.2 | 1470.0 |
| CSS | 3 | 629.9 | 152.7 |
| fonts, without Shippori Mincho | 128 | 2161.0 | 1961.7 |
| Shippori Mincho woff2 | 114 | 5278.1 | 5281.9 |
| Shippori Mincho woff | 116 | 6436.0 | 6430.0 |

These are totals of what is on disk, not what one visit transfers. The browser fetches one format per font face (woff2), only for the characters a page draws, and JavaScript language chunks only when used.

## Shippori Mincho chunks per gallery page

Each row is a first visit with an empty cache at 1440×900, without opening popups or scrolling.

| page | theme | Shippori chunks downloaded | KiB downloaded | faces loaded |
|---|---|---|---|---|
| /actions | eva-original | 0 | 0.0 | 0 |
| /actions | eva-modern | 0 | 0.0 | 0 |
| /actions | eva-mono | 0 | 0.0 | 0 |
| /forms | eva-original | 6 | 113.3 | 6 |
| /forms | eva-modern | 6 | 113.3 | 6 |
| /forms | eva-mono | 6 | 113.3 | 6 |
| /feedback | eva-original | 15 | 257.2 | 15 |
| /feedback | eva-modern | 15 | 257.2 | 15 |
| /feedback | eva-mono | 15 | 257.2 | 15 |
| /data | eva-original | 5 | 100.0 | 5 |
| /data | eva-modern | 5 | 100.0 | 5 |
| /data | eva-mono | 5 | 100.0 | 5 |
| /navigation | eva-original | 11 | 215.5 | 11 |
| /navigation | eva-modern | 11 | 215.5 | 11 |
| /navigation | eva-mono | 11 | 215.5 | 11 |
| /instruments | eva-original | 26 | 478.9 | 26 |
| /instruments | eva-modern | 24 | 429.6 | 24 |
| /instruments | eva-mono | 24 | 429.6 | 24 |

## Reading the numbers

- Shippori Mincho is 11,714 of the 13,875 KiB of font files. About half is the `.woff` fallback, which no browser with woff2 support fetches.
- The build holds 122 woff2 chunks: 114 files and 8 inlined into the CSS. A gallery page downloads at most 26 of them (479 KiB, `/instruments` in Original), and `/actions` none.
- Vite inlines assets under 4 KiB into the CSS, including 14 small Shippori subsets (8 woff2, 6 woff; 34 KiB as base64). They make no request, but every visit pays for them in the CSS figure.
- Most JavaScript is one chunk, `main-*.js` (about 3.3 MiB raw), because the demo imports every component up front.

Fonts stay bundled: the target runs air-gapped.
