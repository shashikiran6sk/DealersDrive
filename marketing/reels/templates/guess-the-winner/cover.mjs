import { resolve } from 'node:path';

import { loadPlaywright } from '../../kit/browser.mjs';

const work = resolve(process.argv[2] ?? '.');
const scene = new URL('./scene.html', import.meta.url);
scene.search = `work=${work}`;

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto(scene.href);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    window.seek(window.TIMINGS.guess - 0.05);
    const q = (selector) => document.querySelector(selector);
    const show = (el, transform) => {
      el.style.opacity = 1;
      el.style.visibility = 'visible';
      el.style.transform = transform;
    };
    show(q('#title'), 'none');
    q('#tq').setAttribute('stroke-dashoffset', 0);
    q('#tq').setAttribute('fill-opacity', 1);
    document.querySelectorAll('.q').forEach((el) => show(el, 'none'));
    document.querySelectorAll('.tag').forEach((el) => show(el, 'translateX(-50%)'));
    document.querySelectorAll('.num').forEach((el) => (el.style.opacity = 0));
    q('#capText').textContent = window.REEL.coverCaption ?? 'GUESS THE WINNER';
    show(q('#caption'), 'none');
    q('#caption').style.top = '1300px';
    Object.assign(q('#hud').style, {
      top: '300px',
      left: '0',
      width: '1080px',
      textAlign: 'center',
      fontSize: '32px',
      color: '#fff',
    });
  });
  const out = resolve(work, 'cover.png');
  await page.screenshot({ path: out });
  console.log(`wrote ${out}`);
} finally {
  await browser.close();
}
