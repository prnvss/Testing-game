// Regenerates the template and block pictures. Usage: node store-studio/scripts/previews.mjs <dev server URL> [only files matching this]
import {mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {SECTIONS} from '../src/storefront/sections.ts';
const {chromium} = createRequire(import.meta.url)('playwright');
const base = process.argv[2] ?? 'http://localhost:5180';
const at = p => fileURLToPath(new URL(`../public/previews/${p}`, import.meta.url));
mkdirSync(at('blocks'), {recursive: true});
const jobs = [
  ...['aldwin', 'osteria', 'carrow', 'dune', 'parade', 'courtside', 'ribbon', 'halo', 'iris', 'cirrus', 'avenue', 'playhouse', 'supper', 'haven', 'remix', 'linden', 'prism', 'aster', 'koi', 'stacked', 'monolith', 'kindred', 'spectrum'].map(id => ({url: `store.html?template=${id}`, file: `${id}.jpg`, h: 1080, scale: 0.8334, wait: 3200})),
  ...SECTIONS.flatMap(d => d.styles.filter(s => !s.old).map(s => ({url: `preview.html?block=${d.type}/${s.id}`, file: `blocks/${d.type}-${s.id}.jpg`, h: 960, scale: 0.36, wait: 700}))),
].filter(j => new RegExp(process.argv[3] ?? '').test(j.file));
const browser = await chromium.launch();
await Promise.all(Array.from({length: 6}, async () => {
  for (let job; (job = jobs.shift());) {
    const page = await browser.newPage({viewport: {width: 1440, height: job.h}, deviceScaleFactor: job.scale});
    await page.goto(`${base}/${job.url}`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(job.wait);
    // A thin block, such as a menu, gets a closer crop so you can tell what it is.
    const clip = job.file.startsWith('blocks/') ? await page.evaluate(() => {
      const host = document.getElementById('store');
      const el = host.shadowRoot.querySelector('.s');
      const whole = el.matches('.header-capsule,.newsletter-morph,.header-strip,.header-tint,.header-night,.header-brush,.header-diner,.header-mono,.header-care,.header-classic,.header-twoline,.statement-bar,.statement-invite,.stats-icons,.stats-bars,.statement-promo,.tiles-rounds,.tiles-promos,.tiles-quad,.perks-band,.perks-gems,.perks-dusk,.perks-discs,.stats-boxed,.stats-soft,.stats-ruled,.logos-labelled,.footer');
      const tall = el.offsetHeight, wide = whole || tall > 560 || tall < 5 && el.matches('.divider') ? 1440 : Math.max(tall ? 760 : 620, Math.min(1440, tall * 1.9));
      const high = wide / 1.5;
      const gap = tall ? Math.max(0, (high - tall) / 2) : 0;
      document.body.style.background = getComputedStyle(host.shadowRoot.querySelector('.ss')).backgroundColor;
      host.style.marginTop = `${gap}px`;
      return {x: el.matches('.header,.announcement-ticker,.footer,.stats-count,.quotes-cards,.newsletter-ruled,.statement-letter,.statement-twotone,.faq,.tiles-quartet,.perks,.stats,.statement-promo,.logos') ? 0 : (1440 - wide) / 2, y: 0, width: wide, height: high};
    }) : undefined;
    await page.screenshot({path: at(job.file), type: 'jpeg', quality: 80, clip});
    await page.close();
  }
}));
await browser.close();
