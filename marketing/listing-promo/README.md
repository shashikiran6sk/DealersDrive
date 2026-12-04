# Listing promo videos

A 20-second vertical (1080×1920) promo video for one Dealers-Drive listing, in
English with Tamil beneath, with an Instagram caption and a cover image. Every
fact in the video comes from the public listing API, never from guesswork.

Not part of the product build. Nothing here is imported by `apps/*`.

## Set up a working folder

```bash
bash marketing/listing-promo/setup.sh /path/to/workdir
```

It links the scripts into the folder, copies the logo from
`apps/web/public/brand`, downloads Manrope and Noto Sans Tamil, installs the
Python packages if they are missing (`qrcode`, `numpy`, `scipy`,
`opencv-python-headless`, `pillow`) and synthesises the music track
(`music.py`, an original piece, so there is no licensing question). Run
everything below from inside the working folder. It needs `ffmpeg` and Node with
`playwright`.

## Make videos

Put the listing URLs in a file, one per line, then:

```bash
python3 -I scrape.py urls.txt
```

```bash
python3 -I sheet.py urls.txt sheets/batch.jpg
```

```bash
python3 -I make_data.py urls.txt
```

```bash
for u in $(cat urls.txt); do ./batch.sh "$(basename "$u")"; done
```

```bash
python3 -I qa.py urls.txt batch
```

```bash
python3 -I captions.py urls.txt captions-batch.md
```

Output lands in `out/` (`<slug>.mp4` and `<slug>-thumbnail.jpg`) and
`captions/<slug>.txt`.

`scrape.py` reads `https://api.dealers-drive.com/v1/vehicles/<slug>` rather than
the web page, which can sit behind Vercel's bot challenge.

## Check before sending

- **The photo sheet.** `make_data.py` assumes the dealers' usual photo order: 1
  front three-quarter, 2 front, 4 side, 6 other side, 7 front seats, 8 rear
  seats, 9 dashboard, 10 odometer. A listing that differs gets an entry in
  `OVERRIDE`.
- **The odometer close-up** (`qa/<name>-odo.jpg`). If it shows a dashboard
  warning light or message, or does not show the kilometre reading its label
  claims, map `odometer` to the rear-seat photo in `OVERRIDE` and add the slug to
  `K3_OVERRIDE`.
- **A new make, model, variant, colour or dealer** stops `make_data.py` with a
  `KeyError`. Add its Tamil to the dictionaries at the top of the file.
- **Colour "Other"** is never printed: the colour row shows "Insurance: Live"
  when that is true, otherwise the location, and the caption drops the colour.
- **`qa.py`** confirms each video is 20 s with audio and that the QR code on the
  last frame decodes to that listing's URL.
