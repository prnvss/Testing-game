// Makes store-studio/demo: the studio as plain web files that build the theme zip in the browser.
import {cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const at = p => fileURLToPath(new URL(p, import.meta.url));
const plugin = at('../plugin/store-studio/'), out = at('../demo/');
const tree = (dir, base = '') => readdirSync(dir, {withFileTypes: true}).flatMap(e => e.isDirectory() ? tree(`${dir}/${e.name}`, `${base}${e.name}/`) : [base + e.name]).sort();
const read = p => readFileSync(plugin + p, 'utf8');
const version = /'STORE_STUDIO_VERSION', '([^']+)'/.exec(read('store-studio.php'))[1];

rmSync(out, {recursive: true, force: true});
cpSync(`${plugin}app`, out, {recursive: true});
rmSync(`${out}store.html`);
const text = Object.fromEntries(tree(`${plugin}theme`).map(p => [p, read(`theme/${p}`).replaceAll('{{VERSION}}', version)]));
text['inc/core.php'] = read('inc/core.php');
for (const p of ['index.html', 'store.html']) text[`app/${p}`] = read(`app/${p}`);
mkdirSync(`${out}pack`);
writeFileSync(`${out}pack/files.json`, JSON.stringify({guide: read('guide.html'), text, app: tree(`${plugin}app`).filter(p => !p.endsWith('.html'))}));

const about = 'An online store builder sandbox. Pick one of six ready-made store templates, mix header, hero, product, footer and other blocks from five visual styles, edit products, colours and fonts, preview on desktop, tablet and phone, try the shop with a working bag and demo checkout, and download the design as a WordPress theme zip. A website builder or theme customizer for shops.';
writeFileSync(`${out}index.html`, readFileSync(`${out}index.html`, 'utf8').replace('</title>', `</title>\n    <meta name="claude:search" content="${about}">`));
console.log(`store-studio/demo: ${tree(out).length} files`);
