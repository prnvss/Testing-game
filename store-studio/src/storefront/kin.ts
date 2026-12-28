import type {Item, Product, Section} from '../model';
import {imageUrl} from '../media';
import {ed, esc, go, icon, items, pic, price, stars, str, type Ctx} from './html';
import {body as earlier} from './scenes';

/** Markup for the Linden, Prism, Aster, Koi, Stacked, Monolith and Kindred styles. Their looks live in kin.css. */
export const text = (s: Section, c: Ctx, k: string, tag: string, cls = '') => (str(s, k) || c.edit ? `<${tag}${cls ? ` class="${cls}"` : ''}${ed(c, k)}>${esc(str(s, k))}</${tag}>` : '');
export const kicker = (s: Section, c: Ctx) => (str(s, 'kicker') ? text(s, c, 'kicker', 'span', 'kicker') : '');
export const head = (s: Section, c: Ctx, more = '', body = 'text') => {
  const inner = `${kicker(s, c)}${text(s, c, 'title', 'h2')}${str(s, body) ? text(s, c, body, 'p') : ''}${more}`;
  return inner ? `<div class="hd">${inner}</div>` : '';
};
export const button = (s: Section, cls = 'btn', k = 'cta', to = 'to') => (str(s, k) ? go(str(s, to), cls, esc(str(s, k))) : '');
export const cut = (ref: string, cls = '') => (imageUrl(ref) ? `<img class="${cls}" src="${esc(imageUrl(ref))}" alt="" decoding="async">` : '');
export const cell = (c: Ctx, it: Item, i: number, k: string, tag: string, cls = '', list = 'items') => (it[k] ? `<${tag}${cls ? ` class="${cls}"` : ''}${ed(c, `${list}.${i}.${k}`)}>${esc(it[k])}</${tag}>` : '');
const NETWORK: Record<string, string> = {facebook: 'Facebook', instagram: 'Instagram', twitter: 'Twitter', youtube: 'YouTube', linkedin: 'LinkedIn'};
export const socials = (s: Section) => {
  const its = items(s, 'social');
  return its.length ? `<span class="soc">${its.map(it => go(it.to, 'so', icon(it.icon), NETWORK[it.icon] ?? 'Social')).join('')}</span>` : '';
};
export const tel = (s: Section, cls: string, inner = '') => (str(s, 'phone') ? go(`tel:${str(s, 'phone').replace(/[^+\d]/g, '')}`, cls, inner || `${icon('phone')}<span>${esc(str(s, 'phone'))}</span>`, `Call ${str(s, 'phone')}`) : '');
export const mail = (v: string) => (/^[a-z]+:/i.test(v) ? v : `mailto:${v}`);
/** Thin quarter circles used in the corners of Kindred's blocks. */
const arcs = (cls: string) => `<svg class="arcs arc-${cls}" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="currentColor"><circle cx="200" cy="200" r="60"/><circle cx="200" cy="200" r="90"/><circle cx="200" cy="200" r="120"/><circle cx="200" cy="200" r="150"/><circle cx="200" cy="200" r="180"/></g></svg>`;
export const MARKS: Record<string, string> = {
  strip: '<svg class="mk" viewBox="0 0 32 32" aria-hidden="true"><path fill="var(--accent)" d="M4 28C4 12 12 4 28 4c0 16-8 24-24 24Z"/><path fill="none" stroke="#fff" stroke-width="2" d="M7 25 21 11"/></svg>',
  tint: '<svg class="mk" viewBox="0 0 32 32" aria-hidden="true"><path fill="var(--g1)" d="M16 3 29 26H3Z"/><path fill="var(--g2)" fill-opacity=".85" d="M16 3 29 26H16Z"/></svg>',
  night: '<svg class="mk" viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="var(--accent)" stroke-width="2">'.concat([0, 60, 120].map(a => `<ellipse cx="16" cy="16" rx="5" ry="13" transform="rotate(${a} 16 16)"/>`).join(''), '</g></svg>'),
  care: '<svg class="mk" viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#33c58c" stroke-width="3.2"><path d="M16 28C6 21 3 16 3 11a6.500 6.500 0 0 1 13-2 6.500 6.500 0 0 1 13 2c0 5-3 10-13 17Z"/><path d="M16 12v9M11.500 16.500h9"/></g></svg>',
};

