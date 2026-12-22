#!/bin/sh
# Runs scripts/reduced-motion.mjs on a throwaway copy of HEAD, so that a rebuild
# in this checkout cannot reload the page under it.
dir=$(mktemp -d) || exit 2
git archive HEAD | tar -x -C "$dir" || exit 2
cd "$dir" || exit 2
pnpm install --offline --frozen-lockfile >/dev/null || exit 2
exec node scripts/reduced-motion.mjs "$@"
