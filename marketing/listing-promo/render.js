const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const [, , out = 'frames', fps = '30', only] = process.argv;
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.resolve(process.env.PAGE || 'index.html'));
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await p.evaluate(() => window.fitAll());
  const dur = await p.evaluate(() => window.DURATION);
  const times = only
    ? only.split(',').map(Number)
    : Array.from({ length: Math.round(dur * fps) }, (_, i) => i / fps);
  for (let i = 0; i < times.length; i++) {
    await p.evaluate((t) => window.seek(t), times[i]);
    const name = only ? `t${times[i].toFixed(2)}.jpg` : `f${String(i).padStart(4, '0')}.jpg`;
    await p.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 94 });
  }
  await b.close();
})();