/* ---- header ------------------------------------------------------------- */
interface HeaderParts {logo: string; links: string; icons: string; burger: string; act: (a: string, i: string, label: string, extra?: string) => string; count: string}
export function header(s: Section, v: string, p: HeaderParts) {
  const logo = p.logo.replace('<span', `${imageUrl(str(s, 'logoImage')) ? '' : MARKS[v] ?? ''}<span`);
  const burger = `<span class="burger">${p.burger}</span>`;
  const cta = button(s, 'btn small', 'cta', 'ctaTo');
  if (v === 'strip') return `<div class="strip"><span>${tel(s, 'call')}</span>${socials(s)}</div><div class="bar">${burger}${logo}<nav class="links">${p.links}</nav>${p.icons}</div>`;
  if (v === 'tint') return `<div class="bar">${burger}${logo}<nav class="links">${p.links}</nav><span class="right">${p.icons}${cta}</span></div>`;
  if (v === 'night') return `<div class="bar">${burger}${logo}<nav class="links">${p.links}</nav><span class="right">${p.icons}${cta}</span></div>`;
  if (v === 'mono') return `<div class="bar">${burger}${logo}<nav class="links">${p.links}</nav>${p.icons}</div>`;
  if (v === 'care') return `<div class="bar">${burger}${logo}<nav class="links">${p.links}</nav><span class="right">${tel(s, 'call')}${p.icons}${cta}</span></div>`;
  const all = items(s, 'links'), half = Math.ceil(all.length / 2), row = (l: Item[]) => l.map(x => go(x.to, 'nav', esc(x.label))).join('');
  if (v === 'brush') return `<div class="bar">${burger}<nav class="links a">${row(all.slice(0, half))}</nav>${logo}<span class="right"><nav class="links b">${row(all.slice(half))}</nav>${p.icons}</span></div>`;
  if (v === 'diner') return `<div class="strip">${burger}<nav class="links a">${row(all.slice(0, half))}</nav><span class="crest">${logo}</span><nav class="links b">${row(all.slice(half))}</nav></div><div class="bar">${tel(s, 'call')}${p.icons}</div><nav class="cats" aria-label="Categories">${items(s, 'left').map((l, i) => go(l.to, 'nav', `${esc(l.label)}${i === 0 && str(s, 'hot') ? `<em>${esc(str(s, 'hot'))}</em>` : ''}`)).join('')}</nav>`;
  return '';
}

