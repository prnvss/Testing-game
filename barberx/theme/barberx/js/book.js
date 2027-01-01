/* Barber X booking form: in a pop-up from any Book button, or on the Book page. */
(() => {
  const B = window.BX; if (!B || !B.on) return;
  const D = document, dlg = D.querySelector('dialog.booker'), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const url = (p, o) => { const u = new URLSearchParams(Object.entries(o || {}).filter(([, v]) => v !== '' && v != null)).toString(); return B.api + p + (u ? (B.api.includes('?') ? '&' : '?') + u : ''); };
  const call = async (p, o, body) => { let r; try { r = await fetch(url(p, o), body ? {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)} : {cache: 'no-store'}); } catch { throw Error('No internet. Please try again.'); } const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(j.message || 'That did not work. Please call the shop.'), {status: r.status}); return j; };
  const X = '<svg class="cross" viewBox="0 0 100 100" aria-hidden="true"><path class="c1" d="M8 8 92 92"/><path class="c2" d="M92 8 8 92"/></svg>';
  const iso = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }, fmt = (d, o) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-AU', {timeZone: 'UTC', ...o});
  const keep = {get: () => { try { return JSON.parse(localStorage.getItem('bx_me')) || {}; } catch { return {}; } }, set: v => { try { localStorage.setItem('bx_me', JSON.stringify(v)); } catch {} }};

  function start(box, seed = {}, inline) {
    const S = {shop: '', service: '', barber: '', day: '', start: 0, label: '', cat: '', manage: null, ...seed}; let days = [], from = '', today = '', job = 0, mine = null;
    if (!B.services.some(s => s.id === S.service)) S.service = ''; if (!B.shops.some(s => s.id === S.shop)) S.shop = B.shops.length === 1 ? B.shops[0].id : '';
    box.innerHTML = '<div class="bookf"><div class="bprog"><i></i></div><h2 tabindex="-1"></h2><div class="sofar"></div><div class="step"></div></div>';
    const f = box.firstElementChild, h = f.querySelector('h2'), so = f.querySelector('.sofar'), bar = f.querySelector('.bprog i'); let st = f.querySelector('.step');
    const shop = () => B.shops.find(s => s.id === S.shop), svc = () => B.services.find(s => s.id === S.service);
    const next = () => !S.shop ? 'shop' : !S.service ? 'service' : shop().barbers.length && !S.barber ? 'barber' : !S.start ? 'time' : 'you';
    const put = (title, html, pct, back) => {
      h.textContent = title; bar.style.setProperty('--v', pct + '%'); const n = D.createElement('div'); n.className = 'step' + (back ? ' back' : ''); n.innerHTML = html; st.replaceWith(n); st = n;
      const tags = S.manage ? [] : [[S.shop && shop().name, 'shop'], [S.service && svc().name, 'service'], [S.barber && (S.barber === 'any' ? 'Anyone' : (shop().barbers.find(b => b.id === S.barber) || {}).name), 'barber'], [S.start && S.label, 'time']].filter(t => t[0]);
      so.innerHTML = tags.map(([t, k]) => `<button type="button" data-back="${k}" aria-label="Change ${esc(t)}">${esc(t)}</button>`).join('');
      if (!inline || put.moved) h.focus({preventScroll: true}); put.moved = 1;
      const sc = inline ? null : dlg; if (sc) sc.scrollTo({top: 0}); else if (box.getBoundingClientRect().top < 0) box.scrollIntoView({block: 'start'});
    };
    const go = back => {
      const at = next();
      if (at === 'shop') put('Which shop?', `<div class="opts">${B.shops.map(s => `<button type="button" class="opt" data-set="shop" data-v="${esc(s.id)}"><span><strong>${esc(s.name)}</strong><small>${esc(s.where)}</small></span><b data-free="${esc(s.id)}"></b></button>`).join('')}</div>`, 12, back), call('/next').then(n => st.querySelectorAll('[data-free]').forEach(b => { b.textContent = n[b.dataset.free] || ''; })).catch(() => {});
      if (at === 'service') { const cs = S.cat ? [...B.cats].sort((a, b) => (b.id === S.cat) - (a.id === S.cat)) : B.cats; put('What are you after?', `<div class="opts">${cs.map(c => { const l = B.services.filter(s => s.cat === c.id); return l.length ? `<h3>${esc(c.name)}</h3>` + l.map(s => `<button type="button" class="opt" data-set="service" data-v="${esc(s.id)}"><span><strong>${esc(s.name)}</strong><small>${s.mins} minutes</small></span>${s.price ? `<b>${esc(s.price)}</b>` : ''}</button>`).join('') : ''; }).join('')}</div>`, 34, back); }
      if (at === 'barber') put('Who with?', `<div class="opts two">${[{id: 'any', name: 'Anyone'}, ...shop().barbers].map(b => `<button type="button" class="opt" data-set="barber" data-v="${esc(b.id)}"><strong>${esc(b.name)}</strong></button>`).join('')}</div>`, 50, back);
      if (at === 'time') { put(S.manage ? 'Pick a new time' : 'When suits you?', '<div class="days" role="group" aria-label="Day"></div><div class="slotbox" aria-live="polite"><p class="empty">Checking the book</p></div>', 66, back); from = ''; days = []; week(); }
      if (at === 'you') { const m = keep.get(); put('Your details', `<form class="bform"><p class="w"><strong>${esc(svc().name)}</strong>, ${esc(S.label)} at ${esc(shop().name)}${svc().price ? `. ${esc(svc().price)}, pay in the shop` : ''}</p><label>Name<input name="name" required minlength="2" maxlength="80" autocomplete="name" value="${esc(m.name)}"></label><label>Mobile<input name="phone" type="tel" required maxlength="30" autocomplete="tel" value="${esc(m.phone)}"></label><label class="w">Email<input name="email" type="email" required maxlength="120" autocomplete="email" value="${esc(m.email)}"></label><label class="w"><span>Anything we should know? <small>(optional)</small></span><textarea name="note" rows="2" maxlength="400"></textarea></label><label class="hp" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label><p class="w fine">We only use these details for your booking.${B.privacy ? ` <a href="${esc(B.privacy)}">Privacy</a>` : ''}</p><p class="w berr" role="alert"></p><button class="btn xl w">Book it</button></form>`, 86, back); }
    };
    // Days come in fortnights and the strip keeps growing as you move along it.
    async function week(more) {
      const my = ++job, a = more ? iso(days[days.length - 1].day, 1) : '';
      try {
        const r = await call('/slots', {shop: S.shop, service: S.service, barber: S.barber === 'any' ? '' : S.barber, from: a, days: 14, manage: S.manage && S.manage.token}); if (my !== job) return; today = r.today; days = days.concat(r.days);
        const left = Math.round((new Date(today) - new Date(days[0].day)) / 864e5) + B.ahead; days = days.slice(0, left + 1); strip(); if (!more || !S.day) { const d = days.find(x => x.slots.length); if (d) show(d.day); else if (days.length < left) week(true); else st.querySelector('.slotbox').innerHTML = `<p class="empty">Nothing free in the next ${B.ahead} days. Please call ${esc(shop().phone)}.</p>`; }
      } catch (e) { if (my === job) st.querySelector('.slotbox').innerHTML = `<div class="empty"><p>${esc(e.message)}</p><button type="button" class="btn small" data-again>Try again</button></div>`; }
    }
    const strip = () => { const el = st.querySelector('.days'); if (!el) return; const x = el.scrollLeft; el.innerHTML = days.map(d => `<button type="button" data-day="${d.day}" aria-pressed="${d.day === S.day}" ${d.slots.length ? '' : 'disabled'} aria-label="${fmt(d.day, {weekday: 'long', day: 'numeric', month: 'long'})}${d.slots.length ? '' : d.open ? ', full' : ', closed'}"><small>${d.day === today ? 'Today' : fmt(d.day, {weekday: 'short'})}</small><b>${+d.day.slice(8)}</b><small>${d.slots.length ? fmt(d.day, {month: 'short'}) : d.open ? 'Full' : 'Closed'}</small></button>`).join('') + (days.length <= B.ahead ? '<button type="button" data-more><b>+</b><small>More</small></button>' : ''); el.scrollLeft = x; };
    const show = day => { S.day = day; strip(); const d = days.find(x => x.day === day), g = [['Morning', s => s.h < 12], ['Afternoon', s => s.h >= 12 && s.h < 17], ['Evening', s => s.h >= 17]]; let i = 0; st.querySelector('.slotbox').innerHTML = g.map(([t, k]) => { const l = d.slots.filter(k); return l.length ? `<h3>${t}</h3><div class="slots">${l.map(s => `<button type="button" data-t="${s.t}" data-l="${esc(s.l)}" style="--i:${Math.min(i++, 24)}">${s.l}</button>`).join('')}</div>` : ''; }).join(''); };
    const done = (r, title, msg) => { mine = r; S.manage = r; so.innerHTML = ''; const gone = r.status === 'cancelled'; put(title, `<div class="done">${X}<div><p class="when">${esc(r.when)}</p><p><strong>${esc(r.service)}</strong>${r.with ? ' with ' + esc(r.with) : ''}<br>${esc(r.shopName)}, ${esc(r.address)}</p><p>${esc(msg)}</p><p class="berr" role="alert"></p><div class="acts">${gone ? '<button type="button" class="btn" data-fresh>Book again</button>' : `<a class="btn" href="${esc(r.ics)}">Add to calendar</a>${r.change ? '<button type="button" class="btn line" data-move>Change time</button>' : ''}`}</div>${!gone && r.change ? '<p><button type="button" class="link" data-cancel>Cancel this booking</button></p>' : ''}${!gone && !r.change && r.status === 'booked' ? `<p>Need to change it? Call ${esc(r.phone)}.</p>` : ''}</div></div>`, 100); };

    f.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.set) { S[d.set] = d.v; if (d.set === 'shop') S.barber = ''; S.start = 0; S.day = ''; go(); }
      else if (d.back) { const o = ['shop', 'service', 'barber', 'time']; for (const k of o.slice(o.indexOf(d.back))) { if (k === 'time') { S.start = 0; S.day = ''; } else if (k === d.back || k === 'barber') S[k] = ''; } go(true); }
      else if (d.day) show(d.day); else if ('more' in d) week(true); else if ('again' in d) week(days.length > 0);
      else if (d.t) { S.start = +d.t; S.label = `${fmt(S.day, {weekday: 'short', day: 'numeric', month: 'short'})}, ${d.l}`; if (!S.manage) return go(); st.querySelectorAll('button').forEach(x => x.disabled = true); try { done(await call('/mine', null, {token: S.manage.token, do: 'move', start: S.start}), 'Moved', 'We have emailed you the new time.'); } catch (x) { S.start = 0; go(true); st.insertAdjacentHTML('afterbegin', `<p class="berr" role="alert">${esc(x.message)}</p>`); } }
      else if ('move' in d) { S.shop = mine.shop; S.service = mine.serviceId; S.barber = 'any'; S.start = 0; S.day = ''; if (!svc()) { st.querySelector('.berr').textContent = 'Please call the shop to change this booking.'; return; } go(); }
      else if ('cancel' in d) { if (!d.sure) { d.sure = 1; b.textContent = 'Tap again to cancel it'; return; } b.disabled = true; try { done(await call('/mine', null, {token: mine.token, do: 'cancel'}), 'Cancelled', 'Your time has been given back. See you another day.'); } catch (x) { st.querySelector('.berr').textContent = x.message; b.disabled = false; } }
      else if ('fresh' in d) start(box, {}, inline);
    });
    f.addEventListener('submit', async e => {
      e.preventDefault(); const fm = e.target, v = Object.fromEntries(new FormData(fm)), b = fm.querySelector('.btn'), er = fm.querySelector('.berr'); b.disabled = true; b.textContent = 'Booking'; er.textContent = '';
      try { const r = await call('/book', null, {...v, shop: S.shop, service: S.service, barber: S.barber === 'any' ? '' : S.barber, start: S.start}); keep.set({name: v.name, phone: v.phone, email: v.email}); done(r, `You're booked in`, `A confirmation is on its way to ${v.email}.${r.change ? ` You can change or cancel until ${B.cancel} hours before.` : ''}`); }
      catch (x) { if (x.status === 409) { keep.set({name: v.name, phone: v.phone, email: v.email}); S.start = 0; go(true); st.insertAdjacentHTML('afterbegin', `<p class="berr" role="alert">${esc(x.message)}</p>`); return; } er.textContent = x.message; b.disabled = false; b.textContent = 'Book it'; }
    });
    if (seed.token) { put('One moment', '', 50); call('/mine', {token: seed.token}).then(r => done(r, r.status === 'cancelled' ? 'Cancelled' : `Hi ${r.name.split(' ')[0]}`, r.status === 'cancelled' ? 'This booking was cancelled.' : 'Here is your booking.')).catch(x => put('Not found', `<div class="empty"><p>${esc(x.message)}</p><button type="button" class="btn" data-fresh>Make a new booking</button></div>`, 10)); } else go();
  }

  const inline = D.querySelector('[data-inline]'), P = new URLSearchParams(location.search);
  if (inline) start(inline, {shop: P.get('shop') || '', service: P.get('service') || '', cat: P.get('cat') || '', token: P.get('manage') || ''}, true);

  const shut = () => { dlg.classList.add('out'); setTimeout(() => { dlg.classList.remove('out'); dlg.close(); }, 230); };
  D.addEventListener('click', e => {
    const a = e.target.closest('[data-book]'); if (!a || inline || e.metaKey || e.ctrlKey || e.button || !dlg.showModal) return; e.preventDefault(); e.stopPropagation();
    const r = a.getBoundingClientRect(); dlg.style.setProperty('--fx', r.left + r.width / 2 - innerWidth / 2 + 'px'); dlg.style.setProperty('--fy', r.top + r.height / 2 - innerHeight / 2 + 'px');
    let s = {}; try { s = JSON.parse(a.dataset.book) || {}; } catch {} dlg.showModal(); start(dlg.querySelector('.bk-slot'), s); window.BXlenis && BXlenis.stop();
  }, true);
  dlg.addEventListener('close', () => window.BXlenis && BXlenis.start()); dlg.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.booker>.x')) shut(); });
})();
