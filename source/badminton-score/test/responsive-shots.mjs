import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);
const pw = require(path.join(process.env.HOME || '', '.dsh/profiles/desktop/node_modules/playwright-core'));
const { chromium } = pw;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const sizes = [
  [320, 568],
  [360, 640],
  [390, 700],
  [390, 844],
  [430, 932],
  [844, 390]
];
const url = pathToFileURL(path.join(projectDir, 'dist/index.html')).href;
for (const [w, h] of sizes) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  await page.goto(url);
  await page.waitForFunction(() => typeof window.__badminton === 'object');
  await page.evaluate(() => window.__badminton.dispatch({ type: 'point', side: 0 }));
  await page.screenshot({ path: path.join(projectDir, '.studio/responsive', `${w}x${h}.png`) });
  if (w < h) {
    await page.mouse.click(w * 0.12, h * 0.04);
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(projectDir, '.studio/responsive', `${w}x${h}-settings.png`) });
  }
  console.log(`${w}x${h} saved`);
  await page.close();
}
await browser.close();