/* ---- hero --------------------------------------------------------------- */
interface HeroParts {title: string; text: string; cta: string; kicker: string}
export function hero(s: Section, v: string, c: Ctx, p: HeroParts) {
  const facts = items(s, 'badges');
  const dl = facts.length ? `<dl class="figs">${facts.map((b, i) => `<div>${cell(c, b, i, 'title', 'dt', '', 'badges')}${cell(c, b, i, 'text', 'dd', '', 'badges')}</div>`).join('')}</dl>` : '';
  const float = (ico: string) => (str(s, 'floating') ? `<div class="float">${`<i>${icon(ico)}</i>`}<span>${text(s, c, 'floating', 'b')}${text(s, c, 'floatingText', 'small')}</span></div>` : '');
  if (v === 'slides' || v === 'boardroom' || v === 'lacquer' || v === 'combo') {
    const its = items(s), ui = c.ui[s.id] ?? {}, on = its.length ? (ui.slide ?? 0) % its.length : 0;
    const one = (it: Item, i: number) => {
      const im = v === 'combo' ? '' : pic(it.image);
      const btns = `${it.cta ? go(it.to, v === 'lacquer' ? 'under' : 'btn', esc(it.cta)) : ''}${it.cta2 ? go(it.to2, v === 'lacquer' ? 'under' : 'btn ghost', esc(it.cta2)) : ''}`;
      const copy = `<div class="copy">${cell(c, it, i, 'kicker', 'span', 'kicker')}${cell(c, it, i, 'title', i === on ? 'h1' : 'h2')}${v === 'boardroom' ? '<i class="rule"></i>' : ''}${cell(c, it, i, 'text', 'p')}${btns ? `<div class="row">${btns}</div>` : ''}</div>`;
      return `<div class="slide-x${i === on ? ' on' : ''}" ${i === on ? '' : 'aria-hidden="true" inert'}>${im}${copy}${v === 'combo' ? `<div class="food">${cut(it.image)}</div>` : ''}</div>`;
    };
    const ctl = its.length < 2 ? '' : `<button type="button" class="arr prev" data-act="slide" data-dir="-1" aria-label="Previous slide">${icon('prev')}</button><button type="button" class="arr next" data-act="slide" data-dir="1" aria-label="Next slide">${icon('next')}</button><span class="kpips">${its.map((_, n) => `<button type="button" class="${n === on ? 'on' : ''}" data-act="dot" data-n="${n}" aria-label="Slide ${n + 1}"></button>`).join('')}<button type="button" class="kpause" data-act="hold" aria-label="${ui.paused ? 'Play' : 'Pause'} slides">${icon(ui.paused ? 'play' : 'pause')}</button></span>`;
    return `${v === 'combo' ? '<span class="sun" aria-hidden="true"></span>' : ''}<div class="deck">${its.map(one).join('')}</div>${ctl}`;
  }
  if (v === 'tint') {
    return `<div class="copy">${p.kicker}${p.title}${p.text}<div class="row">${p.cta}${button(s, 'btn ghost', 'cta2', 'to2')}</div>${dl}</div><div class="scene"><span class="disc" aria-hidden="true"></span>${cut(str(s, 'object'), 'who')}<svg class="arcband" viewBox="0 0 400 200" aria-hidden="true"><path fill="var(--g1)" d="M0 60C60 150 190 178 330 108l34 74C220 246 60 214-34 118Z"/></svg>${float('users')}</div>`;
  }
  if (v === 'giant') {
    const w = str(s, 'title'), at = w.includes('/') ? w.indexOf('/') : Math.ceil(w.length / 2);
    const [a, b] = w.includes('/') ? [w.slice(0, at), w.slice(at + 1)] : [w.slice(0, at), w.slice(at)];
    const title = c.edit ? `<h1 class="whole"${ed(c, 'title')}>${esc(w)}</h1>` : `<h1 aria-label="${esc(w.replace('/', ''))}"><span class="one" aria-hidden="true"><span>${esc(a.trim())}</span></span><span class="two" aria-hidden="true"><span>${esc(b.trim())}</span></span></h1>`;
    return `<span class="ghostring" aria-hidden="true"></span><svg class="spark" viewBox="0 0 40 40" aria-hidden="true"><path fill="none" stroke="currentColor" d="M20 3c1 11 6 16 17 17-11 1-16 6-17 17-1-11-6-16-17-17 11-1 16-6 17-17Z"/></svg>${p.kicker}<div class="wide">${pic(str(s, 'image'))}</div>${title}${str(s, 'cta2') ? `<div class="watch">${go(str(s, 'to2'), 'disc', `${pic(str(s, 'image2'))}${icon('play')}`, str(s, 'cta2'))}${text(s, c, 'cta2', 'b')}</div>` : ''}<div class="copy">${p.text}<span class="fall" aria-hidden="true">${icon('fall')}</span></div>`;
  }
  if (v === 'caring') return `<div class="copy">${p.kicker.replace('class="kicker"', 'class="kicker star"')}${p.title}${p.text}<div class="row">${p.cta}${str(s, 'cta2') ? go(str(s, 'to2'), 'playlink', `${icon('play')}${esc(str(s, 'cta2'))}`) : ''}</div>${dl}</div><div class="panel">${arcs('br')}${cut(str(s, 'object'), 'who')}${float('smile')}</div>`;
  return '';
}

