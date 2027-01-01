import base from './storefront.css?inline';
import scenes from './scenes.css?inline';
import house from './house.css?inline';
import kin from './kin.css?inline';
import near from './near.css?inline';
import show from './show.css?inline';
import {categoriesOf, money, MOTION, type Design, type Product, type Variation} from '../model';
import {cardOf, esc, go, icon, lookVars, pic, pickProducts, price, productCard, sectionHtml, stars, type Ctx, type UiState} from './render';
import {Motion} from './motion';

const css = base + scenes + house + kin + near + show;
/** Heroes that change slide by themselves until somebody touches them. */
const SLIDERS = new Set(['slides', 'boardroom', 'lacquer', 'combo']);

export interface Line {id: string; option: string; variation?: number; qty: number; price: number}
export interface Options {
  edit?: boolean;
  note?: string;
  /** Persist the bag between visits under this key. */
  storageKey?: string;
  onSelect?: (sectionId: string) => void;
  onEdit?: (sectionId: string, path: string, text: string) => void;
  onOpenProduct?: (productId: string) => void;
  onSubscribe?: (email: string) => Promise<void>;
  /** Sends a booking request; rejects with a message to show. */
  onBooking?: (data: Record<string, string>) => Promise<void>;
  /** One block on someone else's page (Elementor): it grows with its content and the window scrolls. */
  block?: boolean;
  /** Called before a view opens here. Return true to handle it yourself. */
  onNavigate?: (view: string) => boolean;
  /** Keep the address bar in step, so Back works and pages can be linked. */
  route?: boolean;
  /** Something was dropped between blocks: `what` is `new:type/style` or `move:id`; `before` is a block id, or '' for the end. */
  onDropBlock?: (what: string, before: string) => void;
  /** Hands linked products to WooCommerce; resolves to the checkout URL. */
  onCheckout?: (lines: {product: Product; line: Line}[]) => Promise<string>;
}
type Panel = '' | 'bag' | 'search' | 'menu' | 'wishlist';

/** Marks a drag as one of ours. */
export const DRAG = 'text/x-store-block';
const FREE_SHIPPING = 75;
const KNOWN = /^(home|shop|checkout|product:.+|shop:.+|thanks:.+)$/;

export class Storefront {
  private root: ShadowRoot;
  private scroller: HTMLElement;
  private page: HTMLElement;
  private overlay: HTMLElement;
  private design: Design;
  private opts: Options;
  private view = 'home';
  private ui: Record<string, UiState> = {};
  private bag: Line[] = [];
  private wish = new Set<string>();
  private panel: Panel = '';
  private option: Record<string, string> = {};
  private shopSort = 'featured';
  private query = '';
  private selected = '';
  private cache = new Map<string, string>();
  private drawn = '';
  private timer = 0;
  private toastTimer = 0;
  private editingText = false;
  private motion: Motion;

  constructor(host: HTMLElement, design: Design, opts: Options = {}) {
    this.design = design;
    this.opts = opts;
    this.root = host.shadowRoot ?? host.attachShadow({mode: 'open'});
    this.root.innerHTML = `<style>${css}</style><div class="ss${opts.block ? ' block' : ''}"><main class="page"></main></div><div class="over"></div><div class="toast" role="status"></div>`;
    this.scroller = this.root.querySelector('.ss')!;
    this.page = this.root.querySelector('.page')!;
    this.overlay = this.root.querySelector('.over')!;
    this.motion = new Motion(this.scroller, this.page, this.root, opts.block);
    if (opts.block) window.addEventListener('store-studio-bag', this.onBag);
    if (opts.route) {
      this.view = this.fromHash();
      window.addEventListener('popstate', this.onPop);
    }
    this.load();
    this.root.addEventListener('click', this.onClick);
    this.root.addEventListener('change', this.onChange);
    this.root.addEventListener('input', this.onInput);
    this.root.addEventListener('submit', this.onSubmit);
    this.root.addEventListener('keydown', this.onKey);
    this.root.addEventListener('focusin', () => {this.editingText = !!(this.root.activeElement as HTMLElement | null)?.isContentEditable;});
    this.root.addEventListener('focusout', this.onBlur);
    this.root.addEventListener('dblclick', this.onDouble);
    this.root.addEventListener('dragstart', this.onGrab);
    this.root.addEventListener('dragover', this.onOver);
    this.root.addEventListener('dragleave', this.onLeave);
    this.root.addEventListener('drop', this.onDrop);
    this.root.addEventListener('dragend', this.clearDrop);
    this.scroller.addEventListener('scroll', this.onRailScroll, {passive: true, capture: true});
    this.timer = window.setInterval(this.tick, 5000);
    this.render();
    if (this.view === 'home') this.motion.intro(design.name);
  }

