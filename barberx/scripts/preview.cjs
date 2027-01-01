// Makes one HTML file with the whole website, the dashboard board and the iPad board, sharing one pretend booking book.
// node scripts/preview.cjs <running site> <out.html>           one file with everything inside
// node scripts/preview.cjs <running site> <folder/index.html> folder   small page with its pictures and fonts beside it
// node scripts/preview.cjs <running site> <out.html> online  leaves out what a locked-down host blocks (maps, calendar file)
const fs = require('fs'), path = require('path'), [, , BASE, OUT, MODE] = process.argv, R = path.join(__dirname, '..'), T = R + '/theme/barberx', P = R + '/plugin/barberx-bookings/assets';
(async () => {
  const assets = {}, mime = {webp: 'image/webp', woff2: 'font/woff2', png: 'image/png'};
  const add = (src, f) => { if (MODE === 'folder') { const d = path.join(path.dirname(OUT), 'assets'); fs.mkdirSync(d, {recursive: true}); fs.copyFileSync(src, d + '/' + f); assets[f] = 'assets/' + f; } else assets[f] = `data:${mime[f.split('.').pop()]};base64,` + fs.readFileSync(src).toString('base64'); };
  for (const d of ['img', 'fonts']) for (const f of fs.readdirSync(`${T}/${d}`)) add(`${T}/${d}/${f}`, f); add(P + '/icon-192.png', 'icon-192.png');
  const pages = {}; let cfg;
  for (const p of ['', 'services/', 'locations/', 'feedback/', 'book/', 'privacy-policy/']) {
    const h = await (await fetch(`${BASE}/${p}`)).text(); cfg = JSON.parse(h.match(/window\.BX=(\{.*?\});/s)[1]);
    let b = h.slice(h.indexOf('<a class="skip"'), h.indexOf('<script', h.indexOf('<dialog class="booker"'))); const B = BASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    b = b.replace(new RegExp(B + '/wp-content/themes/barberx/img/([\\w-]+\\.webp)', 'g'), '{{$1}}').replace(new RegExp(`href="${B}/`, 'g'), 'href="bx:/').replace(/ loading="lazy"/g, '');
    if (b.includes(BASE)) throw Error('address left in ' + p); pages['/' + p] = b;
  }
  cfg.api = 'mock:'; cfg.home = 'bx:/'; cfg.privacy = 'bx:/privacy-policy/';
  const css = fs.readFileSync(T + '/css/site.css', 'utf8').replace(/url\(\.\.\/fonts\/([\w-]+\.woff2)\)/g, 'url({{$1}})').replaceAll('100svh', 'calc(100svh - 84px)').replaceAll('100dvh', 'calc(100dvh - 84px)'), js = f => fs.readFileSync(f, 'utf8');
  const ics = '<a class="btn" href="${esc(r.ics)}">'; if (!js(T + '/js/book.js').includes(ics)) throw Error('calendar link moved');
  const code = {lenis: js(T + '/js/lenis.min.js'), site: js(T + '/js/site.js').replaceAll('vh = innerHeight', 'vh = innerHeight - 84'), book: js(T + '/js/book.js').replace('location.search', 'BXQ').replace(ics, () => ics.replace('>', ' download="barber-x.ics">')).replace('A confirmation is on its way to ${v.email}.', 'This is a demo, so no email was sent.').replace('We have emailed you the new time.', 'This is a demo, so no email was sent.'), board: js(P + '/board.js').replace("'serviceWorker' in navigator", 'false').replace("last = mem.get('last')", 'last = window.BXlast').replace("mem.set('last', last)", 'window.BXlast = last')};
  const data = JSON.stringify({assets, pages, cfg, css, board: js(P + '/board.css'), code}).replace(/</g, '\\u003c');
  fs.writeFileSync(OUT, js(__dirname + '/preview.html').replace('"%HIDE%"', MODE === 'online' ? '.done a[href^="data:"],[data-map]{display:none!important}' : '').replace('"%DATA%"', () => data)); console.log((fs.statSync(OUT).size / 1e6).toFixed(1) + ' MB');
})();
