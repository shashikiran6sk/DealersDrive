#!/bin/bash
set -e
slug=$1
python3 build.py cars/$slug/data.json page-$slug.html >/dev/null
rm -rf fr-$slug
PAGE=page-$slug.html node render.js fr-$slug 30
mkdir -p out
ffmpeg -loglevel error -y -framerate 30 -i fr-$slug/f%04d.jpg -i music-norm.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -profile:v high -c:a aac -b:a 192k -shortest -movflags +faststart out/$slug.mp4
cp fr-$slug/f0048.jpg out/$slug-thumbnail.jpg
rm -rf fr-$slug
echo "done $slug"