  destroy() {
    this.motion.destroy();
    window.removeEventListener('store-studio-bag', this.onBag);
    window.removeEventListener('popstate', this.onPop);
    window.clearInterval(this.timer);
    window.clearTimeout(this.toastTimer);
    for (const [k, f] of [['click', this.onClick], ['change', this.onChange], ['input', this.onInput], ['submit', this.onSubmit], ['keydown', this.onKey], ['focusout', this.onBlur], ['dblclick', this.onDouble], ['dragstart', this.onGrab], ['dragover', this.onOver], ['dragleave', this.onLeave], ['drop', this.onDrop], ['dragend', this.clearDrop]] as [string, EventListener][]) this.root.removeEventListener(k, f);
    this.root.innerHTML = '';
  }

  update(design: Design) {
    this.design = design;
    this.bag = this.bag.filter(l => this.product(l.id));
    this.render();
  }
  setOptions(o: Partial<Options>) {
    const was = this.opts.edit;
    this.opts = {...this.opts, ...o};
    if (was !== this.opts.edit) {
      this.panel = '';
      if (this.opts.edit) this.view = 'home';
      this.cache.clear();
      this.drawn = '';
      // Trying it out starts the way a visitor would.
      if (!this.opts.edit) this.scroller.scrollTop = 0;
    }
    this.render();
    if (was && !this.opts.edit) this.motion.intro(this.design.name);
  }
  select(id: string, scroll = false) {
    this.selected = id;
    if (scroll && this.view !== 'home') this.go('home');
    this.page.querySelectorAll('.s').forEach(n => n.classList.toggle('sel', (n as HTMLElement).dataset.sid === id));
    if (!scroll) return;
    const n = this.page.querySelector<HTMLElement>(`[data-sid="${CSS.escape(id)}"]`);
    // Not scrollIntoView: that would also scroll the editor around the canvas.
    if (n) this.scroller.scrollTo({top: Math.max(0, n.offsetTop - Math.max(0, (this.scroller.clientHeight - n.offsetHeight) / 2)), behavior: 'smooth'});
  }

  // ---- state -------------------------------------------------------------
  private load() {
    if (!this.opts.storageKey) return;
    try {
      const raw = JSON.parse(localStorage.getItem(this.opts.storageKey) ?? '{}');
      if (Array.isArray(raw.bag)) this.bag = raw.bag.filter((l: Line) => l && this.product(l.id) && l.qty > 0);
      if (Array.isArray(raw.wish)) this.wish = new Set(raw.wish);
    } catch { /* a corrupt or blocked store just means an empty bag */ }
  }
  private save() {
    if (!this.opts.storageKey) return;
    try {
      localStorage.setItem(this.opts.storageKey, JSON.stringify({bag: this.bag, wish: [...this.wish]}));
    } catch { /* storage may be blocked */ }
    if (this.opts.block) window.dispatchEvent(new Event('store-studio-bag'));
  }
  /** Blocks on one page share a bag. */
  private onBag = () => {
    const was = JSON.stringify([this.bag, [...this.wish]]);
    this.load();
    if (was !== JSON.stringify([this.bag, [...this.wish]])) this.render();
  };
  private fromHash() {
    const v = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    return KNOWN.test(v) && !v.startsWith('thanks') ? v : 'home';
  }
  private onPop = () => {
    this.view = this.fromHash();
    this.panel = '';
    this.render();
    this.scroller.scrollTop = 0;
  };
  private product(id: string) {
    return this.design.products.find(p => p.id === id);
  }
  private ctx(): Ctx {
    return {design: this.design, edit: !!this.opts.edit, ui: this.ui, wish: this.wish, bagCount: this.bag.reduce((n, l) => n + l.qty, 0), note: this.opts.note};
  }
  private total() {
    return this.bag.reduce((n, l) => n + l.price * l.qty, 0);
  }
  private m(n: number) {
    return esc(money(n, this.design.currency));
  }

