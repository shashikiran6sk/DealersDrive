# Dealers Drive — Instagram reel style guide

The Dealers Drive Instagram page posts one automotive reel a day. This guide is
what a reel is made from: the brand rules, the anatomy every reel follows, a
catalogue of themes to choose from, and the reusable devices those themes are
built from. It was written after studying 17 reference reels from other
automotive and explainer channels (indexed in §10). We adapt their
**techniques**. We do not copy their characters, channel names, logos or
footage.

**How to make a reel from a script:**

1. Read the script. Classify it with the table in §5 and pick a theme from §4.
2. Write a beat sheet: split the script into the beats in §3 and time each line
   at about 2.5 spoken words per second.
3. Build the scene in HTML with `kit/brand.css`, exposing `window.seek(t)` and
   `window.duration` (§8).
4. Render it with `kit/render.mjs`, append the end card `kit/end-card.html`, and
   check the rendered frames against the checklist in §9.

---

## 1. Brand rules for reels

### Assets — always from the repo, never redrawn

| Use                     | File                                                    |
| ----------------------- | ------------------------------------------------------- |
| DD mark on dark ground  | `apps/web/public/brand/dd-icon-white.svg`               |
| DD mark on light ground | `apps/web/public/brand/dd-icon-black.svg`               |
| Wordmark, dark ground   | `apps/web/public/brand/dealersdrive-wordmark-white.svg` |
| Wordmark, light ground  | `apps/web/public/brand/dealersdrive-wordmark-black.svg` |
| Rounded app tile        | `apps/web/public/brand/dd-icon-v2-512.png`              |
| Brand font (Manrope)    | `apps/web/src/lib/fonts/manrope-variable.woff2`         |
| Brand line              | "Discover. Connect. Drive."                             |

The mark and wordmark are never recoloured, stretched, outlined or given
effects other than opacity, scale and position. Keep clear space of at least
half the mark's height around them.

### Where the brand appears

- **Watermark**, every reel, the whole time: the small DD mark plus
  `dealers-drive.com` (or the Instagram handle) at 55 % opacity, bottom centre,
  above the Instagram UI (`.watermark` in `kit/brand.css`).
- **End card**, every reel, 2.5–3 s: `kit/end-card.html`. Mark, wordmark, brand
  line (its three words land one after another), website, "Follow for more". Change the button text with
  `--query "cta=Comment CHECKLIST"` when the reel ends on a comment keyword.
- **Mid-roll follow pill** (optional), at about 60 % of the runtime: the DD
  tile, "Dealers Drive", a "+". It slides in for 2 s and out again.

### Colour

Dealers Drive is a black-and-white brand: the product has no decorative hue.
Reels keep that ground and add **one accent per reel**, plus at most one
"answer" accent for the correct option. Accents are reel-only; they are not
product tokens.

