import {FONTS, categoriesOf, money, type Design, type Item, type Product, type Section} from '../model';
import {creditsFor, imageUrl} from '../media';
import {styleOf, defOf} from './sections';

export interface UiState {tab?: string; sort?: string; cols?: number; slide?: number; paused?: boolean}
export interface Ctx {
  design: Design;
  edit: boolean;
  ui: Record<string, UiState>;
  wish: Set<string>;
  bagCount: number;
  /** Paragraph appended under the footer for published sandboxes. */
  note?: string;
}

export const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const safeColor = (v: unknown) => (typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v) ? v : '');

const PATHS: Record<string, string> = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6 8-6s7 1.500 8 6"/>',
  heart: '<path d="M12 20S3.500 15 3.500 8.800C3.500 6 5.600 4 8 4c1.800 0 3.200 1 4 2.500C12.800 5 14.200 4 16 4c2.400 0 4.500 2 4.500 4.800C20.500 15 12 20 12 20Z"/>',
  bag: '<path d="M4.500 8h15v12.500h-15z"/><path d="M8.500 8V6.500a3.500 3.500 0 0 1 7 0V8"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', plus: '<path d="M12 5v14M5 12h14"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>',
  next: '<path d="m9 5 7 7-7 7"/>', prev: '<path d="m15 5-7 7 7 7"/>', pause: '<path d="M9 6v12M15 6v12"/>', play: '<path d="M8 5.500v13l10-6.500z"/>',
  chat: '<path d="M12 4c5 0 8.500 3.200 8.500 7.500S17 19 12 19c-1.200 0-2.300-.2-3.300-.5L4 20l1.300-3.500C4.200 15.200 3.500 13.500 3.500 11.500 3.500 7.200 7 4 12 4Z"/><path d="M8.500 11.500h.01M12 11.500h.01M15.500 11.500h.01"/>',
  truck: '<path d="M2.500 6h12v11h-12zM14.500 10h4l3 3.500V17h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17.500" cy="18" r="2"/>',
  gift: '<path d="M4 12h16v8.500H4zM3 8h18v4H3zM12 8v12.500"/><path d="M12 8C9 8 7.500 6.800 7.500 5.300S10.500 3 12 8c1.500-5 4.500-4.200 4.500-2.700S15 8 12 8Z"/>',
  star: '<path d="m12 3.500 2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17l-5.300 3 1.100-6-4.400-4.200 6-.8z"/>',
  return: '<path d="M4 9h11a5 5 0 0 1 0 10H8"/><path d="M8 5 4 9l4 4"/>', lock: '<path d="M5 11h14v9.500H5z"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
};
export const icon = (name: string) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] ?? PATHS.star}</svg>`;

const FILLED = 'M12 2.800l2.800 5.900 6.400.8-4.700 4.500 1.200 6.400L12 17.200l-5.700 3.200 1.200-6.400L2.800 9.500l6.400-.8z';
export function stars(p: Product) {
  if (!p.reviews) return '';
  const pct = Math.max(0, Math.min(100, (p.rating / 5) * 100));
  const row = `<svg viewBox="0 0 120 24" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<path transform="translate(${i * 24})" d="${FILLED}"/>`).join('')}</svg>`;
  return `<span class="stars" role="img" aria-label="Rated ${esc(p.rating)} out of 5"><span class="off">${row}</span><span class="on" style="width:${pct}%">${row}</span></span><small>(${esc(p.reviews)})</small>`;
}

/** `to` values: home, shop, shop:Category, product:id, or an https/mailto/tel URL. */
export function go(to: unknown, cls: string, inner: string, label = '') {
  const v = String(to ?? '') || 'shop';
  const aria = label ? ` aria-label="${esc(label)}"` : '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(v)) return `<a class="${cls}" href="${esc(v)}" target="_blank" rel="noopener noreferrer"${aria}>${inner}</a>`;
  return `<button type="button" class="${cls}" data-act="go" data-to="${esc(v)}"${aria}>${inner}</button>`;
}

