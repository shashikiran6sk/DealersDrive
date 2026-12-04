#!/bin/bash
# Usage: setup.sh <workdir>
set -euo pipefail
D="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(cd "$D/../.." && pwd)"
W="$1"
mkdir -p "$W/brand" "$W/fonts" "$W/cars" "$W/out" "$W/qa" "$W/sheets"
for f in template.html scrape.py make_data.py build.py captions.py render.js batch.sh music.py sheet.py qa.py; do
  ln -sf "$D/$f" "$W/$f"
done
B="$REPO/apps/web/public/brand"
cp "$B/dealersdrive-wordmark-black.svg" "$W/brand/wordmark-black.svg"
cp "$B/dealersdrive-wordmark-white.svg" "$W/brand/wordmark-white.svg"
cp "$B/dd-icon-white.svg" "$W/brand/icon-white.svg"
python3 -c "import qrcode, numpy, scipy, cv2, PIL" 2>/dev/null || pip install -q qrcode numpy scipy opencv-python-headless pillow
cd "$W"
if [ ! -s fonts/g.css ]; then
  curl -sS --fail -A "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36" \
    "https://fonts.googleapis.com/css2?family=Manrope:wght@500;700;800&family=Noto+Sans+Tamil:wght@500;700;800&display=swap" -o fonts/g.css
  for u in $(grep -oE 'https://fonts.gstatic.com/[^)]+' fonts/g.css | sort -u); do
    f=$(echo "$u" | md5sum | cut -c1-10).woff2
    curl -sS --fail "$u" -o "fonts/$f"
    sed -i "s#$u#$f#g" fonts/g.css
  done
fi
if [ ! -s music-norm.wav ]; then
  python3 music.py music.wav
  ffmpeg -loglevel error -y -i music.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 44100 music-norm.wav
fi
echo "ready: $W"
