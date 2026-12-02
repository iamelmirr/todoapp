// Renders the app icon set from SVG with Playwright. Run: node scripts/make-icons.cjs
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const root = path.resolve(__dirname, '..');
const fontUrl = 'file://' + path.join(root, 'node_modules/@expo-google-fonts/fraunces/400Regular_Italic/Fraunces_400Regular_Italic.ttf');
const GREEN_A = '#1D4B3D', GREEN_B = '#0F2B22', GOLD = '#D9AE62', CREAM = '#F5EFE3';

// 8-point star (two squares) centred at 512,512
const star = (r, stroke, color, fill = 'none') => {
  const a = r / Math.SQRT2;
  return `<g fill="${fill}" stroke="${color}" stroke-width="${stroke}" stroke-linejoin="round">
    <rect x="${512 - a}" y="${512 - a}" width="${2 * a}" height="${2 * a}"/>
    <rect x="${512 - a}" y="${512 - a}" width="${2 * a}" height="${2 * a}" transform="rotate(45 512 512)"/>
  </g>`;
};
const amp = (size, color) =>
  `<text x="512" y="${512 + size * 0.33}" text-anchor="middle" font-family="F" font-style="italic" font-size="${size}" fill="${color}">&amp;</text>`;

const bg = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${GREEN_A}"/><stop offset="1" stop-color="${GREEN_B}"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#g)"/>`;

const icons = {
  'icon.png': { size: 1024, svg: `${bg}${star(330, 22, GOLD)}${star(250, 6, 'rgba(217,174,98,0.35)')}${amp(380, CREAM)}` },
  'android-icon-background.png': { size: 1024, svg: bg },
  // adaptive foreground: keep inside the 66% safe zone
  'android-icon-foreground.png': { size: 1024, svg: `<g transform="translate(512 512) scale(0.62) translate(-512 -512)">${star(330, 24, GOLD)}${amp(380, CREAM)}</g>` },
  'android-icon-monochrome.png': { size: 1024, svg: `<g transform="translate(512 512) scale(0.62) translate(-512 -512)">${star(330, 26, '#000')}${amp(380, '#000')}</g>` },
  'splash-icon.png': { size: 1024, svg: `${star(330, 22, GOLD)}${star(250, 6, 'rgba(184,135,58,0.45)')}${amp(380, '#1F5C4A')}` },
  'favicon.png': { size: 96, svg: `${bg}${star(360, 40, GOLD)}${amp(440, CREAM)}` },
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const [name, { size, svg }] of Object.entries(icons)) {
    const html = `<html><head><style>@font-face{font-family:F;font-style:italic;src:url('${fontUrl}')}html,body{margin:0;background:transparent}</style></head>
      <body><svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">${svg}</svg></body></html>`;
    await page.setViewportSize({ width: size, height: size });
    // load from a file:// page so the local font file is allowed
    const tmp = path.join(require('os').tmpdir(), `ae-icon-${process.pid}.html`);
    fs.writeFileSync(tmp, html);
    await page.goto('file://' + tmp);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(root, 'assets', name), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
    console.log('wrote', name);
  }
  await browser.close();
})();
