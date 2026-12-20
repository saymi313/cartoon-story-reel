#!/bin/bash
# One-time install of everything the skill needs in Python, including the Kokoro voice model.
#   bash setup.sh
# Installs into ~/.reel-kit (override with REEL_KIT). Safe to re-run: it skips what is already there.
set -e
KIT="${REEL_KIT:-$HOME/.reel-kit}"
for t in ffmpeg node npm curl; do command -v $t >/dev/null || { echo "missing: $t (see README, Requirements)"; exit 1; }; done
BASE=""
for c in python3.13 python3.12 python3.11 python3.10 python3 python; do
  if command -v $c >/dev/null && $c -c 'import sys; sys.exit(not (3,10) <= sys.version_info < (3,14))' 2>/dev/null; then BASE=$(command -v $c); break; fi
done
[ -n "$BASE" ] || { echo "missing: Python 3.10 to 3.13 (see README, Requirements)"; exit 1; }
MODELS="${KOKORO_DIR:-$KIT/kokoro}"
mkdir -p "$KIT" "$MODELS"
[ -d "$KIT/venv" ] || "$BASE" -m venv "$KIT/venv"
PY="$KIT/venv/bin/python"; [ -x "$PY" ] || PY="$KIT/venv/Scripts/python.exe"
"$PY" -m pip install -q --upgrade pip
"$PY" -m pip install -q kokoro-onnx soundfile numpy scipy pillow faster-whisper
REL=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -s "$MODELS/$f" ] || { echo "downloading $f"; curl -L --fail -o "$MODELS/$f.part" "$REL/$f" && mv "$MODELS/$f.part" "$MODELS/$f"; }
done
(cd "$MODELS" && "$PY" -c "from kokoro_onnx import Kokoro; k=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin'); print('Kokoro ready,', len(k.get_voices()), 'voices')")
echo
echo "Done. Add this to your shell profile:"
echo "  export REEL_PY=\"$PY\""
