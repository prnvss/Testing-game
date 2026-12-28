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
for (const p of ['store.html', 'blocks.html', 'schema.json']) rmSync(`${out}${p}`);
cpSync(`${plugin}library`, `${out}library`, {recursive: true, filter: p => !/index\.php$|\.htaccess$/.test(p)});
const text = Object.fromEntries(tree(`${plugin}theme`).map(p => [p, read(`theme/${p}`).replaceAll('{{VERSION}}', version)]));
for (const p of ['inc/core.php', 'inc/forms.php']) text[p] = read(p);
for (const p of ['index.html', 'store.html', 'blocks.html', 'schema.json']) text[`app/${p}`] = read(`app/${p}`);
// The demo's host allows 512 files, so the block pictures travel as one.
const shots = `${plugin}app/previews/blocks/`;
rmSync(`${out}previews/blocks`, {recursive: true});
writeFileSync(`${out}previews/blocks.json`, JSON.stringify(Object.fromEntries(tree(shots).map(p => [p, readFileSync(shots + p).toString('base64')]))));
mkdirSync(`${out}pack`);
writeFileSync(`${out}pack/files.json`, JSON.stringify({guide: read('guide.html'), pictures: Object.fromEntries(tree(`${plugin}guide`).map(p => [p, readFileSync(`${plugin}guide/${p}`).toString('base64')])), text, app: tree(`${plugin}app`).filter(p => !/\.(html|json)$|^previews\/blocks\//.test(p))}));

const about = 'An online store builder sandbox. Pick one of nineteen ready-made store templates with scroll animations, drag in blocks such as headers, heroes, product grids, booking forms and footers from nineteen visual styles, edit products, colours, fonts, motion and SEO, preview on desktop, tablet and phone, try the shop with a working bag and demo checkout, and download the design as a WordPress theme zip. Also has ready-made WordPress themes with starter sites. A website builder or theme customizer for shops.';
writeFileSync(`${out}index.html`, readFileSync(`${out}index.html`, 'utf8').replace('</title>', `</title>\n    <meta name="claude:search" content="${about}">\n    <meta name="store-studio-shots" content="./previews/blocks.json">`));
console.log(`store-studio/demo: ${tree(out).length} files`);
