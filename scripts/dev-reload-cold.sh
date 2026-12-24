#!/bin/sh
# Runs scripts/dev-reload.mjs from a cold state: a throwaway copy of HEAD, so
# the Vite dependency cache is empty and nothing has been built into the demo,
# and no other server's cache is touched.
#   sh scripts/dev-reload-cold.sh [ref]
# With <ref>, that ref's demo-app and packages are checked by HEAD's scripts.
ref=${1:-HEAD}
dir=$(mktemp -d) || exit 2
trap 'rm -rf "$dir"' EXIT
git archive "$ref" | tar -x -C "$dir" || exit 2
git archive HEAD scripts | tar -x -C "$dir" || exit 2
cd "$dir" || exit 2
pnpm install --offline --frozen-lockfile >/dev/null || exit 2
# what `pnpm start` does before vite
pnpm --filter eva-ember --filter eva-ember-flow --filter eva-ember-topo --filter eva-ember-post build >/dev/null || exit 2
node scripts/docs.mjs build >/dev/null || exit 2
[ ! -e demo-app/node_modules/.vite ] && [ ! -e demo-app/.style-check ] || { echo 'the copy is not cold'; exit 2; }
echo "cold copy of $ref: no Vite cache, no .style-check"
node scripts/dev-reload.mjs
