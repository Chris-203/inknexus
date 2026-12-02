// Renders the iPhone launch images in public/splash/ from public/favicon.svg: the icon's mark, without its tile, in the
// middle of Sumi Ink's background, the default theme, for each iPhone screen size. Run it again after changing the icon
// or the default theme:
//
//   node scripts/splash.mjs
//
// It prints the <link> tags for index.html. Uses the installed Chrome, or the browser at CHROME when that is set.
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const BG = '#0D0D14';
const ICON = 128;
/** iPhone screens in points, portrait, with their pixel ratio. */
const SCREENS = [
  [440, 956, 3],
  [420, 912, 3],
  [402, 874, 3],
  [430, 932, 3],
  [393, 852, 3],
  [428, 926, 3],
  [390, 844, 3],
  [375, 812, 3],
  [414, 896, 3],
  [414, 896, 2],
  [414, 736, 3],
  [375, 667, 2],
  [320, 568, 2],
];

// The icon's tile is a slightly different dark than the background, so only the mark goes on the launch screen.
const svg = (await readFile('public/favicon.svg', 'utf8')).replace(/<rect[^>]*\/>/, '');
const html = `<body style="margin:0;height:100vh;display:grid;place-items:center;background:${BG}"><img width="${ICON}" src="data:image/svg+xml,${encodeURIComponent(svg)}">`;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' });
await mkdir('public/splash', { recursive: true });
for (const [w, h, r] of SCREENS) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: r });
  await page.setContent(html);
  const file = `/splash/${w * r}x${h * r}.png`;
  await page.screenshot({ path: `public${file}` });
  await page.close();
  console.log(
    `<link rel="apple-touch-startup-image" href="${file}" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)">`,
  );
}
await browser.close();
