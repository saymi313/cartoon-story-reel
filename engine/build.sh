#!/bin/bash
# ./build.sh            render + mix: picture, audio/vo.wav (Kokoro or a supplied read), audio/sfx.wav  -> out/<name>.mp4
# ./build.sh draft      same, but writes out/<name>-DRAFT.mp4
# Word times are (re)made from audio/vo.wav whenever it is newer than audio/vo.words.json.
set -e
cd "$(dirname "$0")"
KIT="${REEL_KIT:-$HOME/.reel-kit}"
PY="${REEL_PY:-$KIT/venv/bin/python}"; [ -x "$PY" ] || PY="$KIT/venv/Scripts/python.exe"
NAME="$(basename "$PWD")"
mkdir -p audio out
[ -f audio/vo.wav ] || { echo "no audio/vo.wav: run tts_kokoro.py first"; exit 1; }
if [ ! -f audio/vo.words.json ] || [ audio/vo.wav -nt audio/vo.words.json ]; then
  ffmpeg -y -v error -i audio/vo.wav -ac 1 -ar 16000 -c:a pcm_s16le audio/vo16.wav
  "$PY" words.py audio/vo16.wav audio/vo.words.json
fi
ffmpeg -y -v error -i audio/vo.wav -ac 1 -ar 48000 audio/vo48.wav
"$PY" sfx.py
node render.mjs video out/silent.mp4 30
OUT=out/$NAME.mp4; [ "$1" = "draft" ] && OUT=out/$NAME-DRAFT.mp4
DUR=$(node -e "import('./src/timing.js').then(m=>console.log(m.DURATION))")
ffmpeg -y -v error -i out/silent.mp4 -i audio/vo48.wav -i audio/sfx.wav -filter_complex \
  "[1:a]apad,asplit=2[v1][v2];[2:a]volume=0.55[s];[s][v1]sidechaincompress=threshold=0.05:ratio=4:attack=20:release=250[sd];[v2][sd]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 -t "$DUR" "$OUT"
echo "wrote $OUT ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT") s)"
