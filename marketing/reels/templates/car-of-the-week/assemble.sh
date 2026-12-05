#!/usr/bin/env bash
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="$(cd "${1:?usage: assemble.sh <work-dir> [audio-file]}" && pwd)"
AUDIO="${2:-}"
KIT="$HERE/../../kit"

node "$KIT/render.mjs" "$HERE/scene.html" "$WORK/reel-silent.mp4" --query "work=$WORK"
if [ -n "$AUDIO" ]; then
  ffmpeg -y -loglevel error -i "$WORK/reel-silent.mp4" -i "$AUDIO" -map 0:v -map 1:a \
    -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$WORK/reel.mp4"
  echo "wrote $WORK/reel.mp4 (with audio) and $WORK/reel-silent.mp4"
else
  echo "wrote $WORK/reel-silent.mp4 (no audio given)"
fi

DROP="$(node -e "const vm=require('vm');const s={window:{}};vm.runInNewContext(require('fs').readFileSync('$WORK/config.js','utf8'),s);console.log(Math.max(0.5,s.window.REEL.drop-0.2))")"
ffmpeg -y -loglevel error -ss "$DROP" -i "$WORK/reel-silent.mp4" -frames:v 1 "$WORK/cover.png"
echo "wrote $WORK/cover.png"