const str = (s: Section, k: string) => {
  const v = s.props[k] ?? defOf(s.type)?.defaults[k];
  return typeof v === 'string' || typeof v === 'number' ? String(v) : '';
};
const items = (s: Section, k = 'items'): Item[] => {
  const v = s.props[k] ?? defOf(s.type)?.defaults[k];
  return Array.isArray(v) ? v : [];
};
const flag = (s: Section, k: string) => (s.props[k] ?? defOf(s.type)?.defaults[k]) === true;

export const pic = (ref: string, alt = '', cls = '') => {
  const u = imageUrl(ref);
  return u ? `<img class="${cls}" src="${esc(u)}" alt="${esc(alt)}" loading="lazy" decoding="async">` : `<span class="noimg ${cls}" aria-hidden="true"></span>`;
};
export const price = (p: Product, d: Design) =>
  `<span class="price">${p.variations && new Set(p.variations.map(v => v.price)).size > 1 ? 'From ' : ''}${esc(money(p.price, d.currency))}${p.compareAt > p.price ? ` <s>${esc(money(p.compareAt, d.currency))}</s>` : ''}</span>`;

export function pickProducts(d: Design, category: string, limit: number, sort = 'featured') {
  const out = d.products.filter(p => !category || p.category === category);
  if (sort === 'low') out.sort((a, b) => a.price - b.price);
  if (sort === 'high') out.sort((a, b) => b.price - a.price);
  if (sort === 'name') out.sort((a, b) => a.name.localeCompare(b.name));
  return limit ? out.slice(0, limit) : out;
}

export type Card = 'words' | 'editorial' | 'ruled' | 'gallery';
export function productCard(p: Product, kind: Card, c: Ctx) {
  const d = c.design;
  const wished = c.wish.has(p.id);
  const heart = `<button type="button" class="wish${wished ? ' on' : ''}" data-act="wish" data-id="${esc(p.id)}" aria-pressed="${wished}" aria-label="Save ${esc(p.name)}">${icon('heart')}</button>`;
  const badge = p.soldOut ? '<span class="badge">Sold out</span>' : p.badge ? `<span class="badge">${esc(p.badge)}</span>` : '';
  const open = (cls: string, inner: string) => `<button type="button" class="${cls}" data-act="go" data-to="product:${esc(p.id)}" aria-label="${esc(p.name)}">${inner}</button>`;
  const add = (cls: string, inner: string) => `<button type="button" class="${cls}" data-act="add" data-id="${esc(p.id)}" ${p.soldOut ? 'disabled' : ''} aria-label="Add ${esc(p.name)} to bag">${inner}</button>`;
  const attrs = `data-product="${esc(p.id)}"`;
  if (kind === 'words') {
    const word = p.word || p.name.split(' ').pop() || '';
    return `<article class="pc pc-words" ${attrs}><header><b>${esc(word)}</b>${badge}</header>${open('shot', pic(p.image, p.name))}<footer><span><strong>${esc(p.name)}</strong><em>${esc(p.tagline)}</em></span>${price(p, d)}</footer>${add('quick', p.soldOut ? 'Sold out' : 'Add to bag')}</article>`;
  }
  if (kind === 'editorial') {
    return `<article class="pc pc-editorial" ${attrs}><div class="frame">${open('shot', pic(p.image, p.name))}${badge}${heart}${add('plus', icon('plus'))}</div><strong>${esc(p.brand || d.name)}</strong><span class="name">${esc(p.name)}</span>${price(p, d)}<span class="rate">${stars(p)}</span></article>`;
  }
  if (kind === 'ruled') {
    return `<article class="pc pc-ruled" ${attrs}><div class="frame">${open('shot', pic(p.image, p.name))}${badge}</div>${add('quick', p.soldOut ? 'Sold out' : 'Quick add')}<footer><b>${esc(p.brand || d.name)}</b><span class="name">${esc(p.name)}</span>${price(p, d)}</footer></article>`;
  }
  return `<article class="pc pc-gallery" ${attrs}><div class="frame">${open('shot', pic(p.image, p.name))}${badge}</div><footer><p><strong>${esc(p.name)}.</strong> ${esc(p.tagline)}</p><span class="buy">${price(p, d)}${add('btn small', p.soldOut ? 'Sold out' : 'Buy')}</span></footer></article>`;
}

