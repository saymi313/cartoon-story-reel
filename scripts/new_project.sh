#!/bin/bash
# bash new_project.sh <slug>   -> $REEL_HOME/<slug> (default ~/reels) with the engine, node_modules and folders ready.
# Videos live in $REEL_HOME/<slug> (default ~/reels) (never inside a code repo; nothing is committed or pushed).
set -e
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
ROOT="${REEL_HOME:-$HOME/reels}"
P="$ROOT/$1"
[ -n "$1" ] || { echo "usage: new_project.sh <slug>"; exit 1; }
[ -e "$P" ] && { echo "$P already exists"; exit 1; }
mkdir -p "$P"/{src,audio,out,stills,review,ref}
cp "$SKILL"/engine/index.html "$SKILL"/engine/render.mjs "$SKILL"/engine/words.py "$SKILL"/engine/build.sh "$P/"
cp "$SKILL"/engine/src/*.js "$P/src/"
cp "$SKILL"/references/style.md "$P/STYLE.md"
# starter set, shots, captions and sound (the worked example): replace them for the new topic
cp "$SKILL"/examples/ulte-pair/src/world.js "$SKILL"/examples/ulte-pair/src/shots.js "$SKILL"/examples/ulte-pair/src/timing.js "$P/src/"
cp "$SKILL"/examples/ulte-pair/sfx.py "$P/"
(cd "$P" && npm init -y >/dev/null && npm pkg set type=module && npm i three@0.187.0 playwright @fontsource/montserrat)
echo "ready: $P"
