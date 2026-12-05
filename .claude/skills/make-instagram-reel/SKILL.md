---
name: make-instagram-reel
description: Turn a script into a branded 1080×1920 Instagram reel for the Dealers Drive page — classify the script, choose a theme from the reel style guide, build an HTML scene, render it to MP4 with the Dealers Drive watermark and end card. Use whenever the user shares a reel script, asks for a reel or short video, or asks which animation or theme suits a script.
---

# Make an Instagram reel from a script

The rules, themes and devices are in `marketing/reels/STYLE-GUIDE.md`. Read it
in full first; this skill is only the order of work.

## 1. Choose

1. Classify the script with §5 of the style guide and pick one theme from §4.
   Say which theme and why in one or two sentences, and name the runner-up.
2. If the theme needs footage the kit cannot draw (T9 car photos, T10 3D),
   say so and ask before spending credits on a generation service. Offer the
   in-house fallback.

3. If a template in `marketing/reels/templates/` fits (§8 of the guide), use it:
   its README is the whole procedure, and the steps below are already built in.

## 2. Plan

Write a beat sheet: hook, setup, mechanism, proof, rule, CTA, end card (§3).
Time each line at about 2.5 words per second, and list for each beat the
on-screen text, the visual and the device from §6.

## 3. Build

- One HTML scene per reel, linking `marketing/reels/kit/brand.css`, using only
  the brand assets listed in §1 of the guide (relative paths into
  `apps/web/public/brand`).
- Define `window.duration` and a deterministic `window.seek(t)`: no CSS
  transitions or timers.
- Work in the scratchpad, not in the repo: reels are not committed.

## 4. Render and check

```bash
node marketing/reels/kit/render.mjs scene.html out/reel.mp4
node marketing/reels/kit/render.mjs marketing/reels/kit/end-card.html out/end.mp4
```

Concatenate the two with ffmpeg. Pull frames at the hook, every beat change and
the end, look at them, and go through the checklist in §9 of the guide before
sending the MP4 to the user.
