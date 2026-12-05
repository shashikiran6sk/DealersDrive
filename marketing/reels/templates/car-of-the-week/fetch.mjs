import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadPlaywright } from '../../kit/browser.mjs';

const USAGE = 'usage: node fetch.mjs <listing-url> <work-dir>';
const HERE = dirname(fileURLToPath(import.meta.url));
const SPEC_KEYS = [
  'Make',
  'Model',
  'Variant',
  'Manufacturing year',
  'Registered at',
  'Fuel',
  'Transmission',
  'Body type',
  'Kilometres driven',
  'Owners',
  'Colour',
  'Insurance',
];

function parseArgs(argv) {
  const [url, work] = argv;
  if (!url || !work || !/^https:\/\/www\.dealers-drive\.com\/car\//.test(url))
    throw new Error(USAGE);
  return { url, work: resolve(work) };
}

async function readListing(page, url) {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(1200);
  return page.evaluate((keys) => {
    const text = document.querySelector('main').innerText;
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const specs = {};
    keys.forEach((k) => {
      const i = lines.indexOf(k);
      if (i >= 0 && lines[i + 1]) specs[k] = lines[i + 1];
    });
    const count = Number((text.match(/1 \/ (\d+) · view all/) || [])[1] || 0);
    const ids = [];
    document.querySelectorAll('main img').forEach((img) => {
      const m = (img.currentSrc || img.src).match(/by-media\/([0-9a-f-]{36})\//);
      if (m && !ids.includes(m[1])) ids.push(m[1]);
    });
    const price =
      (text.match(/DEALER PRICE\s*\n\s*(₹[\d,]+)/) || [])[1] ||
      (text.match(/₹[\d,]+/) || [])[0] ||
      '';
    const dealer = (text.match(/SOLD BY\s*\n\s*([^\n]+)/) || [])[1] || '';
    const title = document.querySelector('h1')?.innerText.replace(/\s+/g, ' ').trim() || '';
    return { title, price, dealer, specs, count, ids };
  }, SPEC_KEYS);
}

async function download(id, target) {
  for (const size of [1600, 1024]) {
    const response = await fetch(`https://api.dealers-drive.com/media/by-media/${id}/${size}.webp`);
    if (response.ok) {
      writeFileSync(target, Buffer.from(await response.arrayBuffer()));
      return size;
    }
  }
  throw new Error(`photo ${id} could not be downloaded`);
}

async function contactSheet(browser, work, count) {
  const cells = Array.from(
    { length: count },
    (_, i) => `<figure><img src="photos/p${i}.webp"><figcaption>photo ${i}</figcaption></figure>`,
  ).join('');
  const html = `<!doctype html><html><head><style>body{margin:0;background:#fff;font:700 22px sans-serif;display:grid;grid-template-columns:repeat(5,320px);gap:12px;padding:12px}
    figure{margin:0}img{width:320px;height:240px;object-fit:contain;background:#f6f6f6;border-radius:10px}figcaption{padding:6px 2px}</style></head><body>${cells}</body></html>`;
  const sheet = join(work, '.contact.html');
  writeFileSync(sheet, html);
  const page = await browser.newPage({ viewport: { width: 1712, height: 300 } });
  await page.goto(`file://${sheet}`);
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(work, 'contact.png'), fullPage: true });
  await page.close();
}

async function main() {
  const { url, work } = parseArgs(process.argv.slice(2));
  mkdirSync(join(work, 'photos'), { recursive: true });
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const listing = await readListing(page, url);
    const ids = listing.ids.slice(0, listing.count || listing.ids.length);
    for (const [i, id] of ids.entries()) await download(id, join(work, 'photos', `p${i}.webp`));
    await contactSheet(browser, work, ids.length);
    writeFileSync(join(work, 'listing.json'), JSON.stringify({ url, ...listing, ids }, null, 2));
    execFileSync(
      'npx',
      ['-y', 'qrcode@1.5.4', '-t', 'png', '-w', '1060', '-e', 'Q', '-o', join(work, 'qr.png'), url],
      { stdio: 'ignore' },
    );
    if (!existsSync(join(work, 'config.js')))
      copyFileSync(join(HERE, 'config.js'), join(work, 'config.js'));
    console.log(`${listing.title} · ${listing.price} · ${listing.dealer}`);
    console.log(
      `${ids.length} photos → ${join(work, 'photos')}; contact sheet → ${join(work, 'contact.png')}`,
    );
    console.log(`QR → ${join(work, 'qr.png')}; details → ${join(work, 'listing.json')}`);
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
