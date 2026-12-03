import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const USAGE =
  'usage: node render.mjs <scene.html> <out.mp4> [--seconds N] [--fps 30] [--query "a=b&c=d"] [--audio track.mp3]';

function parseArgs(argv) {
  const [scene, out, ...rest] = argv;
  if (!scene || !out) throw new Error(USAGE);
  const options = { scene, out, fps: 30, seconds: undefined, query: '', audio: undefined };
  for (let i = 0; i < rest.length; i += 2) {
    const key = rest[i].replace(/^--/, '');
    const value = rest[i + 1];
    if (value === undefined) throw new Error(`missing value for --${key}\n${USAGE}`);
    if (key === 'fps' || key === 'seconds') options[key] = Number(value);
    else if (key === 'query' || key === 'audio') options[key] = value;
    else throw new Error(`unknown option --${key}\n${USAGE}`);
  }
  return options;
}

function loadPlaywright() {
  const require = createRequire(import.meta.url);
  const candidates = ['playwright', ...(process.env.NODE_PATH ?? '').split(':').filter(Boolean)];
  for (const candidate of candidates) {
    try {
      return candidate === 'playwright'
        ? require('playwright')
        : require(join(candidate, 'playwright'));
    } catch {
      continue;
    }
  }
  throw new Error(
    'playwright is not installed: npm i -g playwright && npx playwright install chromium',
  );
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const { chromium } = loadPlaywright();
  const out = resolve(options.out);
  const frames = mkdtempSync(join(dirname(out), '.frames-'));

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    const url = pathToFileURL(resolve(options.scene));
    url.search = options.query;
    await page.goto(url.href);
    await page.evaluate(() => document.fonts.ready);

    const declared = await page.evaluate(() => window.duration);
    const seconds = options.seconds ?? declared;
    if (!seconds) throw new Error('give --seconds or set window.duration in the scene');

    const total = Math.round(seconds * options.fps);
    for (let i = 0; i < total; i += 1) {
      await page.evaluate((t) => window.seek(t), i / options.fps);
      await page.screenshot({ path: join(frames, `${String(i).padStart(5, '0')}.png`) });
    }

    const args = ['-y', '-loglevel', 'error', '-framerate', String(options.fps)];
    args.push('-i', join(frames, '%05d.png'));
    if (options.audio) args.push('-i', options.audio, '-c:a', 'aac', '-b:a', '192k', '-shortest');
    args.push(
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-crf',
      '18',
      '-movflags',
      '+faststart',
      out,
    );
    execFileSync('ffmpeg', args);
    console.log(`wrote ${out} (${total} frames, ${seconds}s at ${options.fps}fps)`);
  } finally {
    await browser.close();
    rmSync(frames, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