/** The card a shop page uses follows the first product section, so pages match the home page. */
export const cardOf = (d: Design): Card => {
  const v = d.sections.find(s => s.type === 'products' && !s.hidden)?.variant;
  return v === 'editorial' || v === 'ruled' || v === 'gallery' || v === 'words' ? v : v === 'lookbook' ? 'ruled' : 'editorial';
};

const RIBBONS: Record<string, string[]> = {
  sunset: ['#b8d6ff', '#ffa31a', '#ff5a3c', '#ff7ae0', '#7a5cff'],
  aurora: ['#c9f7e6', '#2fd6a5', '#1b8dff', '#8be0ff', '#5b3df5'],
  berry: ['#ffd9ec', '#ff4f8b', '#c2185b', '#ff9ad5', '#5a1f9c'],
};
function ribbon(id: string, name: string) {
  const c = RIBBONS[name] ?? RIBBONS.sunset;
  const g = (n: number, a: string, b: string, e: string) => `<linearGradient id="${id}g${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${e}"/></linearGradient>`;
  const threads = Array.from({length: 26}, (_, i) => `<path d="M${330 + i * 17} -20C${520 + i * 13} ${190 + i * 3} ${770 + i * 7} ${300 - i * 3} ${890 + i * 3} 900" />`).join('');
  return `<svg class="ribbon" viewBox="0 0 1100 900" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"><defs>${g(1, c[0], c[3], c[3])}${g(2, c[1], c[1], c[2])}${g(3, c[2], c[3], c[1])}${g(4, c[4], c[4], c[3])}${g(5, c[1], c[2], c[3])}</defs>
<path fill="url(#${id}g1)" d="M250 -20C420 260 690 480 900 760C880 520 700 220 560 -20Z"/>
<path fill="url(#${id}g2)" d="M330 -20C540 180 800 380 905 720C930 430 860 150 720 -20Z"/>
<path fill="url(#${id}g3)" opacity=".94" d="M600 -20C800 150 930 420 890 900L960 900C980 520 900 160 760 -20Z"/>
<path fill="url(#${id}g4)" d="M900 330C930 520 900 720 925 900L1010 900C1000 690 970 480 900 330Z"/>
<path fill="url(#${id}g5)" opacity=".9" d="M905 400C1010 520 1070 700 1100 900L1000 900C1000 720 960 540 905 400Z"/>
<g fill="none" stroke="#fff" stroke-opacity=".17">${threads}</g></svg>`;
}

