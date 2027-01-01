/* The counter in the WordPress top bar, new-booking pop-ups on every admin page, and the settings forms. */
(() => {
  const A = window.BXA, bar = document.querySelector('#wp-admin-bar-bx .bx-n'), hasBoard = document.getElementById('bx-board');
  if (A && bar) {
    let last = null; try { last = localStorage.getItem('bxa_last'); } catch {}
    const tick = async () => {
      try {
        const r = await fetch(A.api + '/pulse' + (last === null ? '' : (A.api.includes('?') ? '&' : '?') + 'after=' + last), {headers: {'X-WP-Nonce': A.nonce}, credentials: 'same-origin', cache: 'no-store'}); if (!r.ok) return;
        const d = await r.json(); bar.textContent = `Bookings today: ${d.today}`;
        if (!hasBoard) d.new.reverse().forEach(b => {
          const a = document.createElement('a'); a.className = 'bx-toast'; a.href = A.url; const k = (t, x) => { const e = document.createElement(t); e.textContent = x; a.append(e); };
          k('small', 'New booking, ' + b.shopName); k('strong', b.name); k('span', `${b.service}, ${b.when}`); document.body.append(a); setTimeout(() => a.remove(), 20000);
        });
        last = d.last; try { localStorage.setItem('bxa_last', last); } catch {}
      } catch {}
    };
    tick(); document.addEventListener('bx-board', tick); setInterval(() => document.hidden || tick(), 20000);
  }
  let n = 1000;
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.matches('.bx-add')) { const s = b.closest('.bx-set'), t = s.querySelector('template'), d = document.createElement('div'); d.innerHTML = t.innerHTML.replaceAll('__i__', n++); const r = d.firstElementChild; s.querySelector('.bx-rows').append(r); r.querySelector('input:not([type=hidden])').focus(); }
    if (b.matches('.bx-del')) b.closest('.bx-row').remove();
    if (b.matches('.bx-copy')) { const i = b.previousElementSibling; i.select(); (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.resolve(document.execCommand('copy'))).then(() => { b.textContent = 'Copied'; }); }
    if (b.matches('.bx-reset')) { const p = b.closest('.bx-photo'); p.querySelector('input').value = ''; p.querySelector('img').src = p.dataset.own; }
    if (b.matches('.bx-choose') && window.wp && wp.media) { const p = b.closest('.bx-photo'), m = wp.media({title: 'Choose a photo', library: {type: 'image'}, multiple: false}); m.on('select', () => { const a = m.state().get('selection').first().toJSON(); p.querySelector('input').value = a.id; p.querySelector('img').src = (a.sizes && a.sizes.medium || a).url; }); m.open(); }
  });
  addEventListener('load', () => { const q = document.querySelector('.bx-qr'); if (q && window.qrcode) { const c = qrcode(0, 'M'); c.addData(q.dataset.url); c.make(); q.innerHTML = c.createSvgTag({cellSize: 5, margin: 8, scalable: true}); } });
})();
