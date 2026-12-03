import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import vm from 'node:vm';

const USAGE = 'usage: node voiceover.mjs <work-dir> [--alignment elevenlabs.json]';
const LEAD_IN = 0.25;
const FADE = 0.012;
const SILENCE_DB = -40;

function parseArgs(argv) {
  const [work, ...rest] = argv;
  if (!work) throw new Error(USAGE);
  const options = { work: resolve(work), alignment: undefined };
  for (let i = 0; i < rest.length; i += 2) {
    if (rest[i] === '--alignment') options.alignment = resolve(rest[i + 1]);
    else throw new Error(`unknown option ${rest[i]}\n${USAGE}`);
  }
  return options;
}

function loadReel(work) {
  const sandbox = { window: {} };
  vm.runInNewContext(readFileSync(join(work, 'config.js'), 'utf8'), sandbox);
  if (!sandbox.window.REEL) throw new Error('config.js must set window.REEL');
  return sandbox.window.REEL;
}

function synthesize(voice, out) {
  const body = {
    text: voice.text,
    model_id: voice.model,
    voice_settings: { speed: voice.speed, stability: 0.4, similarity_boost: 0.75, style: 0.3 },
  };
  const request = join(out, '.elevenlabs-request.json');
  writeFileSync(request, JSON.stringify(body));
  const target = join(out, 'elevenlabs.json');
  const status = execFileSync('curl', [
    '-sS',
    '--max-time',
    '120',
    '-X',
    'POST',
    `https://api.elevenlabs.io/v1/text-to-speech/${voice.voiceId}/with-timestamps?output_format=mp3_44100_128`,
    '-H',
    `xi-api-key: ${process.env.ELEVENLABS_API_KEY ?? 'proxy-injected'}`,
    '-H',
    'Content-Type: application/json',
    '--data',
    `@${request}`,
    '-o',
    target,
    '-w',
    '%{http_code}',
  ]).toString();
  if (status !== '200')
    throw new Error(`ElevenLabs answered ${status}: ${readFileSync(target, 'utf8').slice(0, 400)}`);
  return target;
}

function words(alignment) {
  const list = [];
  let current = '';
  let start = 0;
  alignment.characters.forEach((character, i) => {
    if (/\s/.test(character)) {
      if (current) list.push({ word: current, at: start });
      current = '';
    } else {
      if (!current) start = alignment.character_start_times_seconds[i];
      current += character;
    }
  });
  if (current) list.push({ word: current, at: start });
  return list;
}

function detect(wav) {
  const run = spawnSync('ffmpeg', [
    '-i',
    wav,
    '-af',
    `silencedetect=noise=${SILENCE_DB}dB:d=0.2`,
    '-f',
    'null',
    '-',
  ]);
  const result = run.stderr.toString();
  const starts = [...result.matchAll(/silence_start: ([0-9.]+)/g)].map((m) => Number(m[1]));
  const ends = [...result.matchAll(/silence_end: ([0-9.]+)/g)].map((m) => Number(m[1]));
  return starts.map((s, i) => [s, ends[i]]).filter(([, e]) => e !== undefined);
}

function duration(file) {
  return Number(
    execFileSync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'csv=p=0',
      file,
    ]).toString(),
  );
}

function tighten(wav, out, maxPause) {
  const total = duration(wav);
  const cuts = detect(wav)
    .filter(([s, e]) => e < total - 0.05 && e - s > maxPause)
    .map(([s, e]) => [s + maxPause / 2, e - maxPause / 2]);
  const pieces = [];
  let from = 0;
  for (const [c0, c1] of cuts) {
    pieces.push([from, c0]);
    from = c1;
  }
  pieces.push([from, total]);
  const filters = pieces.map(([a, b], i) => {
    const len = b - a;
    return `[0:a]atrim=${a}:${b},asetpts=PTS-STARTPTS,afade=t=in:d=${FADE},afade=t=out:st=${Math.max(0, len - FADE)}:d=${FADE}[p${i}]`;
  });
  const joined = pieces.map((_, i) => `[p${i}]`).join('');
  const delay = Math.round(LEAD_IN * 1000);
  filters.push(`${joined}concat=n=${pieces.length}:v=0:a=1,adelay=${delay}|${delay}[out]`);
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-i',
    wav,
    '-filter_complex',
    filters.join(';'),
    '-map',
    '[out]',
    '-ac',
    '1',
    '-ar',
    '44100',
    out,
  ]);
  return (t) =>
    LEAD_IN +
    t -
    cuts.filter(([, c1]) => c1 <= t + 1e-6).reduce((sum, [c0, c1]) => sum + (c1 - c0), 0);
}

function matchCues(cues, list) {
  const timings = {};
  let from = 0;
  for (const [key, word] of cues) {
    const index = list.findIndex((w, i) => i >= from && w.word === word);
    if (index < 0)
      throw new Error(
        `cue "${key}": the word "${word}" was not found after word ${from} of the script`,
      );
    timings[key] = Number(list[index].at.toFixed(3));
    from = index + 1;
  }
  return timings;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const reel = loadReel(options.work);
  const response = options.alignment ?? synthesize(reel.voice, options.work);
  const data = JSON.parse(readFileSync(response, 'utf8'));
  if (!data.audio_base64 || !data.alignment)
    throw new Error(`${response} is not an ElevenLabs with-timestamps response`);

  const mp3 = join(options.work, 'voice-raw.mp3');
  const raw = join(options.work, 'voice-raw.wav');
  const voice = join(options.work, 'voice.wav');
  writeFileSync(mp3, Buffer.from(data.audio_base64, 'base64'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp3, '-ac', '1', '-ar', '44100', raw]);

  const remap = tighten(raw, voice, reel.voice.maxPause ?? 0.28);
  const list = words(data.alignment).map((w) => ({ word: w.word, at: remap(w.at) }));
  const timings = matchCues(reel.cues, list);
  timings.end = Number(duration(voice).toFixed(3));

  const lines = Object.entries(timings).map(([key, at]) => `  ${key}: ${at},`);
  writeFileSync(join(options.work, 'timings.js'), `window.TIMINGS = {\n${lines.join('\n')}\n};\n`);
  writeFileSync(join(options.work, 'words.json'), JSON.stringify(list, null, 1));
  console.log(`voice ${timings.end}s → ${voice}`);
  for (const [key, at] of Object.entries(timings))
    console.log(`  ${key.padEnd(10)} ${at.toFixed(2)}`);
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