function visual(kind: string, it: Item, c: Ctx) {
  const d = c.design, ps = d.products, m = (n: number) => esc(money(n, d.currency));
  const a = ps[0], b = ps[1] ?? a;
  if (!a || !b) return '<div class="v"></div>';
  if (kind === 'photo') return `<div class="v v-photo">${pic(it.image, it.title)}</div>`;
  if (kind === 'checkout')
    return `<div class="v v-checkout"><div class="ph"><small>Pay ${esc(d.name)}</small><b>${m(a.price + b.price)}</b><dl><dt>${esc(a.name)}</dt><dd>${m(a.price)}</dd><dt>${esc(b.name)}</dt><dd>${m(b.price)}</dd><dt>Delivery</dt><dd>Free</dd></dl><i>Pay now</i></div><div class="br"><u></u><div><p><small>Email</small><span>you@example.com</span></p><p><small>Card</small><span>•••• •••• •••• 4242</span></p><i>Continue</i></div><aside>${pic(a.image)}<b>${esc(a.name)}</b><small>${m(a.price)}</small></aside></div></div>`;
  if (kind === 'member')
    return `<div class="v v-member"><div class="cardlet"><b>Gold member</b><small>Points this month</small><span class="meter"><i></i></span></div><div class="cardlet"><small>Orders, last 30 days</small><b>1,284</b><span class="bars">${[18, 24, 40, 62, 35, 30, 52, 74, 96, 58, 44, 50, 66, 82, 60, 42].map(h => `<i style="height:${h}%"></i>`).join('')}</span></div></div>`;
  if (kind === 'card') return `<div class="v v-card"><div><span>${esc(d.name)}</span><b>${m(100)}</b><small>Gift card</small></div></div>`;
  if (kind === 'review') return `<div class="v v-review">${ps.slice(0, 3).map(p => `<div class="cardlet"><span class="rate">${stars({...p, rating: p.rating || 5, reviews: p.reviews || 12})}</span><b>${esc(p.name)}</b></div>`).join('')}</div>`;
  if (kind === 'globe') {
    let dots = '';
    for (let y = 0; y < 26; y++) for (let x = 0; x < 34; x++) {
      const dx = (x - 17) / 17, dy = (y - 17) / 17;
      if (dx * dx + dy * dy < 1 && Math.sin(x * 0.9 + y * 0.35) + Math.cos(y * 0.7 - x * 0.2) > -0.1) dots += `<circle cx="${x * 9 + 6}" cy="${y * 9 + 6}" r="1.700" fill="hsl(${255 + x * 3.4} 90% 66%)"/>`;
    }
    return `<div class="v v-globe"><svg viewBox="0 0 312 236" aria-hidden="true">${dots}<path d="M70 150C120 40 210 40 250 120" fill="none" stroke="#e0439f" stroke-width="1.500"/><circle cx="70" cy="150" r="4" fill="#e0439f"/><circle cx="250" cy="120" r="4" fill="#e0439f"/></svg></div>`;
  }
  return `<div class="v v-orders"><table><thead><tr><th>Product</th><th>Category</th><th>Price</th></tr></thead><tbody>${ps.slice(0, 6).map(p => `<tr><td>${esc(p.name)}</td><td>${esc(p.category)}</td><td>${m(p.price)}</td></tr>`).join('')}</tbody></table></div>`;
}

/** Marks a text node as editable in place. */
const ed = (c: Ctx, path: string) => (c.edit ? ` data-edit="${esc(path)}" spellcheck="false"` : '');
const railNav = '<button type="button" class="rail-btn next" data-act="rail" data-dir="1" aria-label="Next">' + icon('next') + '</button><button type="button" class="rail-btn prev" data-act="rail" data-dir="-1" aria-label="Previous">' + icon('prev') + '</button>';

function header(s: Section, v: string, c: Ctx) {
  const logoImg = imageUrl(str(s, 'logoImage'));
  const logo = go('home', 'logo', logoImg ? `<img src="${esc(logoImg)}" alt="${esc(str(s, 'logo'))}">` : `<span${ed(c, 'logo')}>${esc(str(s, 'logo'))}</span>`);
  const links = items(s, 'links').map(l => go(l.to, 'nav', esc(l.label))).join('');
  const act = (a: string, i: string, label: string, extra = '') => `<button type="button" class="ico" data-act="${a}" aria-label="${label}">${icon(i)}${extra}</button>`;
  const count = `<span class="count" ${c.bagCount ? '' : 'hidden'}>${c.bagCount}</span>`;
  const icons = `<span class="icons">${act('search', 'search', 'Search')}${act('wishlist', 'heart', 'Saved items')}${act('bag', 'bag', `Bag, ${c.bagCount} items`, count)}</span>`;
  const burger = act('menu', 'menu', 'Menu');
  const searchBox = `<button type="button" class="searchbox" data-act="search">${icon('search')}<span>${esc(str(s, 'search'))}</span></button>`;
  if (v === 'soft') return `<div class="bar"><span class="burger">${burger}</span><nav class="links">${links}</nav>${logo}<span class="right"><button type="button" class="nav" data-act="search">Search</button><button type="button" class="nav" data-act="wishlist">Saved</button><button type="button" class="nav always" data-act="bag">Bag (${c.bagCount})</button></span></div>`;
  if (v === 'department') return `<div class="top"><span class="burger">${burger}</span><nav class="left">${items(s, 'left').map(l => go(l.to, 'nav', esc(l.label))).join('')}</nav>${logo}${icons}</div>${searchBox}<nav class="links">${links}</nav>`;
  if (v === 'street') return `<div class="bar"><span class="burger">${burger}</span>${logo}<nav class="links">${links}</nav>${searchBox}${icons}</div>`;
  if (v === 'saas') return `<div class="bar"><span class="burger">${burger}</span>${logo}<nav class="links">${links}</nav><span class="right">${icons}${go(str(s, 'ctaTo'), 'btn small', esc(str(s, 'cta')))}</span></div>`;
  const cats = categoriesOf(c.design).slice(0, 6);
  return `<div class="bar"><span class="burger">${burger}</span>${logo}<nav class="links">${links}</nav>${icons}</div><nav class="pills" aria-label="Categories">${go('shop', 'pill on', 'Everything')}${cats.map(k => go(`shop:${k}`, 'pill', esc(k))).join('')}</nav>`;
}