  // ---- rendering ---------------------------------------------------------
  private render() {
    if (this.editingText) return;
    const c = this.ctx(), d = this.design;
    this.scroller.classList.toggle('editing', c.edit);
    const vars = lookVars(d);
    this.scroller.setAttribute('style', vars);
    this.overlay.setAttribute('style', vars);
    this.root.querySelector('.toast')!.setAttribute('style', vars);
    this.motion.configure({...MOTION, ...d.motion, edit: c.edit});
    const visible = d.sections.filter(s => !s.hidden);
    const blocks = this.view === 'home'
      ? visible.map(s => ({key: s.id, html: sectionHtml(s, c)}))
      : [
          ...visible.filter(s => s.type === 'announcement' || s.type === 'header').map(s => ({key: s.id, html: sectionHtml(s, c)})),
          {key: 'view', html: `<div class="view">${this.viewHtml(c)}</div>`},
          ...visible.filter(s => s.type === 'footer').map(s => ({key: s.id, html: sectionHtml(s, c)})),
        ];
    const shape = `${this.view}|${blocks.map(b => b.key).join()}`;
    if (shape !== this.drawn) {
      this.page.innerHTML = blocks.map(b => b.html).join('');
      this.cache = new Map(blocks.map(b => [b.key, b.html]));
      this.drawn = shape;
    } else {
      blocks.forEach((b, i) => {
        if (this.cache.get(b.key) === b.html) return;
        const old = this.page.children[i];
        const scrolls = [...old.querySelectorAll('.rail')].map(r => r.scrollLeft);
        const t = document.createElement('template');
        t.innerHTML = b.html;
        const next = t.content.firstElementChild!;
        old.replaceWith(next);
        next.querySelectorAll('.rail').forEach((r, n) => {r.scrollLeft = scrolls[n] ?? 0;});
        this.cache.set(b.key, b.html);
      });
    }
    if (c.edit) {
      this.page.querySelectorAll<HTMLElement>('.s').forEach(n => {
        if (n.querySelector(':scope > .grip')) return;
        const g = document.createElement('button');
        g.type = 'button';
        g.className = 'grip';
        g.draggable = true;
        g.title = 'Drag to move this block';
        g.setAttribute('aria-label', 'Drag to move this block');
        g.innerHTML = icon('drag');
        n.append(g);
      });
      this.page.querySelectorAll<HTMLElement>('[data-edit]').forEach(n => {n.contentEditable = 'plaintext-only';});
      this.select(this.selected);
    }
    this.page.querySelectorAll<HTMLElement>('.rail').forEach(r => this.markRail(r));
    this.motion.refresh();
    this.renderPanel();
  }

