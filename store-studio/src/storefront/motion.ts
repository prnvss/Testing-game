import {ENTRANCE, styleOf} from './sections';
import type {Motion as Settings} from '../model';

export interface MotionOptions extends Settings {edit: boolean}

/** Pieces of a block that arrive one after another. */
const UNITS = 'article,.pc,li,blockquote,.q,.fig,form,h1,h2,.head>p,.copy>p,.copy>.row,.copy>.btn,.copy>.more,.intro>*,.kicker,.tabs,.fan>*,.panels>*,.stage,.pane,.toys,.shotside,.groups,.note,.mark,.big,.ring,.field .mid,.slide,.blocks>i';
/** Photos that drift a little slower than the page. */
const DRIFT = '.hero-poster .stage>img,.hero-rounded .stage>img,.hero-triptych .panels>img,.hero-split .shotside img,.products-lookbook .big>img,.tiles-edge .im img,.tiles-labels .im img,.tiles-split .im img,.newsletter-photo>img,.media-cards .im img,.hotspots-scene article>img';
/** Blocks whose top edge is a dark or busy picture, where a clear menu must be white. */
const PICTURE = '.hero-dive,.hero-drift,.hero-plate,.hero-poster,.statement-words,.statement-steps,.logos-aurora,.booking-table,.hero-slides,.hero-boardroom,.hero-lacquer,.statement-band,.hero-arch,.hero-spectrum,.statement-join,.statement-figure,.media-framed,.media-slant';
const STILL = '(prefers-reduced-motion:reduce)';

/**
 * Drives everything that moves with the page. It only ever writes classes and custom properties
 * (`--p` progress, `--y` offset, `--s` header shrink), so if it never runs, nothing stays hidden.
 */
export class Motion {
  private set: MotionOptions = {level: 'full', hover: '', intro: 'none', cursor: false, edit: false};
  private arrive: IntersectionObserver;
  private sizes: ResizeObserver;
  private seen = new Set<string>();
  private was = 0;
  private pins: {el: HTMLElement; soft: boolean; p: number}[] = [];
  private see: IntersectionObserver;
  private drifts: {el: HTMLElement; base: HTMLElement; y: string}[] = [];
  private rings: {el: HTMLElement; turn: number; drag: number}[] = [];
  private frame = 0;
  private vh = 0;
  private cursor?: HTMLElement;
  private timers = new Set<number>();
  private quiet = matchMedia(STILL);
  private target: HTMLElement | Window;

  private scroller: HTMLElement;
  private page: HTMLElement;
  private root: ShadowRoot;
  private block: boolean;

  constructor(scroller: HTMLElement, page: HTMLElement, root: ShadowRoot, block = false) {
    this.scroller = scroller;
    this.page = page;
    this.root = root;
    this.block = block;
    this.target = block ? window : scroller;
    this.arrive = new IntersectionObserver(this.onArrive, {root: block ? null : scroller, rootMargin: '0px 0px -7% 0px', threshold: 0.01});
    this.see = new IntersectionObserver(this.onSee, {root: block ? null : scroller, rootMargin: '0px 0px -14% 0px', threshold: 0.01});
    this.sizes = new ResizeObserver(this.queue);
    this.sizes.observe(scroller);
    this.sizes.observe(page);
    this.target.addEventListener('scroll', this.queue, {passive: true});
    if (block) window.addEventListener('resize', this.queue);
    this.quiet.addEventListener('change', this.onQuiet);
    page.addEventListener('pointerdown', this.onDown);
    page.addEventListener('pointermove', this.onTilt, {passive: true});
    page.addEventListener('pointerover', this.onGlide);
    page.addEventListener('pointerleave', this.onGlide, true);
    scroller.addEventListener('pointermove', this.onCursor, {passive: true});
    scroller.addEventListener('pointerleave', this.offCursor);
  }
  destroy() {
    this.arrive.disconnect();
    this.see.disconnect();
    this.sizes.disconnect();
    this.target.removeEventListener('scroll', this.queue);
    window.removeEventListener('resize', this.queue);
    this.quiet.removeEventListener('change', this.onQuiet);
    cancelAnimationFrame(this.frame);
    this.timers.forEach(t => window.clearTimeout(t));
  }

