#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
mkdir -p .dev
runtime=$(mktemp -d .dev/server.XXXXXX)
trap 'rm -rf -- "$runtime"' EXIT
cp -R public/. "$runtime/"
cp server.mjs "$runtime/"
export SAVE_FILE="$PWD/.dev/cup-save.json"
(cd "$runtime" && exec node server.mjs)