function hero(s: Section, v: string, c: Ctx) {
  const title = `<h1${ed(c, 'title')}>${esc(str(s, 'title'))}</h1>`;
  const text = str(s, 'text') || c.edit ? `<p${ed(c, 'text')}>${esc(str(s, 'text'))}</p>` : '';
  const cta = str(s, 'cta') ? go(str(s, 'to'), 'btn', esc(str(s, 'cta'))) : '';
  const kicker = str(s, 'kicker') ? `<span class="kicker"${ed(c, 'kicker')}>${esc(str(s, 'kicker'))}</span>` : '';
  const im = (k: string, cls = '') => pic(str(s, k), '', cls);
  if (v === 'rounded') return `<div class="stage">${im('image')}${title}</div>`;
  if (v === 'poster') return `<div class="stage">${im('image')}<div class="copy">${title}${text}${cta}</div></div>`;
  if (v === 'triptych') return `<div class="panels">${im('image')}${im('image2')}${im('image3')}</div><div class="copy">${kicker}${title}${cta}</div>`;
  if (v === 'ribbon') return `${ribbon(`r${s.id}`, str(s, 'palette'))}<div class="copy">${kicker}<div class="two">${title}${text}</div><div class="row">${cta}${str(s, 'cta2') ? go(str(s, 'to2'), 'btn ghost', esc(str(s, 'cta2'))) : ''}</div></div>`;
  return `<div class="copy">${kicker}${title}${text}${cta}</div><div class="fan">${im('image2', 'f1')}${im('image3', 'f2')}<div class="phone"><span class="notch"></span>${im('image')}<div class="glass"><b>${esc(c.design.products[0]?.name ?? '')}</b><span>${c.design.products[0] ? price(c.design.products[0], c.design) : ''}</span></div></div>${im('image4', 'f3')}${im('image5', 'f4')}</div>`;
}