  private get on() {return this.set.level !== 'off' && !this.quiet.matches;}
  private get scenes() {return this.set.level === 'full' && !this.quiet.matches;}

  configure(next: MotionOptions) {
    const was = this.set;
    this.set = next;
    this.scroller.dataset.hover = this.on ? next.hover : 'none';
    this.scroller.classList.toggle('still', !this.scenes);
    this.scroller.classList.toggle('quiet', !this.on);
    if (was.level !== next.level || was.edit !== next.edit) this.restart();
    if (next.cursor && !next.edit && this.on && !this.block && matchMedia('(hover:hover) and (pointer:fine)').matches) {
      if (!this.cursor) {
        this.cursor = document.createElement('div');
        this.cursor.className = 'cur';
        this.root.append(this.cursor);
      }
    } else {
      this.cursor?.remove();
      this.cursor = undefined;
    }
  }
  /** Forget what has already arrived, so entrances play again. */
  restart() {
    this.seen.clear();
    this.page.querySelectorAll<HTMLElement>('.s').forEach(n => {delete n.dataset.m;});
  }
  /** Plays the opening curtain. */
  intro(name: string) {
    if (!this.on || this.set.intro === 'none' || this.set.edit || this.block) return;
    const n = document.createElement('div');
    n.className = `intro intro-${this.set.intro}`;
    n.setAttribute('aria-hidden', 'true');
    n.setAttribute('style', this.scroller.getAttribute('style') ?? '');
    n.innerHTML = '<i></i><i></i><b></b>';
    n.querySelector('b')!.textContent = name;
    this.root.append(n);
    this.later(() => n.remove(), 2300);
  }
  private later(fn: () => void, ms: number) {
    const t = window.setTimeout(() => {this.timers.delete(t); fn();}, ms);
    this.timers.add(t);
  }

  /** Call after every render: picks up blocks that are new or were redrawn. */
  /** A wordmark is drawn as wide as the page allows, whatever font it is in. */
  private fit = () => {
    this.page.querySelectorAll<SVGSVGElement>('.mark').forEach(svg => {
      const text = svg.querySelector('text')!;
      const size = Number(text.getAttribute('font-size'));
      const wide = text.getComputedTextLength();
      if (!wide) return;
      const next = Math.min(420, (size * 940) / wide);
      text.setAttribute('font-size', String(next));
      text.setAttribute('x', '500');
      text.setAttribute('y', String(next * 0.84));
      svg.setAttribute('viewBox', `0 0 1000 ${Math.round(next * 1.1)}`);
    });
  };

