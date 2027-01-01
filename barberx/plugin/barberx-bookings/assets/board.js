/* Barber X live board. The same board runs on the WordPress dashboard and on shop tablets. */
(() => {
  const C = window.BXB, root = document.getElementById('bx-board');
  if (!C || !root) return;
  const tablet = C.mode === 'tablet', $ = (s, e = root) => e.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const mem = {get: k => { try { return localStorage.getItem('bxb_' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('bxb_' + k, v); } catch {} }, del: k => { try { localStorage.removeItem('bxb_' + k); } catch {} }};
  let D = null, day = '', shop = mem.get('shop') || '', last = mem.get('last'), lost = 0, timer, sound = mem.get('sound') !== '0', audio, open = null, busy = false, drawn = '';

  const I = {
    plus: '<path d="M12 5v14M5 12h14"/>', bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0"/>', mute: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0M3 3l18 18"/>',
    phone: '<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1"/>', grid: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', left: '<path d="m14 6-6 6 6 6"/>', right: '<path d="m10 6 6 6-6 6"/>', note: '<path d="M5 4h14v11l-5 5H5zM14 20v-5h5"/>',
  };
  const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
  const call = async (path, body) => {
    const h = C.key ? {'X-BX-Key': C.key} : {'X-WP-Nonce': C.nonce};
    if (body) h['Content-Type'] = 'application/json';
    const r = await fetch(C.api + path, {method: body ? 'POST' : 'GET', headers: h, credentials: C.key ? 'omit' : 'same-origin', cache: 'no-store', body: body && JSON.stringify(body)});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.message || 'That did not work. Please try again.'), {status: r.status});
    return j;
  };
  const q = o => { const u = new URLSearchParams(); for (const k in o) if (o[k] !== '' && o[k] != null) u.set(k, o[k]); const s = u.toString(); return s ? (C.api.includes('?') ? '&' : '?') + s : ''; };
  // Times are shown as the shop's clock, whatever the tablet is set to.
  const at = t => new Date((t + D.offset) * 1000), tm = t => { const d = at(t), h = d.getUTCHours(); return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, 0)}`; }, ap = t => at(t).getUTCHours() < 12 ? 'am' : 'pm';
  const now = () => Math.floor(Date.now() / 1000) + (D ? D.skew : 0);

  /* Two snips and a bell. */
  const wake = () => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {} };
  const ring = () => {
    if (!sound) return; wake(); if (!audio || audio.state !== 'running') return;
    const t = audio.currentTime;
    [0, .16].forEach(o => { const n = audio.sampleRate * .07, b = audio.createBuffer(1, n, audio.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 1.4; g.gain.value = .9; s.connect(f).connect(g).connect(audio.destination); s.start(t + o); });
    [[880, .36], [1318, .5]].forEach(([f, o]) => { const s = audio.createOscillator(), g = audio.createGain(); s.frequency.value = f; g.gain.setValueAtTime(0, t + o); g.gain.linearRampToValueAtTime(.35, t + o + .01); g.gain.exponentialRampToValueAtTime(.001, t + o + 1.2); s.connect(g).connect(audio.destination); s.start(t + o); s.stop(t + o + 1.3); });
  };

  root.className = 'bxb ' + C.mode;
  root.innerHTML = `<header><div class="who">${C.logo ? `<img src="${esc(C.logo)}" alt="">` : ''}<div><small class="title"></small><strong class="shop"></strong></div></div><div class="shops" role="group" aria-label="Shop"></div><div class="tools"><b class="clock"></b><button type="button" data-do="sound" class="sq"></button><button type="button" data-do="setup" class="sq" aria-label="Set up this tablet" ${tablet ? '' : 'hidden'}>${ic('grid')}</button><button type="button" data-do="add" class="go">${ic('plus')}<span>Add booking</span></button></div></header>
    <p class="off" role="status" hidden></p><nav class="week" aria-label="Days"></nav><div class="body"><aside></aside><section class="plan" tabindex="0" aria-label="Day plan"></section></div><div class="toasts" aria-live="assertive"></div><dialog></dialog>`;
  const dlg = $('dialog');

  const nameDay = d => d === D.today ? 'Today' : new Date(d + 'T12:00:00Z').toLocaleDateString('en-AU', {weekday: 'short', timeZone: 'UTC'});
  const stat = {booked: '', arrived: 'In the shop', done: 'Done', noshow: 'No-show'};
  const card = (b, big) => `<article class="bk ${b.status}${big ? ' big' : ''}"><button type="button" data-open="${b.id}" class="hit"><span class="t">${b.time}<i>${b.ap}</i></span><span class="n">${esc(b.name)}</span><span class="s">${esc(b.service)}</span><span class="w">${esc(b.with)}${stat[b.status] ? ' · ' + stat[b.status] : ''}</span></button>${big ? `<div class="acts">${b.status === 'booked' ? `<button type="button" class="go" data-act="arrived" data-id="${b.id}">Arrived</button>` : `<button type="button" class="go" data-act="done" data-id="${b.id}">Finished</button>`}${b.phone ? `<a class="sq" href="tel:${esc(b.phone.replace(/[^0-9+]/g, ''))}" aria-label="Call ${esc(b.name)}">${ic('phone')}</a>` : ''}</div>` : ''}</article>`;

  function draw() {
    const t = now(), B = D.bookings, real = B.filter(b => b.status !== 'block'), live = D.day === D.today;
    $('.title').textContent = D.title; $('.shop').textContent = D.shop.name; $('.clock').innerHTML = `${tm(t)}<i>${ap(t)}</i>`;
    const snd = $('[data-do=sound]'); snd.innerHTML = ic(sound ? 'bell' : 'mute'); snd.setAttribute('aria-label', sound ? 'Turn sound off' : 'Turn sound on'); snd.setAttribute('aria-pressed', sound);
    const key = JSON.stringify([D.shop, D.day, B, D.week, D.chairs, D.open, Math.floor(t / 60)]); if (key === drawn) return; drawn = key; document.dispatchEvent(new Event('bx-board'));
    $('.shops').innerHTML = D.shops.length > 1 ? D.shops.map(s => `<button type="button" data-shop="${esc(s.id)}" aria-pressed="${s.id === D.shop.id}">${esc(s.name)}</button>`).join('') : '';
    $('.week').innerHTML = D.week.map(w => `<button type="button" data-day="${w.day}" aria-pressed="${w.day === D.day}" class="${w.open ? '' : 'shut'}"><small>${nameDay(w.day)}</small><b>${+w.day.slice(8)}</b><span>${w.open || w.n ? w.n + (w.n === 1 ? ' booking' : ' bookings') : 'Closed'}</span></button>`).join('');
    const on = real.filter(b => b.status === 'arrived'), next = real.filter(b => b.status === 'booked' && (!live || b.end > t)), done = real.filter(b => b.status === 'done').length;
    $('aside').innerHTML = `${on.length ? `<h3>In the shop</h3>${on.map(b => card(b, 1)).join('')}` : ''}<h3>${live ? 'Up next' : 'Booked'}</h3>${next.length ? next.slice(0, 12).map((b, i) => card(b, !i && live)).join('') : `<p class="none">${real.length ? 'Nobody else is booked' : 'No bookings'}${live ? ' today' : ''}. New ones appear here by themselves.</p>`}${done && live ? `<p class="tally">${done} finished today</p>` : ''}`;
    // The day plan: one column for each chair or barber.
    const P = $('.plan'), ids = D.chairs.map(c => c.id), extra = B.filter(b => b.chair !== '*' && !ids.includes(b.chair)), cols = D.chairs.concat(extra.length ? [{id: '?', name: 'Other'}] : []);
    if (!D.open && !B.length) { P.innerHTML = '<p class="none shutday">The shop is closed this day.</p>'; P.dataset.key = ''; return; }
    const a = Math.floor(Math.min(D.open ? D.open[0] : 1e12, ...B.map(b => b.start)) / 3600) * 3600, z = Math.ceil(Math.max(D.open ? D.open[1] : 0, ...B.map(b => b.end)) / 3600) * 3600, H = 108, y = s => (s - a) / 3600 * H;
    const shift = (D.offset % 3600) ? 1800 : 0; // Adelaide is on a half hour, so line up the hour marks.
    let hrs = ''; for (let h = a - shift; h <= z; h += 3600) if (h >= a) hrs += `<i class="hr" style="top:${y(h)}px"><b>${tm(h).replace(':00', '')}${ap(h)}</b></i>`;
    const keep = P.scrollTop, fresh = P.dataset.key !== D.day + D.shop.id;
    P.innerHTML = `<div class="cols" style="--n:${cols.length || 1};height:${y(z) + 20}px"><div class="names">${cols.map(c => `<b>${esc(c.name)}</b>`).join('')}</div><div class="lane" style="height:${y(z)}px">${hrs}${cols.map((c, i) => B.filter(b => b.chair === c.id || (c.id === '?' && extra.includes(b))).map(b => `<button type="button" class="slot ${b.status} ${b.end - b.start < 1500 ? 'short' : ''}" data-open="${b.id}" style="--i:${i};top:${y(b.start)}px;height:${Math.max(30, y(b.end) - y(b.start) - 4)}px"><b>${esc(b.status === 'block' ? b.service : b.name)}</b><span>${b.time} ${b.status === 'block' ? '' : esc(b.service)}</span></button>`).join('')).join('')}${B.filter(b => b.chair === '*').map(b => `<button type="button" class="slot block wide" data-open="${b.id}" style="top:${y(b.start)}px;height:${Math.max(30, y(b.end) - y(b.start) - 4)}px"><b>${esc(b.service)}</b><span>Whole shop</span></button>`).join('')}${live && t > a && t < z ? `<i class="now" style="top:${y(t)}px"></i>` : ''}</div></div>`;
    P.scrollTop = fresh ? (live ? Math.max(0, y(t) - 120) : 0) : keep; P.dataset.key = D.day + D.shop.id;
  }

  async function load(quiet) {
    clearTimeout(timer);
    try {
      const sentDay = day, sentShop = shop, d = await call('/board' + q({day, shop, after: last}));
      if (sentDay !== day || sentShop !== shop) return load(quiet);
      d.skew = d.now - Math.floor(Date.now() / 1000); D = d; lost = 0; $('.off').hidden = true;
      if (last !== null) d.new.slice().reverse().forEach(pop);
      last = String(d.last); mem.set('last', last); if (!shop && !C.key) shop = d.shop.id;
      if (!day || day === d.today) mem.set('copy', JSON.stringify(d));
      draw();
      const n = d.day === d.today ? d.bookings.filter(b => b.status === 'booked' && b.end > now()).length : null;
      if (tablet && n !== null && navigator.setAppBadge) navigator.setAppBadge(n).catch(() => {});
    } catch (e) {
      if (e.status === 401 || e.status === 403) { if (tablet) mem.del('copy'); drawn = ''; $('.off').hidden = false; $('.off').textContent = tablet ? 'This tablet is no longer connected. Make a new link in WordPress under Barber X, Tablets & widgets.' : 'You have been signed out. Refresh this page to sign in again.'; if (tablet) { $('.body').innerHTML = ''; $('.week').innerHTML = ''; return; } }
      else { lost++; if (!D) { try { D = JSON.parse(mem.get('copy')); } catch {} if (D) draw(); } if (lost > 1 || !D) { $('.off').hidden = false; $('.off').textContent = D ? `No internet. Showing bookings from ${tm(D.now)} ${ap(D.now)}.` : 'No internet. Trying again.'; } }
    }
    timer = setTimeout(load, document.hidden ? 60000 : lost ? 5000 : 10000);
  }

  function pop(b) {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'pop';
    const d = at(b.start).toLocaleDateString('en-AU', {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC'}), s = (D.shops.find(x => x.id === b.shop) || D.shop).name;
    el.innerHTML = `<span class="snip" aria-hidden="true"><i></i><i></i></span><small>New booking${D.shops.length > 1 ? ' · ' + esc(s) : ''}</small><strong>${esc(b.name)}</strong><span>${esc(b.service)}, ${d}, ${b.time} ${b.ap}</span>`;
    el.onclick = () => { el.remove(); shop = b.shop; day = new Date((b.start + D.offset) * 1000).toISOString().slice(0, 10); drawn = ''; load(); };
    $('.toasts').prepend(el); ring(); setTimeout(() => { el.classList.add('bye'); setTimeout(() => el.remove(), 500); }, 30000);
  }
  const say = (m, bad) => { const el = document.createElement('p'); el.className = 'say' + (bad ? ' bad' : ''); el.textContent = m; $('.toasts').append(el); setTimeout(() => el.remove(), 4500); };
  const show = html => { dlg.innerHTML = `<button type="button" class="sq shutx" data-do="close" aria-label="Close">${ic('x')}</button>${html}`; if (!dlg.open) dlg.showModal(); };
  const act = async body => { if (busy) return; busy = true; try { const r = await call('/board', body); dlg.open && dlg.close(); drawn = ''; await load(); return r; } catch (e) { const m = dlg.open && $('.err', dlg); if (m) m.textContent = e.message; else say(e.message, 1); } finally { busy = false; } };

  function detail(id) {
    const b = D.bookings.find(x => x.id === id); if (!b) return;
    if (b.status === 'block') return show(`<h2>${esc(b.service)}</h2><p class="when">${b.time} ${b.ap} to ${tm(b.end)} ${ap(b.end)}, ${esc(b.with)}</p><p class="err"></p><div class="row"><button type="button" class="go" data-act="unblock" data-id="${id}">Open this time again</button></div>`);
    show(`<small class="kick">${stat[b.status] || (b.source === 'web' ? 'Booked online' : 'Added in the shop')}</small><h2>${esc(b.name)}</h2><p class="when">${esc(b.service)}<br>${b.time} ${b.ap} to ${tm(b.end)} ${ap(b.end)}${b.with ? ', ' + esc(b.with) : ''}</p>${b.phone ? `<p><a class="tel" href="tel:${esc(b.phone.replace(/[^0-9+]/g, ''))}">${ic('phone')}${esc(b.phone)}</a></p>` : ''}${b.note ? `<p class="note">${ic('note')}<span>${esc(b.note)}</span></p>` : ''}<p class="err" role="alert"></p>
      <div class="row">${{booked: [['arrived', 'Arrived', 1], ['done', 'Finished'], ['noshow', 'Did not show']], arrived: [['done', 'Finished', 1], ['booked', 'Not here yet']], done: [['booked', 'Undo', 1]], noshow: [['booked', 'Undo', 1]]}[b.status].map(([a, l, g]) => `<button type="button" class="${g ? 'go' : 'ln'}" data-act="${a}" data-id="${id}">${l}</button>`).join('')}</div>${b.status === 'booked' ? `<button type="button" class="txt" data-ask="${id}">Cancel this booking</button>` : ''}`);
  }

  function adder(tab = 'book') {
    const opt = D.services.map(s => `<option value="${esc(s.id)}">${esc(s.name)} (${s.mins} min)</option>`).join(''), ch = D.chairs.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    show(`<h2>${tab === 'book' ? 'Add a booking' : 'Block out time'}</h2><p class="when">${esc(D.shop.name)}, ${esc(D.title)}</p><div class="seg"><button type="button" data-tab="book" aria-pressed="${tab === 'book'}">Booking or walk-in</button><button type="button" data-tab="block" aria-pressed="${tab === 'block'}">Break or day off</button></div>
      ${tab === 'book' ? `<form data-form="book"><label>Service<select name="service">${opt}</select></label><label>With<select name="chair"><option value="">Anyone free</option>${ch}</select></label><label>Name<input name="name" maxlength="80" autocomplete="off" placeholder="Walk-in"></label><label>Phone<input name="phone" type="tel" maxlength="30" autocomplete="off"></label><fieldset><legend>Time</legend><div class="times" aria-live="polite"></div></fieldset><p class="err" role="alert"></p><button class="go">Add booking</button></form>`
      : `<form data-form="block"><label>Who<select name="chair"><option value="*">Whole shop</option>${ch}</select></label><label>Reason<input name="label" maxlength="80" placeholder="Lunch"></label><label>From<input name="from" type="time" step="300" required value="12:00"></label><label>For<select name="mins">${[[15, '15 minutes'], [30, '30 minutes'], [45, '45 minutes'], [60, '1 hour'], [120, '2 hours'], [240, '4 hours'], [480, '8 hours'], [720, '12 hours']].map(([v, l]) => `<option value="${v}"${v === 30 ? ' selected' : ''}>${l}</option>`).join('')}</select></label><p class="err" role="alert"></p><button class="go">Block this time</button></form>`}`);
    if (tab === 'book') times();
  }
  async function times() {
    const f = $('form', dlg), box = $('.times', dlg); box.textContent = 'Looking for free times';
    try { const r = await call('/slots' + q({shop: D.shop.id, service: f.service.value, barber: f.chair.value, from: D.day, days: 1, staff: 1})), s = r.days[0].slots; box.innerHTML = s.length ? s.map((x, i) => `<label><input type="radio" name="start" value="${x.t}" ${i ? '' : 'checked'}><span>${x.l}</span></label>`).join('') : 'No free times this day.'; } catch (e) { box.textContent = e.message; }
  }

  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = () => navigator.standalone || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches;
  let prompt; addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; });
  function setup(kind = apple ? 'apple' : 'android') {
    show(`<h2>Set up this tablet</h2><div class="seg"><button type="button" data-kind="apple" aria-pressed="${kind === 'apple'}">iPad or iPhone</button><button type="button" data-kind="android" aria-pressed="${kind === 'android'}">Android</button></div>
      <h3>1. Full-screen board</h3>${kind === 'apple' ? '<p>In Safari, tap the Share button, then <b>Add to Home Screen</b>, then Add. Open <b>Bookings</b> from the home screen. It fills the screen and stays awake.</p>' : `<p>${prompt ? '' : 'In Chrome, tap the three dots, then <b>Add to Home screen</b>, then Install. '}Open <b>Bookings</b> from the home screen. It fills the screen and stays awake.</p>${prompt ? '<div class="row"><button type="button" class="go" data-do="install">Install the board</button></div>' : ''}`}
      <h3>2. Home-screen widget</h3>${kind === 'apple' ? `<ol><li>Get the free app <b>Scriptable</b> from the App Store.</li><li>Tap <b>Copy widget</b> below. In Scriptable tap +, paste, and name it Barber X.</li><li>Press and hold the home screen, tap Edit, Add Widget, Scriptable. Pick a size.</li><li>Press and hold the new widget, tap Edit Widget, and choose Barber X as the script.</li></ol><div class="row"><button type="button" class="go" data-do="copy">Copy widget</button></div><p class="fine">iPadOS decides how often widgets refresh, usually every 5 to 15 minutes. The full-screen board is live.</p>`
      : `<ol><li>Tap <b>Get the widget app</b> and open the file. Android asks you to allow this browser to install apps. Say yes.</li><li>Come back here and tap <b>Connect widget</b>.</li><li>Press and hold the home screen, tap Widgets, then drag <b>Barber X Bookings</b> onto it.</li></ol><div class="row"><a class="go" href="${esc(C.apk)}" download>Get the widget app</a><a class="ln" href="${esc(C.pair)}">Connect widget</a></div><p class="fine">The widget refreshes about every 15 minutes, and straight away when you tap Refresh. The full-screen board is live.</p>`}
      <p class="fine">This link opens customer names and phone numbers. Keep it on shop tablets only.</p>`);
  }

  root.addEventListener('click', async e => {
    wake(); const b = e.target.closest('button,a'); if (!b) { if (e.target === dlg) dlg.close(); return; } const d = b.dataset;
    if (d.shop) { shop = d.shop; mem.set('shop', shop); drawn = ''; load(); } else if (d.day) { day = d.day; drawn = ''; load(); } else if (d.open) detail(+d.open); else if (d.act) act({do: d.act, id: +d.id}); else if (d.tab) adder(d.tab); else if (d.kind) setup(d.kind);
    else if (d.ask) { b.outerHTML = `<div class="row ask"><span>Cancel it and tell the customer?</span><button type="button" class="ln" data-act="cancel" data-id="${d.ask}">Yes, cancel it</button></div>`; }
    else if (d.do === 'add') adder(); else if (d.do === 'setup') setup(); else if (d.do === 'close') dlg.close();
    else if (d.do === 'sound') { sound = !sound; mem.set('sound', sound ? 1 : 0); draw(); ring(); }
    else if (d.do === 'install' && prompt) { prompt.prompt(); dlg.close(); }
    else if (d.do === 'copy') { const t = fetch(C.ipad, {cache: 'no-store'}).then(r => { if (!r.ok) throw 0; return r.text(); }); try { if (window.ClipboardItem && navigator.clipboard.write) await navigator.clipboard.write([new ClipboardItem({'text/plain': t.then(x => new Blob([x], {type: 'text/plain'}))})]); else await navigator.clipboard.writeText(await t); b.textContent = 'Copied. Now paste it in Scriptable'; } catch { try { const x = await t; b.parentNode.insertAdjacentHTML('afterend', `<textarea readonly rows="6">${esc(x)}</textarea>`); } catch { b.textContent = 'No internet. Try again'; } } }
  });
  root.addEventListener('change', e => { if (e.target.closest('[data-form=book]') && /service|chair/.test(e.target.name)) times(); });
  root.addEventListener('submit', e => {
    e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f));
    if (f.dataset.form === 'book') { if (!v.start) { $('.err', dlg).textContent = 'Please choose a time.'; return; } act({do: 'add', shop: D.shop.id, ...v, start: +v.start}); }
    else { const [h, m] = v.from.split(':').map(Number), base = Date.UTC(...D.day.split('-').map((x, i) => i === 1 ? x - 1 : +x), h, m) / 1000 - D.offset; act({do: 'block', shop: D.shop.id, chair: v.chair, label: v.label, start: base, mins: +v.mins}); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { lock(); load(); } });
  let lk; const lock = async () => { if (tablet && navigator.wakeLock && !document.hidden) try { lk = await navigator.wakeLock.request('screen'); } catch {} };
  if (tablet) { lock(); addEventListener('pointerdown', lock, {once: true}); if ('serviceWorker' in navigator) navigator.serviceWorker.register(location.pathname + '?bx_sw=1', {scope: location.pathname + '?bx_board'}).catch(() => {}); if (!installed() && !mem.get('told')) { mem.set('told', 1); addEventListener('load', () => setTimeout(setup, 900)); } }
  setInterval(() => { if (D && !document.hidden) { if (day && day === D.today && at(now()).toISOString().slice(0, 10) !== D.today) { day = ''; } draw(); } }, 5000);
  load();
})();