function products(s: Section, v: string, c: Ctx) {
  const d = c.design, ui = c.ui[s.id] ?? {};
  const limit = Number(s.props.limit ?? 8) || 8;
  const cats = categoriesOf(d);
  const tab = ui.tab ?? str(s, 'category');
  const list = pickProducts(d, cats.includes(tab) ? tab : '', limit, ui.sort);
  const title = str(s, 'title');
  const h = title || c.edit ? `<h2${ed(c, 'title')}>${esc(title)}</h2>` : '';
  const cta = str(s, 'cta') ? go(str(s, 'to'), 'more', esc(str(s, 'cta'))) : '';
  const tabs = (label: string) => `<div class="tabs" role="group" aria-label="Filter">${[...cats.map(k => [k, k]), ['', label]].map(([k, l]) => `<button type="button" class="tab${k === tab || (!k && !cats.includes(tab)) ? ' on' : ''}" data-act="tab" data-tab="${esc(k)}">${esc(l)}</button>`).join('')}</div>`;
  const empty = list.length ? '' : '<p class="none">No products here yet.</p>';
  if (v === 'words') {
    const cols = ui.cols ?? 3;
    const promo = imageUrl(str(s, 'image')) ? `<article class="pc promo">${pic(str(s, 'image'))}<div><h3${ed(c, 'promo')}>${esc(str(s, 'promo'))}</h3>${str(s, 'promoCta') ? go('shop', 'btn ghost small', esc(str(s, 'promoCta'))) : ''}</div></article>` : '';
    return `${flag(s, 'filters') ? tabs('Shop all') : ''}<div class="tools"><label>Sort: <select data-act="sort">${[['featured', 'featured'], ['low', 'price, low to high'], ['high', 'price, high to low'], ['name', 'name']].map(([k, l]) => `<option value="${k}" ${k === (ui.sort ?? 'featured') ? 'selected' : ''}>${l}</option>`).join('')}</select></label><span>${list.length} products</span><span class="dens">${[2, 3].map(n => `<button type="button" class="${n === cols ? 'on' : ''}" data-act="cols" data-n="${n}" aria-label="${n} columns">${'<i></i>'.repeat(n * 2)}</button>`).join('')}</span></div><div class="grid c${cols}">${promo}${list.map(p => productCard(p, 'words', c)).join('')}${empty}</div>`;
  }
  if (v === 'editorial') return `<div class="intro">${h}<p${ed(c, 'text')}>${esc(str(s, 'text'))}</p>${cta}</div><div class="railwrap"><div class="rail">${list.map(p => productCard(p, 'editorial', c)).join('')}${empty}</div>${railNav}</div>`;
  if (v === 'ruled') return `${h}<div class="tabrow">${flag(s, 'filters') ? tabs('Everything') : '<span></span>'}${cta}</div><div class="railwrap"><div class="rail">${list.map(p => productCard(p, 'ruled', c)).join('')}${empty}</div>${railNav}</div>`;
  if (v === 'lookbook') return `<div class="big">${pic(str(s, 'image'))}<div>${h}${str(s, 'cta') ? go(str(s, 'to'), 'btn glassy', esc(str(s, 'cta'))) : ''}</div></div><div class="grid c2">${list.slice(0, 4).map(p => productCard(p, 'ruled', c)).join('')}${empty}</div>`;
  return `<div class="head">${h}<p${ed(c, 'text')}>${esc(str(s, 'text'))}</p></div><div class="grid c3">${list.map(p => productCard(p, 'gallery', c)).join('')}${empty}</div>`;
}

function tiles(s: Section, v: string, c: Ctx) {
  const its = items(s);
  const h = str(s, 'title') ? `<h2${ed(c, 'title')}>${esc(str(s, 'title'))}</h2>` : '';
  const one = (it: Item, i: number) => {
    const im = pic(it.image, it.title);
    const t = `<h3${ed(c, `items.${i}.title`)}>${esc(it.title)}</h3>`;
    const tx = it.text ? `<p${ed(c, `items.${i}.text`)}>${esc(it.text)}</p>` : '';
    if (v === 'captioned') return `<article>${go(it.to, 'im', im, it.title)}${t}${tx}${it.cta ? go(it.to, 'more', esc(it.cta)) : ''}</article>`;
    if (v === 'edge') return `<article>${go(it.to, 'im', im, it.title)}<div>${t}</div></article>`;
    return `<article>${go(it.to, 'im', im, it.title)}<div>${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ''}${t}${v === 'rail' ? '' : tx}${it.cta && v !== 'rail' ? go(it.to, v === 'split' ? 'more' : 'btn glassy', esc(it.cta)) : ''}</div></article>`;
  };
  const row = `<div class="set n${Math.min(its.length, 8)}">${its.map(one).join('')}</div>`;
  if (v === 'rail') return `<div class="head">${h}${go('shop', 'more', esc(str(s, 'cta')))}</div><div class="railwrap"><div class="rail">${its.map(one).join('')}</div>${railNav}</div>`;
  return h + row;
}