  refresh() {
    this.fit();
    document.fonts.ready.then(this.fit);
    this.sizeType();
    document.fonts.ready.then(() => {this.sizeType(); this.aim();});
    const before = new Map(this.pins.map(x => [x.el, x.p]));
    this.pins = [...this.page.querySelectorAll<HTMLElement>('.pin')].map(el => ({el, soft: 'soft' in el.dataset, p: before.get(el) ?? -1}));
    this.rings = [...this.page.querySelectorAll<HTMLElement>('[data-ring]')].map(el => this.rings.find(r => r.el === el) ?? {el, turn: Number(el.dataset.turn) || 0, drag: 0});
    const old = new Map(this.drifts.map(d => [d.el, d]));
    this.drifts = [];
    if (this.scenes) {
      this.page.querySelectorAll<HTMLElement>('[data-par]').forEach(el => {
        el.style.setProperty('--f', el.dataset.par!);
        this.drifts.push(old.get(el) ?? {el, base: el.closest<HTMLElement>('.s') ?? el, y: ''});
      });
      this.page.querySelectorAll<HTMLElement>('[data-near]').forEach(el => this.drifts.push(old.get(el) ?? {el, base: el, y: ''}));
      this.page.querySelectorAll<HTMLElement>(DRIFT).forEach(el => {
        el.classList.add('px');
        this.drifts.push(old.get(el) ?? {el, base: el.parentElement!, y: ''});
      });
    } else this.page.querySelectorAll('.px').forEach(el => el.classList.remove('px'));

    this.page.querySelectorAll<HTMLElement>('[data-see]:not(.seen)').forEach(el => {
      if (this.on && !this.seen.has(`see:${el.closest<HTMLElement>('.s')?.dataset.sid}`)) this.see.observe(el);
      else el.classList.add('seen');
    });
    this.page.querySelectorAll<HTMLElement>('.s').forEach(n => {
      if (n.dataset.m) return;
      n.dataset.m = '1';
      const sid = n.dataset.sid ?? '';
      if (!this.on || this.seen.has(sid) || n.matches('.header,.announcement')) return;
      const [type, variant] = [n.classList[1], n.classList[2]?.slice(n.classList[1].length + 1) ?? ''];
      const family = styleOf(type, variant)?.family;
      const kind = n.dataset.anim || (family ? ENTRANCE[family] : 'rise');
      if (kind === 'none') return void this.seen.add(sid);
      n.dataset.e = kind;
      const units = [...n.querySelectorAll<HTMLElement>(UNITS)].filter(u => !u.closest('.pin') && !u.parentElement!.closest('.u'));
      units.forEach(u => {
        if (u.parentElement!.closest('.u')) return;
        u.classList.add('u');
        if ((kind === 'mask' || kind === 'letters') && /^H[12]$/.test(u.tagName) && !this.set.edit && !u.children.length) this.split(u, kind === 'letters');
        this.arrive.observe(u);
      });
    });
    this.tick();
  }

  /** Wraps each word (or letter) of a heading so it can rise from behind an edge. */
  private split(h: HTMLElement, letters: boolean) {
    const text = h.textContent ?? '';
    if (!text.trim() || text.length > 160) return;
    h.setAttribute('aria-label', text);
    h.replaceChildren();
    let k = 0;
    text.split(/(\s+)/).forEach(w => {
      if (!w.trim()) return void h.append(w);
      const out = document.createElement('span');
      out.className = 'mw';
      out.setAttribute('aria-hidden', 'true');
      for (const ch of letters ? [...w] : [w]) {
        const s = document.createElement('span');
        s.className = 'ml';
        s.style.setProperty('--k', String(k++));
        s.textContent = ch;
        out.append(s);
      }
      h.append(out);
    });
    h.classList.add('sp');
  }

