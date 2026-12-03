#!/usr/bin/env bash
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="$(cd "${1:-$HERE}" && pwd)"
KIT="$HERE/../../kit"

node "$KIT/render.mjs" "$HERE/scene.html" "$WORK/scene.mp4" --query "work=$WORK"
node "$KIT/render.mjs" "$KIT/end-card.html" "$WORK/end.mp4"
printf "file '%s'\nfile '%s'\n" "$WORK/scene.mp4" "$WORK/end.mp4" > "$WORK/.concat.txt"
ffmpeg -y -loglevel error -f concat -safe 0 -i "$WORK/.concat.txt" -c copy "$WORK/video.mp4"

if [ -f "$WORK/voice.wav" ]; then
  LENGTH="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$WORK/video.mp4")"
  ffmpeg -y -loglevel error -i "$WORK/voice.wav" \
    -af "apad=whole_dur=$LENGTH,loudnorm=I=-14:TP=-1.5:LRA=11" -ar 44100 -ac 2 "$WORK/audio.wav"
  ffmpeg -y -loglevel error -i "$WORK/video.mp4" -i "$WORK/audio.wav" -map 0:v -map 1:a \
    -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$WORK/reel.mp4"
else
  echo "no voice.wav in $WORK: the reel is silent (run voiceover.mjs first)"
  cp "$WORK/video.mp4" "$WORK/reel.mp4"
fi

node "$HERE/cover.mjs" "$WORK"
echo "wrote $WORK/reel.mp4 and $WORK/cover.png"
