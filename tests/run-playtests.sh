#!/usr/bin/env bash
# Builds a test copy of the game and plays every level with the keyboard.
# Usage: bash tests/run-playtests.sh   (screenshots go to tests/screenshots/)
set -e
cd "$(dirname "$0")/.."
mkdir -p tests/screenshots
VITE_TEST=1 npx vite build --outDir dist-test >/dev/null
python3 -m http.server 4180 --bind 127.0.0.1 --directory dist-test >/dev/null 2>&1 &
SERVER=$!
trap 'kill $SERVER' EXIT
sleep 1
URL=http://127.0.0.1:4180/
for t in play-level1 play-level2 play-level3 play-tennis; do
  echo "=== $t ==="
  sed "s#http://localhost:4180/#$URL#; s#http://127.0.0.1:4181/#$URL#" "tests/$t.cjs" > "tests/.tmp-$t.cjs"
  node "tests/.tmp-$t.cjs" tests/screenshots "$URL" | grep -E "^\[|: |errors" || true
  rm -f "tests/.tmp-$t.cjs"
done