  private onSee = (entries: IntersectionObserverEntry[]) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      this.see.unobserve(e.target);
      e.target.classList.add('seen');
      const sid = e.target.closest<HTMLElement>('.s')?.dataset.sid;
      if (!e.target.parentElement!.querySelector('[data-see]:not(.seen)')) this.seen.add(`see:${sid}`);
    }
  };
  /** Sets `data-fit` type as wide as its box, and no taller than `data-tall` of the screen. */
  private sizeType = () => {
    const tall = this.block ? window.innerHeight : this.scroller.clientHeight;
    const jobs = [...this.page.querySelectorAll<HTMLElement>('[data-fit]')].map(el => {
      const text = el.firstElementChild as HTMLElement | null, size = parseFloat(getComputedStyle(el).fontSize);
      return {el, size, wide: text?.offsetWidth ?? 0, room: el.clientWidth * Number(el.dataset.fit), cap: Number(el.dataset.tall ?? 9) * tall};
    });
    for (const j of jobs) if (j.wide && j.room) j.el.style.fontSize = `${Math.min((j.size * j.room) / j.wide, j.cap).toFixed(1)}px`;
  };
  /** Finds the widest stroke near the middle of a word, which is where the camera flies through it. */
  private aim = () => {
    this.page.querySelectorAll<SVGSVGElement>('[data-through]').forEach(svg => {
      const text = svg.querySelector('text')!, word = text.textContent ?? '', W = svg.clientWidth, H = svg.clientHeight;
      if (!word || !W) return;
      const css = getComputedStyle(text), draw = document.createElement('canvas').getContext('2d', {willReadFrequently: true})!;
      const font = (px: number) => `${css.fontStyle} ${css.fontWeight} ${px}px ${css.fontFamily}`;
      draw.font = font(100);
      const size = Math.min((100 * W * 0.94) / draw.measureText(word).width, H * 0.8);
      const k = 480 / W, w = 480, h = Math.max(1, Math.round(H * k));
      draw.canvas.width = w;
      draw.canvas.height = h;
      draw.font = font(size * k);
      draw.textAlign = 'center';
      const box = draw.measureText(word), base = h / 2 + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2;
      draw.fillText(word, w / 2, base);
      const ink = draw.getImageData(0, 0, w, h).data, far = new Int16Array(w * h);
      let best = -1, bx = w / 2, by = h / 2;
      // Distance to the nearest edge, in two passes.
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {const i = y * w + x; far[i] = ink[i * 4 + 3] > 128 ? Math.min(far[i - 1], far[i - w], far[i - w - 1], far[i - w + 1]) + 1 : 0;}
      for (let y = h - 2; y > 0; y--) for (let x = w - 2; x > 0; x--) {
        const i = y * w + x;
        if (!far[i]) continue;
        far[i] = Math.min(far[i], far[i + 1] + 1, far[i + w] + 1, far[i + w + 1] + 1, far[i + w - 1] + 1);
        const score = far[i] - Math.abs(x - w / 2) * 0.03;
        if (score > best) [best, bx, by] = [score, x, y];
      }
      const clear = Math.max(1, far[Math.round(by) * w + Math.round(bx)]) / k;
      text.setAttribute('x', String(W / 2));
      text.setAttribute('y', String(base / k));
      text.style.fontSize = `${size}px`;
      svg.style.setProperty('--ox', `${bx / k}px`);
      svg.style.setProperty('--oy', `${by / k}px`);
      svg.style.setProperty('--far', ((Math.hypot(W, H) / clear) * 0.75).toFixed(1));
    });
  };
  private onGlide = (ev: PointerEvent) => {
    const t = ev.target as HTMLElement, row = this.page.querySelector<HTMLElement>('[data-glide]');
    if (!row) return;
    const to = ev.type === 'pointerover' && row.contains(t) ? t.closest<HTMLElement>('.nav') : null;
    row.classList.toggle('lit', !!to);
    if (!to) return;
    row.style.setProperty('--gx', `${to.offsetLeft}px`);
    row.style.setProperty('--gw', `${to.offsetWidth}px`);
  };
  /** Sends a copy of the product's picture to the bag. Resolves when it lands. */
  async fly(from: HTMLElement | null, bag: HTMLElement | null) {
    const a = from?.getBoundingClientRect(), b = bag?.getBoundingClientRect();
    if (!this.on || this.set.edit || !a?.width || !b?.width) return;
    const host = this.scroller.getBoundingClientRect(), size = Math.min(220, a.width, a.height || a.width);
    const pic = from!.cloneNode() as HTMLElement;
    pic.removeAttribute('class');
    pic.className = 'flying';
    pic.style.cssText = `width:${size}px;height:${size}px;left:${a.left + a.width / 2 - size / 2 - host.left}px;top:${a.top + a.height / 2 - size / 2 - host.top}px`;
    this.root.append(pic);
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
    await pic.animate([
      {transform: 'none', borderRadius: '12%', offset: 0},
      {transform: `translate(${dx * 0.3}px,${dy * 0.3 - 70}px) scale(.72) rotate(-9deg)`, borderRadius: '30%', offset: 0.4, easing: 'cubic-bezier(.5,0,.9,.5)'},
      {transform: `translate(${dx}px,${dy}px) scale(.08) rotate(14deg)`, borderRadius: '50%', offset: 1},
    ], {duration: 620, easing: 'cubic-bezier(.2,.8,.4,1)'}).finished.catch(() => {});
    pic.remove();
    bag!.animate([{transform: 'none'}, {transform: 'translateY(4px) scale(1.25,.8)'}, {transform: 'translateY(-7px) scale(.9,1.2)'}, {transform: 'none'}], {duration: 420, easing: 'ease-out'});
  }
  get moves() {return this.on && !this.set.edit;}

  private onArrive = (entries: IntersectionObserverEntry[]) => {
    let n = 0;
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const u = e.target as HTMLElement;
      this.arrive.unobserve(u);
      const wait = Math.min(n++, 9) * 75;
      u.style.setProperty('--d', `${wait}ms`);
      u.classList.add('go');
      this.seen.add(u.closest<HTMLElement>('.s')?.dataset.sid ?? '');
      u.querySelectorAll<HTMLElement>('[data-count]').forEach(b => this.countUp(b));
      this.later(() => {
        if (u.classList.contains('sp')) {
          u.textContent = u.getAttribute('aria-label');
          u.removeAttribute('aria-label');
        }
        u.classList.remove('u', 'go', 'sp');
        u.style.removeProperty('--d');
      }, wait + (u.classList.contains('sp') ? 2000 : 1200));
    }
  };
  private countUp(b: HTMLElement) {
    if (this.set.edit) return;
    const text = b.textContent ?? '', m = /[\d.,]+/.exec(text);
    if (!m) return;
    const to = parseFloat(m[0].replace(/,/g, '')), places = (m[0].split('.')[1] ?? '').length, t0 = performance.now();
    if (!Number.isFinite(to)) return;
    const step = (t: number) => {
      const q = Math.min(1, (t - t0) / 1300), v = to * (1 - (1 - q) ** 4);
      b.textContent = q < 1 ? text.replace(m[0], v.toLocaleString('en', {minimumFractionDigits: places, maximumFractionDigits: places, useGrouping: m[0].includes(',')})) : text;
      if (q < 1 && b.isConnected) requestAnimationFrame(step);
      else b.textContent = text;
    };
    requestAnimationFrame(step);
  }

  private onQuiet = () => {this.configure(this.set); this.restart(); this.refresh();};
  private queue = () => {
    if (!this.frame) this.frame = requestAnimationFrame(() => {this.frame = 0; this.tick();});
  };
  private tick() {
    const vh = this.block ? window.innerHeight : this.scroller.clientHeight;
    const top = this.block ? 0 : this.scroller.getBoundingClientRect().top;
    if (vh && vh !== this.vh) {
      this.vh = vh;
      this.page.style.setProperty('--vh', `${vh}px`);
      this.sizeType();
      this.aim();
    }
    let gliding = false;
    const p = this.pins.map(x => {
      if (!this.scenes) return Number(x.el.dataset.still);
      const r = x.el.getBoundingClientRect(), room = r.height - vh;
      const want = room > 0 ? Math.max(0, Math.min(1, (top - r.top) / room)) : Number(x.el.dataset.still);
      // A scene off screen, or one just drawn, starts where it should be.
      if (!x.soft || x.p < 0 || r.bottom < top || r.top > top + vh || Math.abs(want - x.p) < 0.0004) return want;
      gliding = true;
      return x.p + (want - x.p) * 0.16;
    });
    const y = this.drifts.map(d => {
      const r = d.base.getBoundingClientRect();
      return Math.max(-1.2, Math.min(1.2, (r.top - top + r.height / 2 - vh / 2) / vh)).toFixed(3);
    });
    this.pins.forEach((x, i) => {if (x.p !== p[i]) x.el.style.setProperty('--p', (x.p = p[i]).toFixed(4));});
    if (gliding) this.queue();
    this.drifts.forEach((d, i) => {if (d.y !== y[i]) d.el.style.setProperty('--y', d.y = y[i]);});
    for (const r of this.rings) {
      const b = r.el.getBoundingClientRect();
      const roll = this.scenes ? Math.max(-1, Math.min(1, (b.top - top + b.height / 2 - vh / 2) / vh)) * 50 : 0;
      r.el.style.setProperty('--turn', `${(r.turn + r.drag + roll).toFixed(2)}deg`);
    }
    const at = this.block ? window.scrollY : this.scroller.scrollTop;
    this.page.style.setProperty('--s', Math.min(1, at / 280).toFixed(3));
    this.scroller.classList.toggle('scrolled', at > 40);
    /* The capsule steps aside on the way down and comes back on the way up. */
    if (Math.abs(at - this.was) > 6) {this.scroller.classList.toggle('away', at > this.was && at > 300); this.was = at;}
    const head = this.page.querySelector<HTMLElement>('.header');
    if (!head) return;
    this.page.style.setProperty('--hh', `${head.offsetHeight}px`);
    if (head.classList.contains('header-overlay')) this.scroller.classList.toggle('on-dark', this.dark(top + 30));
  }

  /** Is the block at this height a dark one? A see-through menu needs to know. */
  private dark(y: number) {
    // On an Elementor page every block draws itself separately, so look inside each of them.
    const blocks = this.scroller.classList.contains('block')
      ? [...document.querySelectorAll('.ss-block')].flatMap(b => [...(b.shadowRoot?.querySelectorAll('.s') ?? [])])
      : [...this.page.children];
    for (const el of blocks) {
      const r = el.getBoundingClientRect();
      if (el.classList.contains('header') || r.bottom <= y || r.top > y) continue;
      if (el.classList.contains('media-grow')) return Number(el.querySelector<HTMLElement>('.pin')?.style.getPropertyValue('--p')) > 0.55;
      if (el.classList.contains('hero-dive')) return Number(el.querySelector<HTMLElement>('.pin')?.style.getPropertyValue('--p')) > 0.16;
      if (el.matches(PICTURE)) return true;
      const [red, green, blue, alpha = 1] = (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) ?? ['255', '255', '255']).map(Number);
      return alpha > 0.5 ? red * 0.3 + green * 0.59 + blue * 0.11 < 110 : getComputedStyle(this.scroller).getPropertyValue('--bg').trim() < '#8';
    }
    return false;
  }

  // ---- pointer -----------------------------------------------------------
  spin(el: HTMLElement, dir: number) {
    const r = this.rings.find(x => el.closest('.s')?.contains(x.el));
    if (!r) return;
    const n = Number(r.el.style.getPropertyValue('--n')) || 6;
    r.turn = (Math.round(r.turn / (360 / n)) + dir) * (360 / n);
    r.el.dataset.turn = String(r.turn);
    r.el.classList.add('ease');
    this.tick();
  }
  private onDown = (ev: PointerEvent) => {
    const r = this.rings.find(x => x.el.contains(ev.target as Node));
    if (!r || ev.button) return;
    const x0 = ev.clientX;
    r.el.classList.remove('ease');
    const move = (e: PointerEvent) => {
      r.drag = (e.clientX - x0) * 0.32;
      if (Math.abs(r.drag) > 3) r.el.classList.add('drag');
      this.tick();
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      r.turn += r.drag;
      r.drag = 0;
      r.el.dataset.turn = String(r.turn);
      this.later(() => r.el.classList.remove('drag'), 30);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  private onTilt = (ev: PointerEvent) => {
    if (this.set.hover !== 'tilt' || !this.on || ev.pointerType !== 'mouse') return;
    const el = (ev.target as HTMLElement).closest<HTMLElement>('.pc,.tiles article,.journal article,.cells article');
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--tx', `${((ev.clientY - r.top) / r.height - 0.5) * -9}deg`);
    el.style.setProperty('--ty', `${((ev.clientX - r.left) / r.width - 0.5) * 11}deg`);
  };
  private onCursor = (ev: PointerEvent) => {
    if (!this.cursor || ev.pointerType !== 'mouse') return;
    const b = this.scroller.getBoundingClientRect(), t = ev.target as HTMLElement;
    const drag = !!t.closest('[data-ring]'), hot = !!t.closest('button,a,select,summary');
    this.cursor.style.translate = `${ev.clientX - b.left}px ${ev.clientY - b.top}px`;
    this.cursor.className = `cur on${drag ? ' drag' : hot ? ' hot' : ''}`;
    this.cursor.textContent = drag ? 'Drag' : '';
  };
  private offCursor = () => {if (this.cursor) this.cursor.className = 'cur';};
}