function body(s: Section, v: string, c: Ctx): string {
  const h = (tag = 'h2') => (str(s, 'title') || c.edit ? `<${tag}${ed(c, 'title')}>${esc(str(s, 'title'))}</${tag}>` : '');
  const p = (k = 'text') => (str(s, k) || c.edit ? `<p${ed(c, k)}>${esc(str(s, k))}</p>` : '');
  const its = items(s), ui = c.ui[s.id] ?? {};
  switch (s.type) {
    case 'announcement': {
      const i = its.length ? (ui.slide ?? 0) % its.length : 0;
      const it = its[i] ?? {text: ''};
      const msg = `<span class="msg"><span${ed(c, `items.${i}.text`)}>${esc(it.text)}</span>${it.cta ? go(it.to, 'more', esc(it.cta)) : ''}</span>`;
      if (v === 'pill') return msg;
      const hold = its.length > 1 ? `<button type="button" class="ico" data-act="hold" aria-label="${ui.paused ? 'Play' : 'Pause'} messages">${icon(ui.paused ? 'play' : 'pause')}</button>` : '';
      if (v === 'center') return msg + hold;
      return `<span class="turn">${its.length > 1 ? `<button type="button" class="ico" data-act="slide" data-dir="-1" aria-label="Previous message">${icon('prev')}</button>` : ''}${msg}${its.length > 1 ? `<button type="button" class="ico" data-act="slide" data-dir="1" aria-label="Next message">${icon('next')}</button>` : ''}${hold}</span><nav>${items(s, 'links').map(l => go(l.to, 'nav', esc(l.label))).join('')}</nav>`;
    }
    case 'header': return header(s, v, c);
    case 'hero': return hero(s, v, c);
    case 'products': return products(s, v, c);
    case 'tiles': return tiles(s, v, c);
    case 'bento': return `<div class="two">${h()}${p()}</div><div class="cells">${its.map((it, i) => `<article class="w${esc(/^[123]$/.test(it.size) ? it.size : '1')}">${`<h3${ed(c, `items.${i}.title`)}>${esc(it.title)}</h3>`}${go(it.to, 'expand', icon('arrow'), it.title)}${visual(it.visual, it, c)}</article>`).join('')}</div>`;
    case 'media': {
      if (v === 'cards') return `<div class="head">${h()}${p()}</div><div class="railwrap"><div class="rail">${its.map((it, i) => `<article>${go(it.to, 'im', pic(it.image, it.title), it.title)}<p><strong${ed(c, `items.${i}.title`)}>${esc(it.title)}</strong> <span${ed(c, `items.${i}.text`)}>${esc(it.text)}</span></p></article>`).join('')}</div>${railNav}</div>`;
      const i = its.length ? (ui.slide ?? 0) % its.length : 0;
      return `${h()}<div class="stage">${its.map((it, n) => `<article class="${n === i ? 'on' : ''}" ${n === i ? '' : 'aria-hidden="true" inert'}>${pic(it.image, it.title)}<div><h3${ed(c, `items.${n}.title`)}>${esc(it.title)}</h3><p${ed(c, `items.${n}.text`)}>${esc(it.text)}</p></div></article>`).join('')}</div><div class="ctl"><span>${its.map((_, n) => `<button type="button" class="${n === i ? 'on' : ''}" data-act="dot" data-n="${n}" aria-label="Slide ${n + 1}"></button>`).join('')}</span><button type="button" class="ico" data-act="hold" aria-label="${ui.paused ? 'Play' : 'Pause'} slides">${icon(ui.paused ? 'play' : 'pause')}</button></div>`;
    }
    case 'logos': {
      const one = its.map(it => (imageUrl(it.image) ? pic(it.image, it.label) : `<b>${esc(it.label)}</b>`)).join('');
      return v === 'row' ? `<div class="line">${one}</div>` : `<div class="line"><span>${one}</span><span aria-hidden="true">${one}</span></div>`;
    }
    case 'statement': return `<div class="two">${h()}${p()}</div>${str(s, 'cta') ? go(str(s, 'to'), 'btn', esc(str(s, 'cta'))) : ''}`;
    case 'journal': {
      const cards = its.map((it, i) => `<article>${go(it.to, 'im', pic(it.image, it.title), it.title)}<h3${ed(c, `items.${i}.title`)}>${esc(it.title)}</h3><small>${esc(it.meta)}</small></article>`).join('');
      return v === 'grid' ? `${h()}<div class="set">${cards}</div>` : `${h()}<div class="railwrap"><div class="rail">${cards}</div>${railNav}</div>`;
    }
    case 'perks': return `${h('h3')}<ul>${its.map((it, i) => `<li>${icon(it.icon)}<span${ed(c, `items.${i}.text`)}>${esc(it.text)}</span></li>`).join('')}</ul>`;
    case 'newsletter': return `${v === 'photo' ? pic(str(s, 'image')) : ''}<div class="copy">${h()}${p()}<form data-act="subscribe"><input type="email" required placeholder="Email address" aria-label="Email address"><button class="btn" type="submit">${esc(str(s, 'cta'))}</button></form></div>`;
    case 'footer': {
      const groups = new Map<string, Item[]>();
      for (const l of items(s, 'links')) groups.set(l.group || '', [...(groups.get(l.group || '') ?? []), l]);
      const cols = [...groups].map(([g, ls]) => `<div><h4>${esc(g)}</h4>${ls.map(l => go(l.to, 'nav', esc(l.label))).join('')}</div>`).join('');
      const mark = str(s, 'wordmark');
      const size = Math.round(Math.min(420, 1660 / Math.max(3, mark.length)));
      const credit = creditsFor(JSON.stringify([c.design.sections, c.design.products]));
      const small = `<div class="fine"><span${ed(c, 'legal')}>${esc(str(s, 'legal'))}</span>${credit.length ? `<span>Sample images: ${credit.map(k => `<a href="${k.href}" target="_blank" rel="noopener noreferrer">${esc(k.label)}</a>`).join(', ')}</span>` : ''}${c.note ? `<span>${esc(c.note)}</span>` : ''}</div>`;
      const note = `<p class="note"${ed(c, 'note')}>${esc(str(s, 'note'))}</p>`;
      if (v === 'wordmark') return `<svg class="mark" viewBox="0 0 1000 ${Math.round(size * 1.08)}" role="img" aria-label="${esc(mark)}"><text x="${500 - size * 0.025}" y="${Math.round(size * 0.86)}" font-size="${size}" text-anchor="middle">${esc(mark)}</text></svg><div class="cols">${note}<div class="groups">${cols}</div></div>${small}`;
      if (v === 'columns') return `<div class="cols"><div class="lead"><h2>${esc(mark)}</h2>${note}</div><div class="groups">${cols}</div></div>${small}`;
      return `<div class="groups">${cols}</div>${note}${small}`;
    }
  }
  return '';
}