/* ---- products ----------------------------------------------------------- */
type Wrap = (cls: string, inner: string) => string;
export interface CardParts {badge: string; heart: string; attrs: string; open: Wrap; add: Wrap}
export function card(kind: string, p: Product, c: Ctx, k: CardParts) {
  const add = k.add(kind === 'combo' ? 'plus' : 'btn small', kind === 'combo' ? icon('plus') : p.soldOut ? 'Sold out' : 'Add to bag');
  const name = `<span class="name">${esc(p.name)}</span>`, rate = p.reviews ? `<span class="rate">${stars(p)}</span>` : '';
  if (kind === 'centre') return `<article class="pc pc-centre" ${k.attrs}><div class="frame">${k.open('shot', pic(p.image, p.name))}${k.badge}${k.heart}<div class="over">${add}</div></div><footer>${name}${rate}${price(p, c.design)}</footer></article>`;
  if (kind === 'raised') return `<article class="pc pc-raised" ${k.attrs}><div class="frame">${k.open('shot', pic(p.image, p.name))}${k.badge}${k.heart}</div><footer>${name}<small>${esc(p.tagline)}</small><div>${price(p, c.design)}${add}</div></footer></article>`;
  return `<article class="pc pc-combo" ${k.attrs}><div class="frame">${k.open('shot', pic(p.image, p.name))}${k.badge}</div><footer>${name}<small>${esc(p.tagline)}</small><div>${price(p, c.design)}${add}</div></footer></article>`;
}
interface ListParts {list: Product[]; cta: string; tabs: string; empty: string; draw: (p: Product, kind: 'centre' | 'raised' | 'combo') => string}
export function products(s: Section, v: string, c: Ctx, p: ListParts) {
  if (v === 'centre' || v === 'raised' || v === 'combo') return `${head(s, c)}${p.tabs}<div class="grid">${p.list.map(x => p.draw(x, v)).join('')}${p.empty}</div>${button(s, v === 'centre' ? 'btn ghost end' : 'btn end')}`;
  if (v === 'dotted') return `${head(s, c)}<div class="dishes">${p.list.map(x => `<article class="dish" data-product="${esc(x.id)}"><button type="button" class="open" data-act="go" data-to="product:${esc(x.id)}" aria-label="${esc(x.name)}"><span class="name">${esc(x.name)}${x.badge ? `<em>${esc(x.badge)}</em>` : ''}</span><i aria-hidden="true"></i>${price(x, c.design)}<small>${esc(x.tagline)}</small></button><button type="button" class="plus" data-act="add" data-id="${esc(x.id)}" ${x.soldOut ? 'disabled' : ''} aria-label="Add ${esc(x.name)} to bag">${icon('plus')}</button></article>`).join('')}${p.empty}</div>${button(s, 'under end')}`;
  return '';
}

/* ---- tiles -------------------------------------------------------------- */
export function tiles(s: Section, v: string, c: Ctx, its: Item[]) {
  const t = (it: Item, i: number) => cell(c, it, i, 'title', 'h3'), x = (it: Item, i: number) => cell(c, it, i, 'text', 'p');
  const set = (one: (it: Item, i: number) => string) => `<div class="set of${its.length}">${its.map(one).join('')}</div>`;
  if (v === 'works') return `${head(s, c)}${set((it, i) => `<article>${go(it.to, 'im', pic(it.image, it.title), it.title)}<div>${t(it, i)}${cell(c, it, i, 'tag', 'span', 'tag')}<b aria-hidden="true">${icon('plus')}</b></div></article>`)}`;
  if (v === 'people') return `${head(s, c)}${set((it, i) => `<article class="k${i % 4}"><div class="ringed"><i aria-hidden="true"></i><i aria-hidden="true"></i>${cut(it.image)}</div>${t(it, i)}${x(it, i)}</article>`)}`;
  if (v === 'folio') return `${head(s, c)}${set((it, i) => `<article>${go(it.to, 'im', pic(it.image, it.title), it.title)}${t(it, i)}${cell(c, it, i, 'tag', 'span', 'tag')}</article>`)}`;
  if (v === 'quad') return `${str(s, 'title') ? head(s, c) : ''}${set((it, i) => `<article>${go(it.to, 'im', pic(it.image, it.title), it.title)}<div>${t(it, i)}</div></article>`)}`;
  if (v === 'puzzle') return `${head(s, c)}${set((it, i) => `<article>${go(it.to, 'im', pic(it.image, it.title), it.title || 'Open')}<div>${t(it, i)}${cell(c, it, i, 'tag', 'span', 'tag')}</div></article>`)}`;
  if (v === 'rounds') return `${str(s, 'title') || str(s, 'kicker') ? head(s, c) : ''}${set((it, i) => `<article>${go(it.to, 'im', pic(it.image, it.title), it.title)}${t(it, i)}</article>`)}`;
  if (v === 'promos') return `${str(s, 'title') ? head(s, c) : ''}${set((it, i) => `<article class="k${i % 3}"><div>${cell(c, it, i, 'tag', 'span', 'tag')}${t(it, i)}${x(it, i)}${it.cta ? go(it.to, 'btn small', esc(it.cta)) : ''}</div>${go(it.to, 'im', cut(it.image), it.title)}</article>`)}`;
  if (v === 'reel') return `${head(s, c)}${set((it, i) => `<article>${go(it.to, 'im', pic(it.image, it.title), it.title)}<div><span class="tag">${String(i + 1).padStart(2, '0')}${it.tag ? ` / ${esc(it.tag)}` : ''}</span>${t(it, i)}${x(it, i)}${it.cta ? go(it.to, 'roundlink', `<span>${esc(it.cta)}</span>${icon('up')}`) : ''}</div></article>`)}`;
  return '';
}

