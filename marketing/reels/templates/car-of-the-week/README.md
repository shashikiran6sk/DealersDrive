# Template — Car of the week (listing reel)

Turns one Dealers Drive listing into a 12.5-second vertical reel on a white
background: a price hook, beat-cut camera moves across the listing's exterior
photos, spec chips, and an ending with the price, a QR code to the listing and
the Dealers Drive logo. First made for the 2016 Range Rover Evoque SD4 HSE,
which is the example in `config.js`.

Style guide: theme T9 in `marketing/reels/STYLE-GUIDE.md`.

## Files

| File          | What it is                                                                       |
| ------------- | -------------------------------------------------------------------------------- |
| `fetch.mjs`   | Listing URL → `photos/`, `listing.json`, `contact.png`, `qr.png`, `config.js`    |
| `config.js`   | Everything that changes per car: hook, title, price, specs, shots, chips, timing |
| `scene.html`  | The animation; reads `config.js`, `photos/` and `qr.png` from the work folder    |
| `assemble.sh` | Renders `reel-silent.mp4`, adds the audio as `reel.mp4`, writes `cover.png`      |
| `fonts/`      | Playfair Display (SIL Open Font License, `fonts/OFL.txt`) for the title          |

## Making a new reel

Work in a folder outside the repository; photos and video are never committed.

1. **Fetch the listing.**

   ```bash
   node marketing/reels/templates/car-of-the-week/fetch.mjs <listing-url> ~/reels/cotw-<car>
   ```

   It prints the title, price and dealer, saves every gallery photo as
   `photos/p0.webp`, `p1.webp`… in gallery order, writes a `contact.png`
   sheet numbering them, makes `qr.png` for the listing URL (with `npx qrcode`)
   and copies the example `config.js` into the folder if there is none.

2. **Edit `config.js`** in the work folder, using `listing.json` for the facts:
   - `hook`, `title`, `price`, `specs` and the chip texts. Only say what the
     listing says (fuel, gearbox, km, owners); the price in the hook is rounded
     ("₹21 lakh"), the end card shows it exactly.
   - `shots`: point each `photo` at the right gallery number from
     `contact.png`. Use exterior photos only. Each shot is a camera move from
     `from` to `to`, where `x`/`y` are the focal point as a fraction of the
     photo (0–1) and `w` is how wide the photo is drawn, in frame widths
     (about 1.1 = whole car, 2.5–3.8 = close-up). Same `w` with a different
     `x` is a pan; a bigger `w` at the end is a push-in, a smaller one a
     pull-out. `r` is a slight camera roll in degrees.
   - `endPhoto`: the photo behind the price, usually a front three-quarter.

3. **Render**, with the audio track:

   ```bash
   marketing/reels/templates/car-of-the-week/assemble.sh ~/reels/cotw-<car> path/to/track.mp3
   ```

   Look at `cover.png` and a few frames before posting; scan the QR code in the
   last frame with a phone.

## Timing and audio

The example's cut times (`t0`/`t1`, `drop`, `end`, `flashes`) follow the beat of
the track it was made with: a calm 3-second intro, a drop at 3.07 s, then a cut
about every 0.7 s. With another track, move the cuts onto its beats; keep `end`
at least 3 s before `duration` so the price and QR can be read and scanned.

If the track comes from Instagram's music library, post `reel-silent.mp4` and
add the track in Instagram, starting from its beginning, so it stays licensed
and the cuts stay on the beat.

## Rules this template keeps

- Clean motion only: eased pans, push-ins and pull-outs — no shake or bounce.
- Exterior photos; no interior, dashboard or seat shots.
- The dealer's photos are theirs: get the dealer's agreement before posting,
  and take the reel down when the car sells, because the QR code then leads to
  a sold listing.
