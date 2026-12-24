// Regenerates the template thumbnails. Usage: node store-studio/scripts/previews.mjs <dev server URL>
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {chromium} = createRequire(import.meta.url)('playwright');
const base = process.argv[2] ?? 'http://localhost:5180';
const browser = await chromium.launch();
await Promise.all(['dune', 'parade', 'courtside', 'ribbon', 'halo', 'remix'].map(async id => {
  const page = await browser.newPage({viewport: {width: 1440, height: 1080}, deviceScaleFactor: 0.8334});
  await page.goto(`${base}/store.html?template=${id}`);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  await page.screenshot({path: fileURLToPath(new URL(`../public/previews/${id}.jpg`, import.meta.url)), type: 'jpeg', quality: 80});
}));
await browser.close();