/* ---- everything else ---------------------------------------------------- */
export function body(s: Section, v: string, c: Ctx, its: Item[]): string {
  const cta = button(s);
  const set = (one: (it: Item, i: number) => string, cls = 'set') => `<div class="${cls} of${its.length}">${its.map(one).join('')}</div>`;
  const link = (it: Item, cls = 'read') => (it.cta ? go(it.to, cls, `${esc(it.cta)}${icon('arrow')}`) : '');
  switch (`${s.type}-${v}`) {
    case 'media-collage': return `<div class="both${s.props.flip === true ? ' flip' : ''}"><div class="copy">${head(s, c)}${its.length ? `<ul class="ticks">${its.map((it, i) => `<li><i>${icon('check')}</i><span>${cell(c, it, i, 'title', 'b')}${cell(c, it, i, 'text', 'span')}</span></li>`).join('')}</ul>` : ''}${cta}</div><div class="pile">${pic(str(s, 'image'), '', 'p1')}${pic(str(s, 'image2'), '', 'p2')}${pic(str(s, 'image3'), '', 'p3')}</div></div>`;
    case 'media-panel': return `<div class="both${s.props.flip === true ? ' flip' : ''}"><div class="half">${pic(str(s, 'image'))}</div><div class="copy">${head(s, c)}${button(s, 'under')}</div></div>`;
    case 'media-layered': case 'media-reasons': {
      const why = v === 'reasons';
      const badge = str(s, 'floating') ? `<div class="float"><i>${icon(why ? 'phone' : 'medal')}</i><span>${text(s, c, 'floating', 'b')}${text(s, c, 'floatingText', 'small')}</span></div>` : '';
      const li = its.map((it, i) => `<li><i>${icon(why ? it.icon || 'star' : 'check')}</i><span>${cell(c, it, i, 'title', 'b')}${cell(c, it, i, 'text', 'span')}</span></li>`).join('');
      return `<div class="both${(s.props.flip === true) !== why ? ' flip' : ''}"><div class="stack"><div class="shotside">${pic(str(s, 'image'))}</div>${badge}</div><div class="copy">${head(s, c)}<ul class="${why ? 'boxes' : 'ticks'}">${li}</ul>${why ? '' : cta}</div></div>`;
    }
    case 'media-video': return `${arcs('br')}${head(s, c)}<div class="film">${pic(str(s, 'image'))}${go(str(s, 'to'), 'playbig', icon('play'), 'Play the film')}</div>`;
    case 'logos-labelled': return `${text(s, c, 'title', 'h3')}<div class="line">${its.map(it => (imageUrl(it.image) ? pic(it.image, it.label) : `<b>${esc(it.label)}</b>`)).join('')}</div>`;
    case 'logos-roll': {
      const one = its.map(it => `<b>${esc(it.label)}</b><i>${icon('star')}</i>`).join('');
      return `<div class="line"><span>${one}</span><span aria-hidden="true">${one}</span></div>`;
    }
    case 'statement-promo': return `<div class="box"><div>${text(s, c, 'title', 'h2')}${text(s, c, 'text', 'p')}</div>${cta}</div>`;
    case 'statement-glow': return `<div class="box">${head(s, c)}${cta}<span class="blob a" aria-hidden="true"></span><span class="blob b" aria-hidden="true"></span></div>`;
    case 'statement-dash': return `<div class="wrap">${kicker(s, c)}<div>${text(s, c, 'title', 'h2')}${text(s, c, 'text', 'p')}${cta}</div></div>`;
    case 'statement-intro': return `${head(s, c)}${button(s, 'under')}`;
    case 'statement-band': return `${pic(str(s, 'image'), '', 'back')}<div class="copy">${head(s, c)}${button(s, 'under')}</div>`;
    case 'statement-round': return `<div class="wrap"><div class="shotside">${pic(str(s, 'image'))}</div><div class="copy">${kicker(s, c)}${text(s, c, 'title', 'h2')}${text(s, c, 'text', 'p')}</div>${str(s, 'cta') ? go(str(s, 'to'), 'bigdisc', `<span>${esc(str(s, 'cta'))}</span>${icon('up')}`) : ''}</div>`;
    case 'statement-finale': return `<div class="wrap">${kicker(s, c)}${text(s, c, 'title', 'h2')}<div>${text(s, c, 'text', 'p')}${str(s, 'cta') ? go(str(s, 'to'), 'bigdisc', `<span>${esc(str(s, 'cta'))}</span>${icon('up')}`) : ''}</div></div>`;
    case 'statement-callbox': return `<div class="box">${arcs('tr')}${arcs('bl')}${head(s, c)}${cta}</div>`;
    case 'booking-contact': {
      const form = earlier(s, 'card', c, its).match(/<form[\s\S]*<\/form>/)?.[0] ?? '';
      const row = (ico: string, label: string, v2: string, to: string) => (v2 ? `<li><i>${icon(ico)}</i><span><b>${label}</b>${go(to, 'nav', esc(v2))}</span></li>` : '');
      return `${arcs('bl')}<div class="both"><div class="copy">${head(s, c)}<ul class="ways">${row('phone', 'Phone', str(s, 'phone'), `tel:${str(s, 'phone').replace(/[^+\d]/g, '')}`)}${row('mail', 'Email', str(s, 'email'), mail(str(s, 'email')))}</ul>${str(s, 'foot') ? text(s, c, 'foot', 'p', 'foot') : ''}</div>${form}</div>`;
    }
  }
  if (s.type === 'pricing') return `${head(s, c)}${set((it, i) => `<article class="${it.tag ? 'best' : ''}">${it.tag ? `<em>${esc(it.tag)}</em>` : ''}${cell(c, it, i, 'title', 'h3')}<p class="sum"><b${ed(c, `items.${i}.price`)}>${esc(it.price)}</b>${cell(c, it, i, 'per', 'small')}</p><ul>${(it.text ?? '').split('\n').filter(Boolean).map(l => `<li>${icon('check')}<span>${esc(l)}</span></li>`).join('')}</ul>${it.cta ? go(it.to, it.tag ? 'btn' : 'btn ghost', esc(it.cta)) : ''}</article>`)}`;
  if (s.type === 'journal' && ['dated', 'raised', 'trio', 'minimal', 'outlined'].includes(v)) {
    return `${head(s, c)}${set((it, i) => {
      const [d, ...m] = (it.meta ?? '').split(' ');
      const im = go(it.to, 'im', pic(it.image, it.title), it.title);
      if (v === 'dated') return `<article>${im}<div class="day"><b>${esc(d)}</b><small>${esc(m.join(' '))}</small></div><div class="txt">${cell(c, it, i, 'title', 'h3')}${cell(c, it, i, 'text', 'p')}${go(it.to, 'read', `Read more${icon('next')}`)}</div></article>`;
      const tag = cell(c, it, i, 'tag', 'span', 'tag'), date = cell(c, it, i, 'meta', 'small');
      return `<article>${im}<div class="txt">${v === 'trio' ? '' : v === 'outlined' ? date : tag}${cell(c, it, i, 'title', 'h3')}${cell(c, it, i, 'text', 'p')}${v === 'outlined' ? go(it.to, 'read', 'Read more') : date}</div></article>`;
    })}`;
  }
  if (s.type === 'perks' && ['rounds', 'raised', 'airy', 'rows', 'steps', 'band', 'outline'].includes(v)) {
    const n = (i: number) => String(i + 1).padStart(2, '0');
    const one = (it: Item, i: number) => {
      const t = cell(c, it, i, 'text', 'h3'), p = cell(c, it, i, 'note', 'p');
      if (v === 'rows') return `<article><b class="num">${n(i)}</b>${t}${p}${it.cta ? go(it.to, 'roundlink', `<span>${esc(it.cta)}</span>${icon('up')}`) : ''}</article>`;
      if (v === 'steps') return `<article><b class="num">${n(i)}</b>${t}${p}</article>`;
      return `<article><i class="ic">${icon(it.icon)}</i><div>${t}${p}${link(it)}</div></article>`;
    };
    return `${v === 'band' ? arcs('bl') : head(s, c, '', 'intro')}${set(one)}`;
  }
  if (s.type === 'stats' && ['boxed', 'soft', 'ruled'].includes(v)) {
    const fig = (it: Item, i: number) => {
      const m = v === 'ruled' && !c.edit ? /^([\d.,\s]+)(.*)$/.exec(it.title ?? '') : null;
      return `<div class="fig"><b${m ? '' : ` data-count${ed(c, `items.${i}.title`)}`}>${m ? `<span data-count>${esc(m[1].trim())}</span><sup>${esc(m[2])}</sup>` : esc(it.title)}</b>${cell(c, it, i, 'text', 'span')}</div>`;
    };
    return `${str(s, 'title') ? head(s, c) : ''}${set(fig)}`;
  }
  if (s.type === 'quotes' && ['speech', 'raised', 'large', 'portrait'].includes(v)) {
    const who = (it: Item, i: number) => `<footer>${v !== 'portrait' && imageUrl(it.image) ? pic(it.image, it.title) : ''}<span>${cell(c, it, i, 'title', 'b')}${cell(c, it, i, 'meta', 'small')}</span></footer>`;
    const one = (it: Item, i: number) => {
      const words = cell(c, it, i, 'text', 'p');
      if (v === 'raised') return `<blockquote><span class="five" aria-hidden="true">${icon('star').repeat(5)}</span>${words}${who(it, i)}</blockquote>`;
      return `<blockquote>${v === 'portrait' || v === 'large' ? '<span class="mark66" aria-hidden="true">”</span>' : ''}<div class="say">${words}</div>${who(it, i)}</blockquote>`;
    };
    if (v === 'speech' || v === 'raised') return `${head(s, c)}${set(one)}`;
    const i = its.length ? (c.ui[s.id]?.slide ?? 0) % its.length : 0, it = its[i];
    const ctl = its.length > 1 ? `<div class="ctl"><button type="button" class="ico" data-act="slide" data-dir="-1" aria-label="Previous">${icon('arrow')}</button><button type="button" class="ico" data-act="slide" data-dir="1" aria-label="Next">${icon('arrow')}</button></div>` : '';
    return `${head(s, c)}<div class="both">${it ? one(it, i) : ''}${v === 'portrait' && it ? `<div class="stack"><div class="shotside">${pic(it.image, it.title)}</div></div>` : ''}${ctl}</div>`;
  }
  return '';
}

