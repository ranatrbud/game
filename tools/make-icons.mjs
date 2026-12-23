// Paints the app icons with the game's own brushes: npm run icons
// Needs Playwright with Chromium, which nothing else in the project does.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const load = createRequire(process.env.PLAYWRIGHT_FROM ?? '/');
const { chromium } = load('playwright');
const OUT = fileURLToPath(new URL('../public/icons/', import.meta.url));

// name, size, and how much of the picture is kept clear at the edges
const ICONS = [['icon-180', 180, 0], ['icon-192', 192, 0], ['icon-512', 512, 0], ['icon-maskable-512', 512, 0.1]];

const { server, port } = await serve(0);
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`http://localhost:${port}/fonts/OFL.txt`);
const shots = await page.evaluate(async (icons) => {
  const { paintIcon } = await import('/js/ui/logo.js');
  return icons.map(([, size, room]) => {
    const el = document.createElement('canvas');
    el.width = el.height = size;
    const c = el.getContext('2d');
    c.scale(size / 512, size / 512);
    paintIcon(c, room);
    return el.toDataURL('image/png');
  });
}, ICONS);
ICONS.forEach(([name], i) => writeFileSync(`${OUT}${name}.png`, Buffer.from(shots[i].split(',')[1], 'base64')));
await browser.close();
server.close();
console.log(ICONS.map(([name, size]) => `${name}.png ${size}`).join('\n'));