  private viewHtml(c: Ctx): string {
    const d = this.design;
    const [kind, arg = ''] = this.view.split(/:(.*)/s);
    const crumbs = (label: string) => `<nav class="crumbs">${go('home', 'nav', 'Home')} / ${go('shop', 'nav', 'Shop')}${label ? ` / ${esc(label)}` : ''}</nav>`;
    if (kind === 'product') {
      const p = this.product(arg);
      if (!p) return `${crumbs('')}<div class="done"><h1>That product has gone.</h1>${go('shop', 'btn', 'See everything')}</div>`;
      const opts = this.optionsOf(p);
      const chosen = this.option[p.id] ?? '';
      const v = this.variationOf(p, chosen);
      const related = d.products.filter(x => x.id !== p.id).sort((a, b) => Number(b.category === p.category) - Number(a.category === p.category)).slice(0, 4);
      const k = cardOf(d);
      return `${crumbs(p.name)}<section class="pdp"><div class="photo">${pic(p.image, p.name)}</div><div class="info"><strong>${esc(p.brand || d.name)}</strong><h1>${esc(p.name)}</h1>${v ? `<span class="price">${this.m(v.price)}</span>` : price(p, d)}<span class="rate">${stars(p)}</span>${p.tagline ? `<p>${esc(p.tagline)}</p>` : ''}${opts.length ? `<div class="opts" role="group" aria-label="Options">${opts.map(o => `<button type="button" class="${o === chosen ? 'on' : ''}" aria-pressed="${o === chosen}" data-act="option" data-id="${esc(p.id)}" data-option="${esc(o)}" ${this.variationOf(p, o)?.soldOut ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>` : ''}<div class="row"><button type="button" class="btn" data-act="add" data-id="${esc(p.id)}" ${p.soldOut ? 'disabled' : ''}>${p.soldOut ? 'Sold out' : 'Add to bag'}</button><button type="button" class="btn ghost" data-act="wish" data-id="${esc(p.id)}">${this.wish.has(p.id) ? 'Saved' : 'Save for later'}</button></div><p class="desc">${esc(p.description)}</p></div></section><section class="rel"><h2>You may also like</h2><div class="shop" style="padding:0"><div class="grid k-${k}">${related.map(x => productCard(x, k, c)).join('')}</div></div></section>`;
    }
    if (kind === 'checkout') {
      if (!this.bag.length) return `<div class="done"><h1>Your bag is empty.</h1>${go('shop', 'btn', 'Start shopping')}</div>`;
      const ship = this.total() >= FREE_SHIPPING ? 0 : 9.95;
      const f = (n: string, l: string, extra = '', cls = '') => `<label class="${cls}">${l}<input name="${n}" required ${extra}></label>`;
      return `<section class="pay"><form data-act="pay"><h1>Checkout</h1><p class="note-demo">This is a demo checkout. No payment is taken and nothing you type is sent anywhere.</p>${f('email', 'Email', 'type="email" autocomplete="off"')}${f('first', 'First name', 'autocomplete="off"', 'half')}${f('last', 'Last name', 'autocomplete="off"', 'half')}${f('address', 'Address', 'autocomplete="off"')}${f('city', 'Suburb', 'autocomplete="off"', 'half')}${f('post', 'Postcode', 'autocomplete="off"', 'half')}<button class="btn" type="submit">Place demo order</button></form><aside><h2>Summary</h2>${this.lines(false)}<p class="sum" style="margin-top:18px;font-weight:400"><span>Shipping</span><span>${ship ? this.m(ship) : 'Free'}</span></p><p class="sum"><span>Total</span><span>${this.m(this.total() + ship)}</span></p></aside></section>`;
    }
    if (kind === 'thanks') return `<div class="done">${icon('check')}<h1>Demo order placed.</h1><p>Order ${esc(arg)}. In a live store your customer would get a confirmation email now.</p>${go('home', 'btn', 'Back to the store')}</div>`;
    const cats = categoriesOf(d), k = cardOf(d);
    const cat = cats.includes(arg) ? arg : '';
    const list = pickProducts(d, cat, 0, this.shopSort);
    return `${crumbs(cat)}<section class="shop"><h1>${esc(cat || 'Everything')}</h1><div class="filters">${['', ...cats].map(x => `<button type="button" class="${x === cat ? 'on' : ''}" data-act="go" data-to="${esc(x ? `shop:${x}` : 'shop')}">${esc(x || 'All')}</button>`).join('')}</div><div class="tools"><label>Sort: <select data-act="shopsort">${[['featured', 'featured'], ['low', 'price, low to high'], ['high', 'price, high to low'], ['name', 'name']].map(([a, b]) => `<option value="${a}" ${a === this.shopSort ? 'selected' : ''}>${b}</option>`).join('')}</select></label><span>${list.length} products</span></div><div class="grid c3 k-${k}">${list.map(p => productCard(p, k, c)).join('') || '<p class="none">No products here yet.</p>'}</div></section>`;
  }

  private lines(controls = true) {
    return this.bag.map((l, i) => {
      const p = this.product(l.id)!;
      return `<div class="li"><button type="button" data-act="go" data-to="product:${esc(p.id)}" aria-label="${esc(p.name)}">${pic(p.image, p.name)}</button><div>${esc(p.name)}<small>${esc(l.option)}</small>${controls ? `<span class="qty"><button type="button" data-act="qty" data-i="${i}" data-dir="-1" aria-label="One fewer">−</button><span>${l.qty}</span><button type="button" data-act="qty" data-i="${i}" data-dir="1" aria-label="One more">+</button></span>` : `<small>Qty ${l.qty}</small>`}</div><span class="price">${this.m(l.price * l.qty)}</span></div>`;
    }).join('');
  }

  private renderPanel(focus = false) {
    const p = this.panel, d = this.design;
    let title = '', inner = '', foot = '';
    if (p === 'bag') {
      title = 'Your bag';
      const left = FREE_SHIPPING - this.total();
      inner = this.bag.length ? this.lines() : `<p class="none">Nothing in here yet.</p>${go('shop', 'btn', 'Start shopping')}`;
      if (this.bag.length) foot = `<div class="goal"><span>${left > 0 ? `${this.m(left)} away from free shipping` : 'Free shipping unlocked'}</span><u><i style="width:${Math.min(100, (this.total() / FREE_SHIPPING) * 100)}%"></i></u></div><p class="sum"><span>Subtotal</span><span>${this.m(this.total())}</span></p><button type="button" class="btn" data-act="checkout">Checkout</button>`;
    } else if (p === 'search') {
      title = 'Search';
      inner = `<input class="find" type="search" placeholder="What are you after?" aria-label="Search products" value="${esc(this.query)}"><div class="hits">${this.hits()}</div>`;
    } else if (p === 'wishlist') {
      title = 'Saved';
      const saved = d.products.filter(x => this.wish.has(x.id));
      inner = saved.length ? saved.map(x => this.hit(x)).join('') : '<p class="none">Tap the heart on a product to save it here.</p>';
    } else if (p === 'menu') {
      title = 'Menu';
      const h = d.sections.find(s => s.type === 'header');
      const links = [...(Array.isArray(h?.props.links) ? h.props.links : []), ...categoriesOf(d).map(k => ({label: k, to: `shop:${k}`}))];
      const seen = new Set<string>();
      inner = `<div class="menu">${links.filter(l => !seen.has(l.label.toLowerCase()) && seen.add(l.label.toLowerCase())).map(l => go(l.to, 'nav', esc(l.label))).join('')}</div>`;
    }
    const drawer = this.overlay.querySelector('.drawer');
    if (!p) {
      drawer?.classList.remove('on');
      this.overlay.querySelector('.scrim')?.classList.remove('on');
      return;
    }
    if (!focus && p === 'search' && drawer?.classList.contains('on')) return;
    const keep = drawer?.classList.contains('on') && !focus;
    const scroll = this.overlay.querySelector('.in')?.scrollTop ?? 0;
    this.overlay.innerHTML = `<div class="scrim${keep ? ' on' : ''}" data-act="close"></div><aside class="drawer${p === 'menu' ? ' left' : ''}${keep ? ' on' : ''}" role="dialog" aria-label="${title}"><header><h2>${title}</h2><button type="button" class="ico" data-act="close" aria-label="Close">${icon('close')}</button></header><div class="in">${inner}</div>${foot ? `<footer>${foot}</footer>` : ''}</aside>`;
    if (keep) {
      this.overlay.querySelector('.in')!.scrollTop = scroll;
      return;
    }
    void this.overlay.offsetWidth;
    this.overlay.querySelectorAll('.scrim,.drawer').forEach(n => n.classList.add('on'));
    this.overlay.querySelector<HTMLElement>('.find,.drawer .ico')?.focus({preventScroll: true});
  }
  private hit(p: Product) {
    return `<div class="li"><button type="button" data-act="go" data-to="product:${esc(p.id)}" aria-label="${esc(p.name)}">${pic(p.image, p.name)}</button><div>${go(`product:${p.id}`, 'nav', esc(p.name))}<small>${esc(p.category)}</small></div>${price(p, this.design)}</div>`;
  }
  private hits() {
    const q = this.query.trim().toLowerCase();
    const found = q ? this.design.products.filter(p => `${p.name} ${p.brand} ${p.category} ${p.tagline}`.toLowerCase().includes(q)) : this.design.products.slice(0, 4);
    return found.length ? found.map(p => this.hit(p)).join('') : `<p class="none">No matches for “${esc(this.query)}”.</p>`;
  }

  // ---- actions -----------------------------------------------------------
  private optionsOf(p: Product) {
    return p.variations?.length ? p.variations.map(v => v.label) : p.options;
  }
  private variationOf(p: Product, label: string): Variation | undefined {
    return p.variations?.find(v => v.label === label);
  }
  /** Panels grow out of the button that opened them. */
  private open(p: Panel, from?: HTMLElement | null) {
    const host = this.scroller.getBoundingClientRect(), b = from?.getBoundingClientRect();
    this.overlay.classList.toggle('morph', !!b?.width && this.motion.moves);
    if (b) {
      const x = b.left + b.width / 2 - host.left, wide = Math.min(440, host.width);
      this.overlay.style.setProperty('--ox', `${p === 'menu' ? x : x - host.width + wide}px`);
      this.overlay.style.setProperty('--oy', `${b.top + b.height / 2 - host.top}px`);
    }
    this.panel = p;
    this.renderPanel(true);
  }
  private toast(text: string) {
    const t = this.root.querySelector('.toast')!;
    t.textContent = text;
    t.classList.add('on');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => t.classList.remove('on'), 2600);
  }
  go(to: string) {
    const view = KNOWN.test(to) ? to : 'home';
    if (this.opts.onNavigate?.(view)) return;
    this.view = view;
    if (this.opts.route) history.pushState(null, '', view === 'home' ? location.pathname + location.search : `#/${encodeURIComponent(view).replace(/%3A/g, ':')}`);
    this.panel = '';
    this.render();
    this.scroller.scrollTop = 0;
  }
  private add(id: string, el?: HTMLElement) {
    const p = this.product(id);
    if (!p || p.soldOut) return;
    const opts = this.optionsOf(p);
    const chosen = this.option[id] ?? '';
    if (opts.length && !opts.includes(chosen)) {
      if (this.view === `product:${id}`) this.toast('Choose an option first');
      else this.go(`product:${id}`);
      return;
    }
    const v = this.variationOf(p, chosen);
    if (v?.soldOut) return this.toast('That option is sold out');
    const line = this.bag.find(l => l.id === id && l.option === chosen);
    if (line) line.qty++;
    else this.bag.push({id, option: chosen, variation: v?.id, qty: 1, price: v?.price ?? p.price});
    this.save();
    this.panel = '';
    // The button may be redrawn with its block, so look at the picture first.
    const pic = el?.closest('.pc,.stage,.pdp,.dish')?.querySelector<HTMLElement>('.thing img,.shot img,.photo img,.peek img,img') ?? null;
    const fly = pic && this.motion.moves ? this.motion.fly(pic, this.bagButton()) : Promise.resolve();
    void fly.then(() => {
      if (!this.root.firstChild) return;
      this.render();
      this.open('bag', this.bagButton());
    });
  }
  private bagButton = () => [...this.page.querySelectorAll<HTMLElement>('.header [data-act=bag]')].find(n => n.offsetWidth) ?? null;
  private async checkout(btn: HTMLButtonElement) {
    const lines = this.bag.map(line => ({line, product: this.product(line.id)!}));
    if (!this.opts.onCheckout || !lines.some(l => l.product.wooId)) return this.go('checkout');
    btn.disabled = true;
    btn.textContent = 'Opening checkout…';
    try {
      window.location.assign(await this.opts.onCheckout(lines));
    } catch (e) {
      btn.disabled = false;
      btn.textContent = 'Checkout';
      this.toast(e instanceof Error ? e.message : 'Checkout could not open. Please try again.');
    }
  }

  private onClick = (ev: Event) => {
    const target = ev.target as HTMLElement;
    const el = target.closest<HTMLElement>('[data-act]');
    const act = el?.dataset.act ?? '';
    const sid = target.closest<HTMLElement>('[data-sid]')?.dataset.sid ?? '';
    const local = ['tab', 'cols', 'sort', 'slide', 'dot', 'hold', 'rail', 'spot', 'spin'];
    if (this.opts.edit) {
      if (sid) {
        this.select(sid);
        this.opts.onSelect?.(sid);
      }
      if (target.closest('a')) ev.preventDefault();
      if (!local.includes(act)) return;
    }
    if (!el || (act === 'go' && el.closest('.drag'))) return;
    const data = el.dataset;
    const ui = (this.ui[sid] ??= {});
    const count = () => {
      const v = this.design.sections.find(s => s.id === sid)?.props.items;
      return Array.isArray(v) && v.length ? v.length : 1;
    };
    switch (act) {
      case 'go': return this.go(data.to ?? 'home');
      case 'add': return this.add(data.id ?? '', el);
      case 'size': this.option[data.id ?? ''] = data.option ?? ''; return this.add(data.id ?? '', el);
      case 'spot': ui.spot = ui.spot === Number(data.n) ? -1 : Number(data.n); return this.render();
      case 'spin': return this.motion.spin(el, Number(data.dir));
      case 'wish': {
        const id = data.id ?? '';
        if (!this.wish.delete(id)) this.wish.add(id);
        this.save();
        this.toast(this.wish.has(id) ? 'Saved for later' : 'Removed from saved');
        return this.render();
      }
      case 'bag': case 'search': case 'menu': case 'wishlist': return this.open(act, el);
      case 'close': this.panel = ''; return this.renderPanel();
      case 'option': this.option[data.id ?? ''] = data.option ?? ''; return this.render();
      case 'qty': {
        const i = Number(data.i);
        this.bag[i].qty += Number(data.dir);
        if (this.bag[i].qty < 1) this.bag.splice(i, 1);
        this.save();
        return this.render();
      }
      case 'checkout': return void this.checkout(el as HTMLButtonElement);
      case 'tab': ui.tab = data.tab ?? ''; return this.render();
      case 'cols': ui.cols = Number(data.n); return this.render();
      case 'slide': ui.slide = ((ui.slide ?? 0) + Number(data.dir) + count()) % count(); ui.paused = true; return this.render();
      case 'dot': ui.was = ui.slide ?? 0; ui.slide = Number(data.n); ui.paused = true; return this.render();
      case 'hold': ui.paused = !ui.paused; return this.render();
      case 'rail': {
        const rail = el.parentElement!.querySelector('.rail')!;
        rail.scrollBy({left: Number(data.dir) * rail.clientWidth * 0.8, behavior: 'smooth'});
      }
    }
  };
  private onChange = (ev: Event) => {
    const el = ev.target as HTMLSelectElement;
    if (el.dataset?.act === 'sort') {
      (this.ui[el.closest<HTMLElement>('[data-sid]')!.dataset.sid!] ??= {}).sort = el.value;
      this.render();
    }
    if (el.dataset?.act === 'shopsort') {
      this.shopSort = el.value;
      this.render();
    }
  };
  private onInput = (ev: Event) => {
    const el = ev.target as HTMLInputElement;
    if (!el.classList.contains('find')) return;
    this.query = el.value;
    this.overlay.querySelector('.hits')!.innerHTML = this.hits();
  };
  private onSubmit = (ev: Event) => {
    ev.preventDefault();
    if (this.opts.edit) return;
    const form = ev.target as HTMLFormElement;
    if (form.dataset.act === 'pay') {
      this.bag = [];
      this.save();
      return this.go(`thanks:#${Math.floor(1000 + Math.random() * 9000)}`);
    }
    if (form.dataset.act === 'booking') {
      const data = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v)]));
      const btn = form.querySelector<HTMLButtonElement>('.btn')!;
      const done = (text: string) => {
        const p = document.createElement('p');
        p.className = 'sent';
        p.setAttribute('role', 'status');
        p.textContent = text;
        form.replaceWith(p);
      };
      if (!this.opts.onBooking) return done('Thank you. This is a demo, so nothing was sent. On your site this emails you and your customer.');
      btn.disabled = true;
      this.opts.onBooking(data).then(() => done('Thank you. Your request is in. Check your email for the details.'), e => {
        btn.disabled = false;
        this.toast(e instanceof Error ? e.message : 'That did not go through. Please try again.');
      });
      return;
    }
    if (form.dataset.act === 'subscribe') {
      const email = form.querySelector('input')!.value;
      if (!this.opts.onSubscribe) {
        form.reset();
        return this.toast('Demo sign-up: nothing was sent');
      }
      this.opts.onSubscribe(email).then(() => {form.reset(); this.toast('You are on the list');}, () => this.toast('That did not go through. Please try again.'));
    }
  };
  private onKey = (ev: Event) => {
    const e = ev as KeyboardEvent, el = e.target as HTMLElement;
    if (el.isContentEditable) {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        el.blur();
      }
      return;
    }
    if (e.key === 'Escape' && this.panel) {
      this.panel = '';
      this.renderPanel();
    }
  };
  private onBlur = (ev: Event) => {
    const el = ev.target as HTMLElement;
    this.editingText = false;
    if (!el.isContentEditable || !el.dataset.edit) return;
    const sid = el.closest<HTMLElement>('[data-sid]')?.dataset.sid;
    if (!sid) return;
    this.cache.delete(sid);
    this.opts.onEdit?.(sid, el.dataset.edit, (el.textContent ?? '').replace(/\s+/g, ' ').trim());
  };
  private onDouble = (ev: Event) => {
    if (!this.opts.edit) return;
    const id = (ev.target as HTMLElement).closest<HTMLElement>('[data-product]')?.dataset.product;
    if (id) this.opts.onOpenProduct?.(id);
  };
  // ---- dragging blocks ---------------------------------------------------
  private onGrab = (ev: Event) => {
    const e = ev as DragEvent, grip = (e.target as HTMLElement).closest?.<HTMLElement>('.grip');
    const sid = grip?.closest<HTMLElement>('[data-sid]')?.dataset.sid;
    if (!this.opts.edit || !sid || !e.dataTransfer) return ev.preventDefault();
    e.dataTransfer.setData(DRAG, `move:${sid}`);
    e.dataTransfer.effectAllowed = 'move';
  };
  /** The gap nearest the pointer. A block taller than the screen counts by the part you can see. */
  private gapAt(y: number) {
    const box = this.scroller.getBoundingClientRect();
    const list = [...this.page.querySelectorAll<HTMLElement>('.s')];
    for (const n of list) {
      const r = n.getBoundingClientRect();
      const top = Math.max(box.top, r.top), bottom = Math.min(box.bottom, r.bottom);
      if (bottom > top && y < (top + bottom) / 2) return {before: n.dataset.sid ?? '', y: r.top - box.top};
    }
    return {before: '', y: (list.at(-1)?.getBoundingClientRect().bottom ?? box.top) - box.top};
  }
  private onOver = (ev: Event) => {
    const e = ev as DragEvent;
    if (!this.opts.edit || !e.dataTransfer?.types.includes(DRAG)) return;
    e.preventDefault();
    if (this.view !== 'home') this.go('home');
    const box = this.scroller.getBoundingClientRect(), gap = this.gapAt(e.clientY);
    const edge = 70, near = e.clientY < box.top + edge ? -18 : e.clientY > box.bottom - edge ? 18 : 0;
    if (near) this.scroller.scrollTop += near;
    let bar = this.root.querySelector<HTMLElement>('.drop');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'drop';
      bar.innerHTML = '<span>Drop here</span>';
      this.root.append(bar);
    }
    bar.style.top = `${Math.max(3, Math.min(box.height - 5, gap.y))}px`;
  };
  private onLeave = (ev: Event) => {
    if (!(ev as DragEvent).relatedTarget) this.clearDrop();
  };
  private clearDrop = () => this.root.querySelector('.drop')?.remove();
  private onDrop = (ev: Event) => {
    const e = ev as DragEvent, what = e.dataTransfer?.getData(DRAG);
    this.clearDrop();
    if (!this.opts.edit || !what) return;
    e.preventDefault();
    this.opts.onDropBlock?.(what, this.gapAt(e.clientY).before);
  };
  private onRailScroll = (ev: Event) => {
    const el = ev.target as HTMLElement;
    if (el.classList?.contains('rail')) this.markRail(el);
  };
  private markRail(r: HTMLElement) {
    r.parentElement?.classList.toggle('start', r.scrollLeft < 8);
    r.parentElement?.classList.toggle('end', r.scrollLeft + r.clientWidth > r.scrollWidth - 8);
  }
  /** Advances announcement and showcase slides that are not paused. */
  private tick = () => {
    if (document.hidden || this.view !== 'home' || this.editingText || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    let changed = false;
    for (const s of this.design.sections) {
      if (s.hidden || (s.type !== 'announcement' && !(s.type === 'media' && s.variant === 'stage') && !(s.type === 'hero' && SLIDERS.has(s.variant))) || s.variant === 'pill') continue;
      const n = Array.isArray(s.props.items) ? s.props.items.length : 0;
      const ui = (this.ui[s.id] ??= {});
      if (n < 2 || ui.paused || (this.opts.edit && this.selected === s.id)) continue;
      ui.slide = ((ui.slide ?? 0) + 1) % n;
      changed = true;
    }
    if (changed) this.render();
  };
}