/* ---- footer ------------------------------------------------------------- */
export function footer(s: Section, v: string, c: Ctx, cols: string, small: string) {
  if (!['widgets', 'pale', 'line', 'dusk', 'bistro', 'grand', 'night'].includes(v)) return '';
  const name = `<h2${ed(c, 'wordmark')}>${esc(str(s, 'wordmark'))}</h2>`, note = text(s, c, 'note', 'p', 'note');
  const email = str(s, 'email'), at = str(s, 'address');
  const reach = `${at ? `<p>${esc(at)}</p>` : ''}${str(s, 'phone') ? tel(s, 'nav', esc(str(s, 'phone'))) : ''}${email && v !== 'bistro' ? go(mail(email), 'nav', esc(email)) : ''}`;
  const contact = reach ? `<div class="reach"><h4>Contact</h4>${reach}</div>` : '';
  const flourish = MARKS[({widgets: 'strip', pale: 'tint', line: 'night', night: 'care'} as Record<string, string>)[v] ?? ''] ?? '';
  if (v === 'dusk') return `<div class="mid">${name}${note}${reach}${socials(s)}</div><div class="groups">${cols}</div>${small}`;
  if (v === 'grand') return `<div class="top"><p class="call"${ed(c, 'call')}>${esc(str(s, 'call'))}</p>${email ? go(mail(email), 'huge', esc(email)) : ''}</div><div class="cols"><div class="lead">${name}${note}</div><div class="groups">${cols}</div>${socials(s)}</div>${small}`;
  return `<div class="cols"><div class="lead"><div class="nm">${flourish}${name}</div>${note}${v === 'widgets' ? '' : socials(s)}</div>${v === 'night' ? contact : ''}<div class="groups">${cols}</div>${v === 'widgets' || v === 'bistro' ? contact : ''}</div><div class="last">${small}${v === 'widgets' ? socials(s) : ''}</div>`;
}