export function sectionHtml(s: Section, c: Ctx) {
  const v = styleOf(s.type, s.variant)?.id ?? '';
  const bg = safeColor(s.bg), fg = safeColor(s.fg);
  const st = `${bg ? `--bg:${bg};--surface:${bg};` : ''}${fg ? `--text:${fg};--muted:${fg};` : ''}`;
  const tag = s.type === 'header' ? 'header' : s.type === 'footer' ? 'footer' : 'section';
  return `<${tag} class="s ${s.type} ${s.type}-${v}${bg ? ' tinted' : ''}" data-sid="${esc(s.id)}" ${st ? `style="${st}"` : ''}>${body(s, v, c)}</${tag}>`;
}

export function lookVars(d: Design) {
  const l = d.look, f = FONTS[l.display] ?? FONTS.outfit, b = FONTS[l.body] ?? FONTS.outfit;
  const r = Math.max(0, Math.min(40, Number(l.radius) || 0));
  const btn = l.button === 'pill' ? '999px' : l.button === 'soft' ? '6px' : '0';
  const col = (k: keyof typeof l, fb: string) => safeColor(l[k]) || fb;
  return `--bg:${col('bg', '#fff')};--surface:${col('surface', '#f5f5f5')};--text:${col('text', '#111')};--muted:${col('muted', '#666')};--line:${col('line', '#ddd')};--accent:${col('accent', '#111')};--on:${col('onAccent', '#fff')};--display:${f.stack};--dw:${f.weight};--body:${b.stack};--r:${r}px;--btn:${btn};--case:${l.caps ? 'uppercase' : 'none'}`;
}
