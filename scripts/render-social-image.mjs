// Renders public/og-pam.png, the Open Graph and Twitter image of every page
// (astro.config.mjs), with headless Chrome: 1200x630, the site's dark tokens
// on a solid background, the self-hosted fonts and the PAM mark.
//
//   npm run render:social-image
//
// CHROME_BIN picks the browser; CHROME_FLAGS adds flags, for example
// CHROME_FLAGS=--no-sandbox where Chrome's sandbox cannot start (containers).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const width = 1200;
const height = 630;
const root = new URL('../', import.meta.url);
const output = fileURLToPath(new URL('public/og-pam.png', root));
const font = (file) => new URL(`src/assets/fonts/${file}`, root).href;
const mark = readFileSync(new URL('src/assets/pam-mark.svg', root), 'utf8')
  .replace(/<title>[^<]*<\/title>/, '')
  .replace('role="img" aria-label="PAM"', 'aria-hidden="true"');

// Colors are the dark tokens of src/styles/pam.css.
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
@font-face { font-family: 'Inter'; font-weight: 400 700; src: url('${font('inter-latin.woff2')}') format('woff2'); }
@font-face { font-family: 'Bricolage Grotesque'; font-weight: 500 800; font-stretch: 75% 100%; src: url('${font('bricolage-grotesque-latin.woff2')}') format('woff2'); }
@font-face { font-family: 'JetBrains Mono'; font-weight: 400 600; src: url('${font('jetbrains-mono-latin.woff2')}') format('woff2'); }
html, body { margin: 0; }
body { width: ${width}px; height: ${height}px; overflow: hidden; background: #0e0e0c; color: #f2f1ec; font-family: 'Inter', sans-serif; }
.card { box-sizing: border-box; width: 100%; height: 100%; padding: 64px 80px 56px; display: grid; grid-template-columns: 1fr 280px; grid-template-rows: auto 1fr auto; column-gap: 48px; }
.brand { grid-column: 1 / -1; display: flex; align-items: center; gap: 16px; font: 800 50px/1 'Bricolage Grotesque'; letter-spacing: -0.02em; }
.brand svg { width: 58px; height: 58px; }
.copy { align-self: center; }
h1 { margin: 0; font: 800 108px/0.98 'Bricolage Grotesque'; letter-spacing: -0.035em; }
h1 span { color: #ff5a2a; }
p { margin: 26px 0 0; font: 400 31px/1.35 'Inter'; color: #d5d3cc; }
.mascot { align-self: center; justify-self: end; }
.mascot svg { display: block; width: 260px; height: 260px; transform: rotate(6deg); }
.footer { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center; padding-top: 24px; border-top: 1px solid #282723; font: 500 25px/1 'JetBrains Mono'; font-variant-ligatures: none; color: #d5d3cc; }
.footer b { font-weight: 500; color: #ff5a2a; }
</style>
</head>
<body>
<div class="card">
  <div class="brand">${mark}<span>pam</span></div>
  <div class="copy">
    <h1>PHP, always<br>in <span>memory.</span></h1>
    <p>A persistent PHP runtime written in C.<br>Servers, Laravel, native mobile and desktop.</p>
  </div>
  <div class="mascot">${mark}</div>
  <div class="footer"><span><b>$</b> curl -fsSL https://pamphp.com/install | sh</span><span>pamphp.com</span></div>
</div>
</body>
</html>
`;

const browsers = process.env.CHROME_BIN ? [process.env.CHROME_BIN] : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'];
const flags = (process.env.CHROME_FLAGS ?? '').split(/\s+/).filter(Boolean);
const work = mkdtempSync(join(tmpdir(), 'pam-social-image-'));
try {
  const page = join(work, 'index.html');
  writeFileSync(page, html);
  let rendered = false;
  for (const browser of browsers) {
    try {
      execFileSync(browser, [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--force-device-scale-factor=1',
        `--window-size=${width},${height}`,
        // Waits for the fonts before the screenshot.
        '--virtual-time-budget=10000',
        `--screenshot=${output}`,
        ...flags,
        new URL(`file://${page}`).href,
      ], { stdio: ['ignore', 'ignore', 'pipe'] });
      rendered = true;
      break;
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw new Error(`${browser} could not render the image:\n${error.stderr ?? error.message}`);
      }
    }
  }
  if (!rendered) {
    throw new Error(`no Chrome or Chromium found (tried ${browsers.join(', ')}); set CHROME_BIN`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

const png = readFileSync(output);
const size = png.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? [png.readUInt32BE(16), png.readUInt32BE(20)] : [];
if (size[0] !== width || size[1] !== height) {
  throw new Error(`public/og-pam.png is ${size.join('x') || 'not a PNG'}, expected ${width}x${height}`);
}
console.log(`Wrote public/og-pam.png (${width}x${height}, ${png.length} bytes).`);