| Role                    | Token             | Hex                   | Use                                                |
| ----------------------- | ----------------- | --------------------- | -------------------------------------------------- |
| Dark ground             | `ground-dark`     | `#0c0c0b`             | Default background (the brand's black)             |
| Dark panels             | `ground-dark-2/3` | `#151514` / `#1d1d1b` | Cards, road, HUD strips                            |
| Light ground            | `ground-light`    | `#f7f7f5`             | Light themes                                       |
| Ink                     | `ink`             | `#171716`             | Text on light ground                               |
| Muted                   | `grey`            | `#c9c7c1`             | Eyebrows and secondary text on dark                |
| Signal (default accent) | `signal`          | `#f5a524`             | Hooks, myths, warnings, "new tyre" highlights      |
| Clear (answer)          | `clear`           | `#4fd1c5`             | The correct answer, safe state, water, airflow     |
| Alert                   | `alert`           | `#f0443a`             | Danger, damage, skid marks, struck-through myths   |
| Go                      | `go`              | `#34c77b`             | Checks, "fixed", savings                           |
| DD blue                 | `dd-blue`         | `#315cf5`             | The product's only blue: links, the website, "you" |

### Type

Manrope only. Do not substitute condensed or serif display faces from the
reference reels.

| Role          | Size at 1080 × 1920 | Weight | Notes                                   |
| ------------- | ------------------- | ------ | --------------------------------------- |
| Headline      | 84–110 px           | 800    | Tracking −0.025em, at most 3 lines      |
| Big number    | 160–260 px          | 800    | Tabular figures; counts up or down      |
| Caption       | 56–64 px            | 800    | At most 2 lines, 2–5 words per chunk    |
| Eyebrow / tag | 28–34 px            | 700    | Uppercase, tracking 0.14em              |
| Label pill    | 26–32 px            | 800    | Uppercase, with a 2 px outline or fill  |
| Body (tips)   | 38–44 px            | 600    | Only in the tips theme; at most 3 lines |

### Frame and safe zones

- Canvas 1080 × 1920, 30 fps, H.264, yuv420p, 15–90 s (most land at 40–70 s).
- Keep text out of the top 220 px, the bottom 420 px and the right 140 px:
  Instagram's header, caption and buttons cover them. The bottom band is
  where the watermark sits, just above the caption area.
- Design the first frame as the cover image; the grid crops it to the centre
  1080 × 1440.

### Local context

The audience is in Tamil Nadu. Use km/h, litres, kilometres and ₹, Indian
road furniture, and **left-hand traffic**: on a top-down road the car drives in
the left lane and overtakes on the right. Use Indian examples (Swift, Innova,
Creta, a hatchback on a ghat road) by name, not by badge.

---

## 2. What every reference reel had in common

1. **A hook on screen in the first 2 seconds**: a myth headline, a direct
   question ("Clutch or handbrake?") or a striking number ("A tyre explodes at
   120").
2. **One persistent subject** that stays on screen while everything around it
   changes, with few hard cuts: the car on the road, the button, the gear
   lever.
3. **The hidden mechanism made visible**: a cutaway, an X-ray car, a zoom
   circle, a cross-section, slow motion.
4. **Numbers that move and mean something**: counters, live meters, and a
   relatable unit ("40 kJ = enough to boil a mug of water").
5. **An A/B proof**: the same car, the same hill, done both ways.
6. **A practical rule** the viewer can use tomorrow, often as a checklist.
7. **A call to action** (comment a keyword, send this to someone, follow), then
   **an end card or a loop** back to the opening frame for a rewatch.

---

## 3. The anatomy of a Dealers Drive reel

| Beat      | Time                  | What happens                                                      |
| --------- | --------------------- | ----------------------------------------------------------------- |
| Hook      | 0–2 s                 | Headline or question on screen, subject already moving            |
| Setup     | 2–8 s                 | Why it matters / what most people do                              |
| Mechanism | 8–60 % of the runtime | Show how it works, one idea per scene                             |
| Proof     | to 75 %               | A/B test, numbers, authority source card                          |
| Rule      | to 90 %               | The practical takeaway, checklist or recap                        |
| CTA       | last 3–4 s            | Comment keyword, share-to, or a question for the comments         |
| End card  | +2.5–3 s              | `kit/end-card.html` (or loop to the opening frame, then end card) |

Pacing: about 2.5 spoken words per second; a new visual change every 1.5–3 s;
nothing on screen for more than 4 s without movement. A 150-word script is
about 60 s.

---

## 4. Theme catalogue

Each theme lists where it came from (S-numbers, §10) and what it needs.
"In-house" means it can be rendered with the HTML kit alone.

### T1 — Night Road HUD _(the house style)_

- **From:** S1 (tyre blowout), S10 (new tyres front or back), S7 (night city).
- **Look:** brand-black ground, a top-down line-art car on a dark road with
  lane dashes scrolling; a HUD strip at the top: topic on the left
  ("TYRE BLOWOUT"), a live readout on the right ("SPEED 118 km/h", then the
  chapter name). Signal for danger and myths, clear for the right answer.
- **Devices:** header strip, myth → fact flip, path diagram (intended vs
  actual line), split-screen A/B, checklist, big counter.
- **Use for:** driving technique, safety, emergencies, tyres, braking,
  monsoon driving, ghat roads, highway habits.
- **Needs:** in-house.

### T2 — Numbered tips

- **From:** S8 (AC habits), S9 (what L means).
- **Look:** dark ground with a soft vertical gradient; eyebrow
  ("CAR AC · EXPLAINED"); two-tone headline (white + accent); each tip gets a
  number chip 01–05, a headline, one simple line diagram and a 2–3 line body;
  a recap screen listing all tips before the end card.
- **Use for:** "5 things to check", maintenance habits, document checklists,
  buying-a-used-car guides. **The easiest format to post daily.**
- **Needs:** in-house.

### T3 — A vs B experiment

- **From:** S2 (clutch vs handbrake), S7 (two riders), S14 (brand battle).
- **Look:** two labelled subjects (YOU vs FRIEND, or Petrol vs Diesel) side by
  side or stacked, same conditions, a question card at the top, a running
  score per subject (kJ, ₹, minutes), a verdict tag on each at the end.
  Light-ground version (flat illustration) or dark version (night city).
- **Use for:** comparisons, "who's right", petrol vs diesel vs CNG, manual vs
  automatic, new vs used, 1st owner vs 3rd owner.
- **Needs:** in-house (flat shapes); illustrated cars need SVG art.
- **Rule:** generic cars and colours. No manufacturer badges or brand colours as
  identity: say "Brand A" or name the model in text.

### T4 — Cutaway explainer with live meters

- **From:** S4 (AC recirculation), S13 (fuel nozzle), S12 (neutral downhill).
- **Look:** one cutaway object (car, nozzle, engine) and persistent
  instruments: a thermometer, a stopwatch, or a money HUD in a corner
  ("YOU PAID ₹ 4,980 / IN TANK FULL / AFTER CLICK +₹ 12"); a chapter tag in a
  corner ("● INSIDE THE NOZZLE"); a zoom circle for the hidden part; a
  "Diagram, simplified — not to scale" footnote.
- **Use for:** "what does this button do", fuel, AC, gears, dashboard warning
  lights, anything with a mechanism.
- **Needs:** in-house.

### T5 — Myth vs fact

- **From:** S10, S12, S6.
- **Look:** a MYTH tag over a headline that gets struck through in alert red,
  then flips to a FACT tag in clear. Works on top of T1, T3 or T4.
- **Use for:** any script that starts "Most people think…", "Never…",
  "Your dad says…".
- **Needs:** in-house.

### T6 — Quiz A/B/C

- **From:** S6 (why tyres are black).
- **Look:** a question headline; three answer chips (A/B/C) appear one by one,
  then shrink to a corner and stay; wrong answers are struck out as the script
  rules them out; the right one turns clear at the reveal. Ends on "Which one
  did you pick? Comment below".
- **Use for:** trivia, "why is X", "what does this symbol mean". Strong
  comment bait.
- **Needs:** in-house.

### T7 — Editorial list _(light)_

- **From:** S5 (5 repos).
- **Look:** light ground, the narration builds word by word as the headline
  (key words in DD blue or with a highlight box), a step pager (● ● ○ ○ ○),
  one card per item with a counter.
- **Use for:** market news, "top 5 used cars under ₹5 lakh", price lists,
  rankings, data from the Dealers Drive marketplace.
- **Needs:** in-house.

### T8 — Map fly-through _(music only)_

- **From:** S11 (car brands by country).
- **Look:** a map, the camera moving region to region, each region filling
  with a colour and a label, items popping in.
- **Use for:** Tamil Nadu districts (cars listed per district from the
  marketplace), "where your car was made", RTO codes. No voiceover needed.
- **Needs:** in-house with an SVG map; use names, not manufacturer logos.

### T9 — Car of the week _(listing reel)_ — template

- **From:** S15 (Maruti 800, "Drive through time"), reworked for listings: our
  first was the 2016 Range Rover Evoque.
- **Look:** vertical, on the white of the listing photos. A price hook
  ("A RANGE ROVER FOR ₹21 LAKH?") and a serif title over a tracking reveal of
  the side profile; on the beat drop, cuts every beat to camera moves across
  the exterior photos — pans along the body, push-ins on lamps and badges,
  pull-out reveals — with spec chips; then the price, a QR code to the listing
  and the logo.
- **Use for:** featuring one listed car, especially an aspirational one.
- **Needs:** the listing's own photos (with the dealer's agreement) and a music
  track. A ready template: `marketing/reels/templates/car-of-the-week/`.
- **Rules:** clean eased motion only, no shake or beat-bounce; exterior photos
  only; every spec from the listing; take the reel down when the car sells.
- **Learned:** cutting the car out to place it on a dark set needs an AI matte
  (white paint on a white studio defeats colour keying), and rotated
  "tilt your phone" framing and dark sets were rejected for listings in favour
  of vertical on white.

### T10 — Realistic 3D / X-ray

- **From:** S3 (pressure washer), S16 (tyre vs nail), S17 (speed bumps).
- **Look:** photoreal or clean 3D, the car going transparent to show springs,
  radiator or tyre layers, slow motion, measurement callouts, captions with a
  blue word box.
- **Use for:** high-effort reels where the mechanism must look real.
- **Needs:** generated footage (an AI video service, which costs credits) or
  a 3D tool. **Ask before using credits**; otherwise fall back to T4 with flat
  cutaways.

### T11 — Guess the winner _(race)_ — template

- **From:** our own _The fight for 2nd position_ reel (November 2026 customer
  sales), built on T1 and T3.
- **Look:** a title hook ("THE FIGHT FOR / **2ND** / POSITION"), three identical
  white top-down cars with a "?" over each, a race narrated with last year's
  figures (shown in grey under each car), and only the winner turning amber at
  the line while its number counts in.
- **Use for:** any "who sold / scored / grew the most" comparison of two to four
  brands or models: monthly sales, segment leaders, EV share.
- **Needs:** in-house. A ready template with its own voiceover and cover
  scripts: `marketing/reels/templates/guess-the-winner/`.
- **Rules:** mid-race lead changes are only for suspense and must follow the
  narration; the finishing order and gaps are always the real figures.

---

## 5. Choosing a theme for a script

| The script is…                                   | Theme                        | Caption style |
| ------------------------------------------------ | ---------------------------- | ------------- |
| A driving or safety technique                    | T1 Night Road HUD            | C4 or C1      |
| "X things to do / check / know"                  | T2 Numbered tips             | C3            |
| A comparison or "who is right"                   | T3 A vs B                    | C1            |
| How a part, button or system works               | T4 Cutaway + live meters     | C1 or C2      |
| A common belief that is wrong                    | T5 Myth vs fact on T1/T3/T4  | as the base   |
| A "why is…" trivia question                      | T6 Quiz                      | C3            |
| Market news, prices, rankings, marketplace data  | T7 Editorial list            | C4            |
| No voiceover, music-led                          | T8 Map or T9 Car of the week | none          |
| Needs to look photoreal and credits are approved | T10 3D                       | C1            |
| A head-to-head of figures: who sold the most     | T11 Guess the winner         | C1, few words |

When two fit, prefer the darker theme (T1, T2, T4): it is closest to the brand.
Vary the theme across the week so the grid does not repeat.

---

## 6. Devices library

Reusable building blocks; every theme above is a selection of these.

| Device               | What it is                                                                        | From       |
| -------------------- | --------------------------------------------------------------------------------- | ---------- |
| Header strip         | Topic on the left, live readout or chapter on the right, wide-tracked caps        | S1         |
| Chapter tag          | "● THE FIX" in a corner, changes per section                                      | S13        |
| Zoom circle          | Circular inset magnifying the hidden part, with a status pill (SLIPPING / LOCKED) | S4, S7     |
| Cutaway / X-ray      | The body goes transparent to show the part under it                               | S4, S17    |
| Live meter HUD       | Small stacked bars with numbers that update (₹ paid, fuel, temperature)           | S13        |
| Big counter          | A huge number counting to its value, with the unit small                          | S1, S6     |
| Relatable unit       | The number restated in everyday terms ("= 1 mug of boiling water")                | S2         |
| Callout pill         | A label with a thin leader line to the thing it names                             | S7, S10    |
| Myth strike → fact   | MYTH tag, strike-through in alert, flip to FACT                                   | S10        |
| A/B split            | Same scene twice, top/bottom or left/right, with a verdict on each                | S10, S14   |
| Path diagram         | Dashed intended line vs solid actual line, skid trails                            | S10        |
| Checklist            | Items tick in one by one (✓ go / ✗ alert)                                         | S1, S12    |
| Quiz chips           | A/B/C chips that stay on screen and get struck out                                | S6         |
| Source card          | A quote and its source in small text, for any number we did not measure           | S13        |
| Comment card         | A viewer's question shown as a comment, answered in the reel                      | S17        |
| Recap screen         | All tips listed 01–05 before the end card                                         | S8         |
| Mid-roll follow pill | Logo + name + "+" sliding in at about 60 %                                        | S10        |
| End card             | `kit/end-card.html`                                                               | S6, S7, S8 |

### Caption styles

| Style | Description                                                                           | From        |
| ----- | ------------------------------------------------------------------------------------- | ----------- |
| C1    | Word by word: white bold chunk, the current word on a signal box (`.caption .on`)     | S2, S4, S17 |
| C2    | The whole sentence dim, words turning white as they are spoken, key words underlined  | S13         |
| C3    | One short sentence under the visual, no highlight; the headline carries the structure | S8          |
| C4    | No subtitles: the headlines and labels carry the narration                            | S1, S10     |

Captions sit between y = 1240 and 1480, centred, never over the subject's key
part.

---

## 7. Calls to action that suit a used-car page

- **Comment keyword** for a lead magnet: "Comment CHECKLIST and I'll send you
  the used-car inspection checklist" (from S14's funnel).
- **Share-to**: "Send this to the friend who coasts in neutral downhill."
- **Opinion question**: "Team petrol or team diesel? Tell me in the comments."
- **Marketplace**: "Browse used cars from local dealers at
  dealers-drive.com" — only on reels about buying or selling.
- One CTA per reel. Put it on screen as text, not only in the voiceover.
- Never call Dealers Drive dealers "verified" as a group. Dealers are approved
  without document checks; only a dealer who has uploaded documents carries the
  Verified badge. "Verified" may describe that one dealer, never the platform.

---

## 8. Production

### Scene contract

A scene is one HTML file that links `kit/brand.css` and defines:

- `window.duration` — the length in seconds;
- `window.seek(t)` — draws the frame at time `t` (seconds) deterministically.
  No CSS transitions, `setTimeout` or `requestAnimationFrame`: everything is a
  function of `t`, so every frame renders the same way each time.

### Rendering

```bash
node marketing/reels/kit/render.mjs scene.html out/scene.mp4
node marketing/reels/kit/render.mjs marketing/reels/kit/end-card.html out/end.mp4
```

Options: `--seconds N`, `--fps 30`, `--query "cta=Comment CHECKLIST"`,
`--audio voiceover.mp3`. It needs Node, Playwright with Chromium, and ffmpeg.
Join a scene and the end card with ffmpeg's concat demuxer.

### Audio

Time the visuals to the script at 2.5 words per second and keep on-screen text
readable with the sound off: most viewers start muted. Music is added in
Instagram's editor, kept at 20–30 % under a voice.

**Voiceover.** The page's voice is ElevenLabs "Jessica" at speed 1.1:

- Generate the script as **one take** (or as few as possible): sentences
  generated one by one and joined with fixed gaps sound artificial.
- Request word timestamps (`/with-timestamps`) and drive the animation from
  them, rather than guessing times.
- Shorten every pause longer than about 0.3 s; a reel should have no silence
  between sentences. Fill action (a race, a reveal) with narration, not silence.
- No sound effects under the voice unless asked: low "hits" read as bumps.
- Spoken numbers may be rounded ("sixty-six thousand one hundred"); the screen
  shows the exact figure.
- The ElevenLabs free plan has no commercial licence, cannot use library voices
  (including Indian English ones) through the API, and asks for credit.

`templates/guess-the-winner/voiceover.mjs` does all of this for that template
and is the pattern to copy for others.

### Templates

A template is a scene plus scripts that turn a small `config.js` into a reel and
its cover. Templates live in `marketing/reels/templates/<name>/`, each with a
README. Work happens in a folder outside the repository; only the template is
committed.

| Template           | Theme | For                                                       |
| ------------------ | ----- | --------------------------------------------------------- |
| `guess-the-winner` | T11   | Head-to-head figures with a race hook                     |
| `car-of-the-week`  | T9    | One listing as a beat-cut reel with a price and QR ending |

---

## 9. Checklist before posting

- [ ] Hook readable in the first 2 s with the sound off
- [ ] DD watermark visible throughout; end card at the end
- [ ] One accent colour (plus at most one answer colour)
- [ ] Manrope only; no text in the top 220 px, bottom 420 px or right 140 px
- [ ] Left-hand traffic, km/h, ₹, litres
- [ ] No manufacturer logos or badges, no other channel's characters or names
- [ ] Every number is ours, simplified and labelled so, or its source is in the
      post's caption (the video carries no source credit)
- [ ] Voice: one continuous take, no gap longer than about 0.3 s, plan licence
      checked
- [ ] One CTA, on screen
- [ ] No "verified dealers" claim about the platform as a whole
- [ ] 1080 × 1920, 30 fps, H.264, under 90 s; first frame works as the cover

---

## 10. Reference index

The 17 reels studied, all 720 × 1280 with voiceover and music unless noted.
They are kept out of the repo; this is what each contributed.

| #   | Topic                              | Length | Style                              | Took from it                                          |
| --- | ---------------------------------- | ------ | ---------------------------------- | ----------------------------------------------------- |
| S1  | Tyre blowout at 120 km/h           | 45 s   | Night HUD, top-down car            | Header strip, two-reflex cards, checklist, loop       |
| S2  | Clutch or handbrake on a hill      | 36 s   | Flat light illustration, two cars  | YOU vs FRIEND, karaoke captions, relatable unit       |
| S3  | Pressure-washing the radiator      | 26 s   | 3D character, macro camera         | Habit → hidden damage → consequence                   |
| S4  | The AC recirculation button        | 66 s   | Warm flat cutaway                  | Thermometer, zoom circle, stopwatch race, caveat      |
| S5  | Five GitHub repos (non-auto)       | 67 s   | Light editorial list               | Word-by-word headline, step pager, comment keyword    |
| S6  | Why tyres are black                | 48 s   | Photoreal 3D quiz                  | A/B/C chips, "which did you pick?", brand end card    |
| S7  | Half clutch in traffic             | 88 s   | Night city flat, two riders        | Zoom circle with status pill, callout pills, timers   |
| S8  | Using your car AC properly         | 64 s   | Navy numbered tips                 | 01–05 structure, recap screen, end card               |
| S9  | What L means in an automatic       | 69 s   | Low-poly 3D split screen           | Scene on top, control below, five situations          |
| S10 | New tyres front or back            | 60 s   | Dark top-down, orange accent       | Myth → fact strike, wet-track A/B, share-to CTA       |
| S11 | Car brands by country (music only) | 62 s   | Map fly-through                    | Region fills and pop-ins                              |
| S12 | Neutral downhill burns more fuel   | 72 s   | Low-poly 3D at dusk                | 0.8 → 0.0 L/h readout, ✗/✓ checklists, flashback tag  |
| S13 | Stop squeezing after the click     | 48 s   | Dark flat diagram + money HUD      | Live meters, chapter tag, source card, "not to scale" |
| S14 | Toyota vs Honda                    | 77 s   | Red vs blue battle, comic stickers | Balance scale, "team X?" question, lead-magnet funnel |
| S15 | Maruti 800 portrait (music only)   | 13 s   | Cinematic 3D, sideways frame       | Car portrait, detail shots, serif title               |
| S16 | Tyre vs nail (music only)          | 46 s   | Clean 3D cutaway, false colours    | Layered cutaway, slow-motion puncture                 |
| S17 | Going over speed bumps             | 95 s   | Photoreal 3D X-ray                 | Glowing springs, measurements, viewer comment card    |
