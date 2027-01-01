/* Barber X: motion. Everything follows one frame loop driven by the scroll. */
(() => {
  const D = document, H = D.documentElement, $ = (s, e = D) => e.querySelector(s), $$ = (s, e = D) => [...e.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, grow = (a, b, t) => a * (b / a) ** t;
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, span = (p, a, b) => clamp((p - a) / (b - a));
  try { sessionStorage.bxIn = 1; } catch {}
  let vw = innerWidth, vh = innerHeight, y = scrollY;

  /* Smooth scrolling */
  let lenis = null;
  if (!still && window.Lenis) { lenis = new Lenis({lerp: .11, anchors: {offset: -90}, prevent: n => n.closest && !!n.closest('dialog')}); window.BXlenis = lenis; }

  /* ---- Hero: walk from the mall through the door and onto the orange floor ---- */
  const hero = $('.hero'), heroDraw = hero && (() => {
    const st = $('.stage', hero), door = $('.door', hero), inn = $('.inside', hero), out = $('.outside', hero), l1 = $('.l1', hero), l2 = $('.l2', hero), lead = $('.lead', hero), stick = $('.sticker', hero), shop = $('.inshop', hero), tix = $$('.ticket', hero);
    return () => {
      const p = clamp((y - hero.offsetTop) / (hero.offsetHeight - vh)), W = st.clientWidth, Hh = st.clientHeight, small = W < 821;
      const wh = Hh * (small ? .46 : .74), ww = Math.min(wh * .75, W * (small ? .78 : .36)), wt = small ? 82 : Hh * .115, wl = (W - ww) / 2, e = ease(span(p, 0, .66)), g = small ? 10 : 16;
      const t = mix(wt, g, e), l = mix(wl, g, e), r = mix(W - wl - ww, g, e), b = mix(Hh - wt - wh, g, e);
      door.style.setProperty('--ct', t + 'px'); door.style.setProperty('--cl', l + 'px'); door.style.setProperty('--cr', r + 'px'); door.style.setProperty('--cb', b + 'px'); door.style.setProperty('--sh', mix(1, .8, e));
      // The facade grows from the middle of its doorway until the opening is wider than the screen.
      const fh = ww / .75, fy = wt + (wh - fh) / 2, dx = wl + ww * .371, dy = fy + fh * .585, k = grow(1, Math.max(W / (ww * .33), Hh / (fh * .5)) * 1.25, e), cx = mix(dx, W / 2, e), cy = mix(dy, Hh * .5, e);
      out.style.width = ww + 'px'; out.style.transform = `translate(${cx - ww * .371 * k}px,${cy - fh * .585 * k}px) scale(${k})`; out.style.opacity = 1 - span(e, .86, .98);
      // The room behind moves at its own pace, which is what gives it depth.
      const a = ww * .84, z = Math.max(W * 1.02, Hh * .79), iw = grow(a, z, e) * (1 + span(p, .66, 1) * .05), ih = iw / .75, hx = .5, hy = .43;
      inn.style.width = z + 'px'; inn.style.transform = `translate(${mix(dx, W / 2, e) - iw * hx}px,${mix(fy + fh * .6, Hh * .4, e) - ih * hy}px) scale(${iw / z})`;
      const q = span(p, 0, .42);
      l1.style.transform = `translateX(${-q * q * W * 1.05}px)`; l2.style.transform = `translateX(${q * q * W * 1.05}px)`;
      lead.style.translate = small ? `0 ${q * 220}px` : `${-q * W * .5}px -78%`; lead.style.opacity = 1 - span(p, .05, .3); lead.style.visibility = p > .32 ? 'hidden' : 'visible';
      stick.style.translate = `${q * W * .4}px ${-q * 60}px`; stick.style.rotate = q * 50 + 'deg'; stick.style.opacity = 1 - span(p, .18, .4);
      shop.style.visibility = p > .55 ? 'visible' : 'hidden'; tix.forEach((x, i) => x.style.setProperty('--o', ease(span(p, .56 + i * .05, .7 + i * .05))));
    };
  })();

  /* ---- The X that opens onto the tools ---- */
  const band = $('.band'), bandDraw = band && (() => {
    const c = $('.cutx', band), st = $('.stage', band);
    return () => {
      const p = clamp((y + vh * .35 - band.offsetTop) / (band.offsetHeight - vh * .65)), e = ease(span(p, .04, .56)), W = st.clientWidth, h = st.clientHeight, R = Math.min(W, h) * .34, k = grow(1, Math.max(W, h) / R * 7, e), a = R * k, w = R * .19 * k, x = W / 2, yy = h / 2, t = (1 - e) * -.5, C = Math.cos(t), S = Math.sin(t);
      // Twelve corners of a thick X
      const P = [[0, -w], [a - w, -a], [a, -a + w], [w, 0], [a, a - w], [a - w, a], [0, w], [-a + w, a], [-a, a - w], [-w, 0], [-a, -a + w], [-a + w, -a]];
      c.style.clipPath = e >= 1 ? 'none' : `polygon(${P.map(([u, v]) => `${(x + u * C - v * S).toFixed(1)}px ${(yy + u * S + v * C).toFixed(1)}px`).join(',')})`;
      st.style.setProperty('--p', p.toFixed(4)); st.style.setProperty('--d', ease(span(p, .46, .78)).toFixed(4)); st.style.setProperty('--b', span(p, .76, .88).toFixed(4));
    };
  })();

  /* ---- Scissors cutting along a dashed line all the way down the page ---- */
  const cv = $('#trail'), pen = cv && !still && cv.getContext('2d'); let pts = [], dpr = 1, head = null, gap = 0, hair = [], prevA = 0;
  const plot = () => {
    if (!pen) return; dpr = Math.min(2, devicePixelRatio || 1); cv.width = vw * dpr; cv.height = cv.clientHeight * dpr;
    const A = []; $$('[data-cut]').forEach((s, si) => { const r = s.getBoundingClientRect(), top = r.top + scrollY; /* On a phone the words fill the width, so the cut keeps to the edges and crosses between sections. */ const side = si % 2 ? 5 : 95, room = Math.min(20, 70 / r.height * 100), way = vw < 821 ? (s.classList.contains('cta') ? '50,1 50,22' : `${side},${room} ${side},${100 - room}`) : s.dataset.cut; way.trim().split(/\s+/).forEach(q => { const [x, yy] = q.split(',').map(Number); A.push([r.left + r.width * x / 100, top + r.height * yy / 100]); }); });
    A.sort((a, b) => a[1] - b[1]); pts = []; if (A.length < 2) return;
    // A smooth curve through the marks, sampled every few pixels
    const n = A.length; let last = null;
    for (let i = 0; i < n - 1; i++) { const a = A[Math.max(0, i - 1)], b = A[i], c = A[i + 1], d = A[Math.min(n - 1, i + 2)], L = Math.hypot(c[0] - b[0], c[1] - b[1]), m = Math.max(2, Math.ceil(L / 5)), ty1 = Math.max(0, (c[1] - a[1]) / 2), ty2 = Math.max(0, (d[1] - b[1]) / 2), lim = (c[1] - b[1]) * 2.4, tx1 = (c[0] - a[0]) / 2, tx2 = (d[0] - b[0]) / 2;
      for (let j = 0; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t, f = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, -2 * t3 + 3 * t2, t3 - t2], p = [f[0] * b[0] + f[1] * tx1 + f[2] * c[0] + f[3] * tx2, f[0] * b[1] + f[1] * Math.min(ty1, lim) + f[2] * c[1] + f[3] * Math.min(ty2, lim)]; p[1] = last ? Math.max(last[1], p[1]) : p[1]; p[2] = last ? last[2] + Math.hypot(p[0] - last[0], p[1] - last[1]) : 0; pts.push(p); last = p; } }
  };
  const blade = (s, open) => { // one half of the scissors, drawn in the logo's style
    pen.save(); pen.scale(1, s); pen.rotate(-open); const path = f => { pen.beginPath(); pen.moveTo(58, 2); pen.quadraticCurveTo(26, -9, -2, -6); pen.lineTo(-30, 7); pen.lineTo(-27, 13); pen.lineTo(2, 4); pen.closePath(); pen[f](); pen.beginPath(); pen.ellipse(-41, 15, 13, 10, .35, 0, 7); pen[f](); };
    pen.lineJoin = 'round'; pen.strokeStyle = '#ece6db'; pen.lineWidth = 11; path('stroke'); pen.strokeStyle = '#14100d'; pen.lineWidth = 6; path('stroke'); pen.fillStyle = '#c9c4bb'; path('fill'); pen.fillStyle = '#f4831f'; pen.beginPath(); pen.ellipse(-41, 15, 7, 5, .35, 0, 7); pen.fill(); pen.strokeStyle = '#14100d'; pen.lineWidth = 2.5; pen.stroke(); pen.restore();
  };
  const trail = dt => {
    if (!pen) return; pen.setTransform(dpr, 0, 0, dpr, 0, 0); pen.clearRect(0, 0, vw, cv.height / dpr); if (!pts.length) return;
    const want = y + vh * .56, first = pts[0][1], end = pts[pts.length - 1][1]; let lo = 0, hi = pts.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; pts[m][1] < want ? lo = m + 1 : hi = m; }
    const L = pts[lo][2]; if (head === null || Math.abs(head - L) > 4000) head = L; const old = head; head += (L - head) * (1 - Math.exp(-dt * 9)); const moved = Math.abs(head - old); gap += moved;
    let i = Math.min(pts.length - 1, Math.round(clamp(head / pts[pts.length - 1][2]) * (pts.length - 1))); while (i > 0 && pts[i][2] > head) i--; while (i < pts.length - 2 && pts[i + 1][2] < head) i++;
    // Dashes: bright ahead, a faint mark where it has been cut.
    pen.lineWidth = vw < 821 ? 2.5 : 3.2; pen.lineCap = 'round';
    for (const ahead of [0, 1]) { pen.strokeStyle = ahead ? '#e0700f' : '#e0700f55'; pen.beginPath(); for (let j = ahead ? i : 0, hiJ = ahead ? pts.length - 1 : i; j < hiJ; j++) { const a = pts[j], b = pts[j + 1], ay = a[1] - y; if (ay < -30 || ay > vh + 90 || a[2] % 24 > 12) continue; pen.moveTo(a[0], ay); pen.lineTo(b[0], b[1] - y); } pen.stroke(); }
    if (want < first - 60 || want > end + vh * .5) { return; }
    const p = pts[i], a = pts[Math.max(0, i - 5)], b = pts[Math.min(pts.length - 1, i + 7)], ang = Math.atan2(b[1] - a[1], b[0] - a[0]); let da = ang - prevA; da = Math.atan2(Math.sin(da), Math.cos(da)); prevA += da * Math.min(1, dt * 12);
    const sx = p[0], sy = p[1] - y, k = vw < 821 ? .6 : 1, open = .1 + .36 * Math.abs(Math.sin(gap / 46));
    if (moved > 3 && hair.length < 26 && Math.random() < .45) hair.push({x: sx, y: p[1], vx: (Math.random() - .5) * 110, vy: -50 - Math.random() * 70, r: Math.random() * 6, vr: (Math.random() - .5) * 9, l: 5 + Math.random() * 8, t: 0});
    pen.save(); pen.lineWidth = 2; hair = hair.filter(h => { h.t += dt; h.vy += 460 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.r += h.vr * dt; if (h.t > 1.3) return false; pen.globalAlpha = 1 - h.t / 1.3; pen.strokeStyle = '#8b5a2b'; pen.beginPath(); pen.arc(h.x, h.y - y, h.l, h.r, h.r + 1.3); pen.stroke(); return true; }); pen.restore();
    pen.save(); pen.translate(sx, sy); pen.rotate(prevA); pen.scale(k, k); blade(1, open); blade(-1, open); pen.fillStyle = '#14100d'; pen.beginPath(); pen.arc(0, 0, 3.4, 0, 7); pen.fill(); pen.restore();
  };

  /* ---- Smaller things tied to the scroll ---- */
  const drift = $$('[data-drift]').map(el => ({el, by: +el.dataset.drift, box: el.parentElement})), rails = $$('.rail').map(el => ({el, t: $('.track', el), dir: +el.dataset.dir})), menu = $('.menu'), grow1 = $('.grow'), fill = $('.fill'), words = fill ? $$('span', fill) : [], pole = $('.pole i'), nav = $('.nav'), q = $('.qrow'), cards = q ? $$('blockquote', q) : [];
  let lastY = -1, vel = 0;
  const minor = () => {
    for (const d of drift) { const r = d.box.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) continue; const t = clamp((r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2), -1, 1), big = d.el.offsetHeight - r.height; d.el.style.transform = big > 20 ? `translateY(${mix(0, -big, (1 - t) / 2)}px)` : `translateY(${t * d.by * 3}px) scale(1.12)`; }
    if (menu) { const r = menu.getBoundingClientRect(), p = clamp((vh - r.top) / (vh + r.height)); grow1.style.setProperty('--p', clamp(p * 1.7)); const wide = vw > 820; rails.forEach(x => { const room = Math.max(0, x.t.scrollWidth - vw); x.t.style.transform = wide ? `translateX(${x.dir < 0 ? -p * room * .55 : -room * .55 + p * room * .55}px)` : ''; }); }
    if (fill) { const r = fill.getBoundingClientRect(), p = clamp((vh * .86 - r.top) / (r.height + vh * .34)) * (words.length + 6); words.forEach((w, i) => w.style.setProperty('--l', clamp((p - i) / 6).toFixed(2))); }
    const max = H.scrollHeight - vh; if (pole) { pole.style.setProperty('--sp', max > 0 ? clamp(y / max) : 1); pole.style.setProperty('--py', y * .25 + 'px'); } nav && nav.classList.toggle('tight', y > 120);
  };
  const lean = () => { if (!cards.length) return; const r = q.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return; cards.forEach((c, i) => { const x = c.offsetLeft - q.scrollLeft + c.offsetWidth / 2, t = clamp((x - vw / 2) / vw, -1.2, 1.2); c.style.transform = `rotate(${(t * 2.6 + (i % 2 ? .8 : -.8)).toFixed(2)}deg) translateY(${(t * t * 34).toFixed(1)}px) skewX(${clamp(vel * -.02, -4, 4).toFixed(2)}deg)`; }); };

  let was = 0, qx = 0;
  const loop = now => {
    const dt = Math.min(.05, (now - was) / 1000 || .016); was = now; if (lenis) lenis.raf(now); y = scrollY;
    if (q) { vel += ((q.scrollLeft - qx) * 2 - vel) * .15; qx = q.scrollLeft; }
    if (y !== lastY) { heroDraw && heroDraw(); bandDraw && bandDraw(); minor(); lastY = y; } lean(); trail(dt); requestAnimationFrame(loop);
  };
  const size = () => { vw = innerWidth; vh = innerHeight; lastY = -1; plot(); glides(); };

  /* ---- Things that arrive as you reach them ---- */
  const see = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); see.unobserve(e.target); } }), {rootMargin: '0px 0px -12% 0px'});
  $$('.rise,.big,.duo,.spin').forEach(e => see.observe(e));

  /* ---- Sliding highlight behind the menu and the tabs ---- */
  const glide = (box, to) => { const g = $('.glide', box); if (!g) return; if (!to) { box.style.setProperty('--go', 0); return; } box.style.setProperty('--gx', to.offsetLeft + 'px'); box.style.setProperty('--gw', to.offsetWidth + 'px'); box.style.setProperty('--go', 1); };
  const menuBox = $('#menu'), cur = () => $('[aria-current]', menuBox), tabs = $('.tabs');
  const glides = () => { glide(menuBox, cur()); if (tabs) glide(tabs, $('[aria-selected=true]', tabs)); };
  $$('a', menuBox).forEach(a => { a.addEventListener('pointerenter', () => glide(menuBox, a)); a.addEventListener('focus', () => glide(menuBox, a)); }); menuBox.addEventListener('pointerleave', () => glide(menuBox, cur()));
  const burger = $('.burger'), fold = v => { burger.setAttribute('aria-expanded', v); menuBox.classList.toggle('open', v); }; burger.addEventListener('click', () => fold(burger.getAttribute('aria-expanded') !== 'true')); D.addEventListener('keydown', e => e.key === 'Escape' && fold(false)); D.addEventListener('click', e => { if (!e.target.closest('.nav')) fold(false); });

  /* ---- Service tabs and the deck of photos ---- */
  if (tabs) {
    const bs = $$('[role=tab]', tabs), ph = $$('.deck .ph'), n = ph.length; let order = ph.map((_, i) => i);
    const lay = () => order.forEach((c, i) => { ph[c].dataset.p = i; });
    const pick = (i, focus) => { if (bs[i].getAttribute('aria-selected') !== 'true') { const top = ph[order[0]]; top.classList.remove('throw'); void top.offsetWidth; top.classList.add('throw'); setTimeout(() => top.classList.remove('throw'), 750); } bs.forEach((b, j) => { b.setAttribute('aria-selected', j === i); b.tabIndex = j === i ? 0 : -1; $('#' + b.getAttribute('aria-controls')).hidden = j !== i; }); while (order[0] !== i) order.push(order.shift()); lay(); glide(tabs, bs[i]); if (focus) bs[i].focus(); };
    lay(); bs.forEach((b, i) => { b.addEventListener('click', () => pick(i)); b.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (d) { e.preventDefault(); pick((i + d + n) % n, true); } }); });
    ph.forEach((c, i) => c.addEventListener('click', () => pick(c.dataset.p === '0' ? (i + 1) % n : i)));
  }

  /* ---- Drag to scroll with a mouse ---- */
  $$('.rail,.qrow').forEach(el => { let sx = 0, sl = 0, on = false, far = 0, v = 0, lx = 0; el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; on = true; sx = lx = e.clientX; sl = el.scrollLeft; far = v = 0; }); addEventListener('pointermove', e => { if (!on) return; far = Math.max(far, Math.abs(e.clientX - sx)); if (far > 5) el.classList.add('drag'); v = lx - e.clientX; lx = e.clientX; el.scrollLeft = sl + sx - e.clientX; }); addEventListener('pointerup', () => { if (!on) return; on = false; const go = () => { if (Math.abs(v) < .5 || on) { el.classList.remove('drag'); return; } el.scrollLeft += v; v *= .93; requestAnimationFrame(go); }; go(); }); el.addEventListener('click', e => { if (far > 5) { e.preventDefault(); e.stopPropagation(); far = 0; } }, true); el.addEventListener('dragstart', e => e.preventDefault()); });
  $$('[data-q]').forEach(b => b.addEventListener('click', () => q.scrollBy({left: +b.dataset.q * (cards[0].offsetWidth + 20), behavior: still ? 'auto' : 'smooth'})));

  /* ---- Maps load only when asked ---- */
  D.addEventListener('click', e => { const b = e.target.closest('[data-map]'); if (!b) return; const box = b.closest('.map'), f = D.createElement('iframe'); f.src = b.dataset.map; f.title = b.dataset.title; f.referrerPolicy = 'no-referrer-when-downgrade'; f.allowFullscreen = true; $('img', box).replaceWith(f); b.remove(); });

  /* ---- Next free chair, live from the booking book ---- */
  if (window.BX && BX.on) fetch(BX.api + '/next').then(r => r.ok ? r.json() : {}).then(n => $$('[data-next]').forEach(el => { const t = n[el.dataset.next]; if (!t) return; if (el.hasAttribute('data-plain')) el.textContent = t; else { $('b', el).textContent = t; el.hidden = false; plot(); } })).catch(() => {});

  /* ---- Feedback ---- */
  const say = $('form.say'); if (say) say.addEventListener('submit', async e => { e.preventDefault(); const b = $('.btn', say), m = $('.msg', say); b.disabled = true; m.textContent = ''; try { const r = await fetch(BX.api + '/feedback', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(Object.fromEntries(new FormData(say)))}), j = await r.json(); if (!r.ok) throw Error(j.message); say.reset(); m.textContent = 'Thanks. Your message is with us.'; } catch (x) { m.textContent = x.message && !/fetch|JSON/i.test(x.message) ? x.message : 'That did not send. Please check your internet and try again.'; } b.disabled = false; });

  /* ---- Close the X between pages ---- */
  if (!still) D.addEventListener('click', e => { const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute('download') || a.origin !== location.origin || /wp-admin|wp-login|bx_ics/.test(a.href) || (a.pathname === location.pathname && a.search === location.search)) return; e.preventDefault(); H.classList.add('leaving'); setTimeout(() => location.href = a.href, 480); });
  addEventListener('pageshow', e => { if (e.persisted) H.classList.remove('leaving'); });

  addEventListener('resize', size); new ResizeObserver(() => plot()).observe($('#main')); if (D.fonts) D.fonts.ready.then(size); size(); requestAnimationFrame(loop); window.BXok = 1;
})();
