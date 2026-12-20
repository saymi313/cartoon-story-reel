#!/bin/bash
# bash reel.sh   build the reel in this folder from reel.json
set -e
cd "$(dirname "$0")"
KIT="${REEL_KIT:-$HOME/.reel-kit}"   # made by setup.sh
PY="${PY:-${REEL_PY:-$KIT/venv/bin/python}}"; [ -x "$PY" ] || PY="$KIT/venv/Scripts/python.exe"
TTS_PY="${TTS_PY:-$PY}"
NAME="$(basename "$PWD")"
mkdir -p audio out
node compile.mjs script
# the voice is only re-made when the lines change
if [ ! -f audio/vo.wav ] || ! cmp -s script.json audio/script.last.json; then
  "$TTS_PY" tts_kokoro.py script.json >/dev/null
  ffmpeg -y -v error -i audio/vo.wav -ac 1 -ar 16000 -c:a pcm_s16le audio/vo16.wav
  "$PY" words.py audio/vo16.wav audio/vo.words.json >/dev/null
  cp script.json audio/script.last.json
fi
node compile.mjs timeline
"$PY" sfx.py
node render.mjs video out/silent.mp4 30 | grep -E "error|frame 0/" || true
DUR=$(node -e "import('./src/timing.js').then(m=>console.log(m.DURATION))")
ffmpeg -y -v error -i out/silent.mp4 -i audio/vo.wav -i audio/sfx.wav -filter_complex \
  "[1:a]aresample=48000,apad,asplit=2[v1][v2];[2:a]volume=0.55[s];[s][v1]sidechaincompress=threshold=0.05:ratio=4:attack=20:release=250[sd];[v2][sd]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5[a]" \
  -map 0:v -map "[a]" -c:v libx264 -preset medium -b:v 12M -maxrate 16M -bufsize 24M -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -movflags +faststart -t "$DUR" "out/$NAME.mp4"
rm -f out/silent.mp4
"$PY" check.py "out/$NAME.mp4"
