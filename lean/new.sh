#!/bin/bash
# bash <skill>/lean/new.sh <slug>   -> a lean reel project; then write <project>/reel.json and run  bash <project>/reel.sh
set -e
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
ROOT="${REEL_HOME:-${ROOT:-$([ -d "D:/Messi Reel" ] && echo "D:/Messi Reel" || echo "$HOME/reels")}}"
P="$ROOT/$1"
[ -n "$1" ] || { echo "usage: new.sh <slug>"; exit 1; }
[ -e "$P" ] && { echo "$P already exists"; exit 1; }
mkdir -p "$P"/{src,audio,out}
cp "$SKILL"/engine/{index.html,render.mjs,words.py} "$SKILL"/scripts/tts_kokoro.py "$SKILL"/lean/{compile.mjs,football.mjs,story.mjs,sfx.py,check.py,reel.sh} "$P/"
cp "$SKILL"/engine/src/{main.js,toon.js,cards.js,cardtoon.js} "$SKILL"/lean/src/{world.js,sets.js,dressing.js,shots.js,layout.js,puppet.js} "$P/src/"
[ -d "$SKILL/characters" ] && cp -r "$SKILL/characters" "$P/"
[ -d "$SKILL/logos" ] && cp -r "$SKILL/logos" "$P/"
[ -d "$SKILL/backdrops" ] && cp -r "$SKILL/backdrops" "$P/"
echo '{"type":"module"}' > "$P/package.json"
for d in "$ROOT"/*; do
  if [ -d "$d/node_modules/three" ] && [ -d "$d/node_modules/playwright" ]; then cp -r "$d/node_modules" "$P/"; break; fi
done
[ -d "$P/node_modules/three" ] || (cd "$P" && npm i three@0.187.0 playwright @fontsource/montserrat)
echo "ready: $P  (write reel.json, then: bash \"$P/reel.sh\")"
