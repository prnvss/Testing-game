import type {Item, Product, Section} from '../model';
import {imageUrl} from '../media';
import {ed, esc, go, icon, items, pic, price, railNav, safeColor, stars, str, type Ctx} from './html';

/**
 * Markup for the scroll scenes and the Iris, Cirrus, Avenue, Playhouse, Supper, Haven and Marlow styles.
 *
 * A scene is `.pin > .hold`: the pin is several screens tall and the hold sticks while you pass it.
 * The motion engine writes progress (0 to 1) to `--p` on the pin and the stylesheet does the rest,
 * so with motion off a scene is an ordinary block, posed at `data-still`.
 */
const pin = (len: number, still: number, inner: string, extra = '') => `<div class="pin" style="--len:${len};--p:0" data-still="${still}"><div class="hold"${extra}>${inner}</div></div>`;

/** One span per word, numbered, so words can light up in turn. Left whole while editing. */
function words(c: Ctx, path: string, text: string, between: Record<number, string> = {}) {
  if (c.edit) return `<span${ed(c, path)}>${esc(text)}</span>`;
  return text.split(/\s+/).filter(Boolean).map((w, i) => `${between[i] ?? ''}<span class="w" style="--i:${i}">${esc(w)}</span>`).join(' ');
}
const count = (text: string) => Math.max(1, text.split(/\s+/).filter(Boolean).length);
const href = (s: Section, k = 'to') => str(s, k);

export function sectionVars(s: Section) {
  if (s.type !== 'divider') return '';
  return `--from:${safeColor(str(s, 'from')) || 'var(--bg)'};--into:${safeColor(str(s, 'into')) || 'var(--surface)'};`;
}

/* ---- header ------------------------------------------------------------- */
interface HeaderParts {logo: string; links: string; icons: string; burger: string; searchBox: string; count: string; act: (a: string, i: string, label: string, extra?: string) => string}
export function header(s: Section, v: string, c: Ctx, p: HeaderParts) {
  const cta = str(s, 'cta') ? go(href(s, 'ctaTo'), 'btn small', esc(str(s, 'cta'))) : '';
  if (v === 'overlay') return `<div class="bar">${p.logo}<nav class="links">${p.links}</nav><span class="right">${p.icons}${cta}<span class="burger">${p.burger}</span></span></div>`;
  if (v === 'glass') return `<div class="bar"><span class="burger">${p.burger}</span>${p.logo}<nav class="links">${p.links}</nav><span class="right">${p.icons}${cta}</span></div>`;
  if (v === 'avenue') return `<div class="top"><span class="burger">${p.burger}</span><nav class="left">${items(s, 'left').map(l => go(l.to, 'nav', esc(l.label))).join('')}</nav>${p.logo}<span class="right">${p.searchBox}<button type="button" class="nav" data-act="wishlist">Saved</button><button type="button" class="nav always" data-act="bag">Bag${c.bagCount ? ` (${c.bagCount})` : ''}</button></span></div><nav class="links">${items(s, 'links').map(l => go(l.to, /sale/i.test(l.label) ? 'nav hot' : 'nav', esc(l.label))).join('')}</nav>`;
  if (v === 'block') return `<div class="bar"><span class="burger">${p.burger}</span>${p.logo}<nav class="links">${p.links}</nav>${str(s, 'cta') ? go(href(s, 'ctaTo'), 'nav cta', esc(str(s, 'cta'))) : ''}${p.icons}</div>`;
  if (v === 'atelier') return `<div class="bar"><span class="left"><span class="burger">${p.burger}</span><nav class="links">${p.links}</nav></span>${p.logo}<span class="right">${p.icons}${cta}</span></div>`;
  if (v === 'clinic') {
    const phone = str(s, 'phone');
    return `<div class="bar"><span class="burger">${p.burger}</span>${p.logo}<nav class="links">${p.links}</nav><span class="right">${phone ? go(`tel:${phone.replace(/[^+\d]/g, '')}`, 'nav tel', esc(phone)) : ''}${p.icons}${cta}</span></div>`;
  }
  return '';
}

/* ---- hero --------------------------------------------------------------- */
interface HeroParts {title: string; text: string; cta: string; kicker: string}
export function hero(s: Section, v: string, c: Ctx, p: HeroParts) {
  const cta2 = str(s, 'cta2') ? go(href(s, 'to2'), 'btn ghost', esc(str(s, 'cta2'))) : '';
  const row = p.cta || cta2 ? `<div class="row">${p.cta}${cta2}</div>` : '';
  const cut = (k: string, cls: string) => (imageUrl(str(s, k)) ? `<img class="${cls}" src="${esc(imageUrl(str(s, k)))}" alt="" decoding="async">` : '');
  if (v === 'dive') return pin(4, 0, `<div class="frame">${pic(str(s, 'back'), '', 'sky')}</div>${p.title}${cut('object', 'orb')}<p class="after" style="--n:${count(str(s, 'text'))}">${words(c, 'text', str(s, 'text'))}</p><span class="cue" aria-hidden="true">Scroll</span>`);
  if (v === 'drift') return pin(2.6, 0.62, `${pic(str(s, 'back'), '', 'sky')}<div class="copy">${p.kicker}${p.title}${p.text}${p.cta}</div>${cut('object', 'a')}${cut('object2', 'b')}`);
  if (v === 'plate') return pin(1.9, 0, `${p.kicker}${p.title}${cut('object', 'plate')}<div class="copy">${p.text}${row}</div>`);
  if (v === 'split') return `<div class="shotside">${pic(str(s, 'image'))}</div><div class="copy">${p.kicker}${p.title}${p.cta.replace('class="btn"', 'class="more"')}</div>`;
  if (v === 'angle') return `<div class="ground" aria-hidden="true"></div><div class="copy">${p.kicker}${p.title}${p.text}${row}</div><div class="toys">${cut('object2', 'back')}${cut('object', 'front')}</div>`;
  const facts = `<dl class="facts">${items(s, 'badges').map((b, i) => `<div><dt${ed(c, `badges.${i}.title`)}>${esc(b.title)}</dt><dd${ed(c, `badges.${i}.text`)}>${esc(b.text)}</dd></div>`).join('')}</dl>`;
  if (v === 'badges') return `<div class="copy">${p.kicker}${p.title}${p.text}${row}${facts}</div><div class="pane">${pic(str(s, 'image'))}</div>`;
  if (v === 'framed') return `<div class="shotside">${pic(str(s, 'image'))}</div><div class="copy"><div>${p.kicker}${p.title}</div><div>${p.text}${row}</div></div>`;
  if (v === 'opening') return `<div class="top">${p.title}<div class="copy">${p.text}${row}</div></div><div class="duo"><div class="shotside">${pic(str(s, 'image'))}</div><div class="side">${facts}<div class="shotside">${pic(str(s, 'image2'))}</div></div></div>`;
  if (v === 'still') return `<div class="shotside">${pic(str(s, 'image'))}</div><div class="copy">${p.kicker}${p.title}${p.text}${p.cta.replace('class="btn"', 'class="more"')}</div>`;
  if (v === 'stagger') {
    const full = str(s, 'title'), w = full.split(/\s+/).filter(Boolean);
    const lines = w.length > 3 ? [w.slice(0, Math.ceil(w.length / 3)), w.slice(Math.ceil(w.length / 3), Math.ceil((2 * w.length) / 3)), w.slice(Math.ceil((2 * w.length) / 3))] : w.map(x => [x]);
    const title = c.edit ? p.title : `<h1 aria-label="${esc(full)}">${lines.filter(l => l.length).map((l, i) => `<span class="ln l${i}" data-par="${i % 2 ? -1 : 1}" aria-hidden="true">${esc(l.join(' '))}</span>`).join('')}</h1>`;
    return `<div class="under" data-par="1">${pic(str(s, 'image'))}</div>${title}<div class="copy">${p.kicker}${p.text}${p.cta}</div>`;
  }
  return '';
}

/* ---- products ----------------------------------------------------------- */
type Wrap = (cls: string, inner: string) => string;
interface CardParts {badge: string; heart: string; attrs: string; open: Wrap; add?: Wrap}
export function sizeCard(p: Product, c: Ctx, k: CardParts) {
  const opts = p.variations?.length ? p.variations.map(v => [v.label, v.soldOut] as const) : p.options.map(o => [o, false] as const);
  const pick = p.soldOut ? '<span class="pick"><b>Sold out</b></span>' : opts.length
    ? `<div class="pick"><b>Select a size</b><span>${opts.slice(0, 10).map(([o, out]) => `<button type="button" data-act="size" data-id="${esc(p.id)}" data-option="${esc(o)}" ${out ? 'disabled' : ''} aria-label="Add ${esc(p.name)}, ${esc(o)}">${esc(o)}</button>`).join('')}</span></div>`
    : `<div class="pick"><button type="button" class="all" data-act="add" data-id="${esc(p.id)}">Add to bag</button></div>`;
  const dots = (p.swatches ?? []).map(safeColor).filter(Boolean).map(x => `<i style="background:${x}"></i>`).join('');
  return `<article class="pc pc-sizes" ${k.attrs}><div class="frame">${k.open('shot', pic(p.image, p.name))}${k.badge}${k.heart}${pick}</div><footer><span class="name">${esc(p.name)}</span>${price(p, c.design)}${dots ? `<span class="dots">${dots}</span>` : ''}</footer></article>`;
}
export function toyCard(p: Product, c: Ctx, k: CardParts) {
  return `<article class="pc pc-toybox" ${k.attrs}><div class="frame">${k.open('shot', pic(p.image, p.name))}${k.badge}${k.heart}</div><footer><span class="name">${esc(p.name)}</span><span class="facts">${esc(p.tagline)}</span><span class="rate">${stars(p)}</span>${price(p, c.design)}${k.add?.('btn', p.soldOut ? 'Sold out' : 'Add to bag') ?? ''}</footer></article>`;
}
export function atelierCard(p: Product, c: Ctx, k: CardParts) {
  return `<article class="pc pc-atelier" ${k.attrs}><div class="frame">${k.open('shot', pic(p.image, p.name))}${k.heart}</div><footer><span class="name">${esc(p.name)}</span>${price(p, c.design)}<em>${esc(p.tagline)}</em>${k.add?.('more', p.soldOut ? 'Sold out' : 'Add to bag') ?? ''}</footer></article>`;
}
interface ListParts {list: Product[]; h: string; cta: string; tabs: string; empty: string}
export function products(s: Section, v: string, c: Ctx, p: ListParts) {
  const card = (x: Product, kind: 'sizes' | 'toybox' | 'atelier') => {
    const wished = c.wish.has(x.id), id = esc(x.id), name = esc(x.name);
    const parts: CardParts = {
      badge: x.soldOut ? '<span class="badge">Sold out</span>' : x.badge ? `<span class="badge">${esc(x.badge)}</span>` : '',
      heart: `<button type="button" class="wish${wished ? ' on' : ''}" data-act="wish" data-id="${id}" aria-pressed="${wished}" aria-label="Save ${name}">${icon('heart')}</button>`,
      attrs: `data-product="${id}"`,
      open: (cls, inner) => `<button type="button" class="${cls}" data-act="go" data-to="product:${id}" aria-label="${name}">${inner}</button>`,
      add: (cls, inner) => `<button type="button" class="${cls}" data-act="add" data-id="${id}" ${x.soldOut ? 'disabled' : ''} aria-label="Add ${name} to bag">${inner}</button>`,
    };
    return kind === 'sizes' ? sizeCard(x, c, parts) : kind === 'atelier' ? atelierCard(x, c, parts) : toyCard(x, c, parts);
  };
  const text = str(s, 'text');
  const intro = text || c.edit ? `<p${ed(c, 'text')}>${esc(text)}</p>` : '';
  if (v === 'sizes') return `<div class="head">${p.h}${p.tabs}${p.cta}</div><div class="grid c4">${p.list.map(x => card(x, 'sizes')).join('')}${p.empty}</div>`;
  if (v === 'atelier') return `<div class="head">${p.h}${intro}${p.cta}</div>${p.tabs}<div class="grid">${p.list.map(x => card(x, 'atelier')).join('')}${p.empty}</div>`;
  if (v === 'toybox') return `<div class="head">${p.h}${p.tabs}${p.cta}</div><div class="railwrap"><div class="rail">${p.list.map(x => card(x, 'toybox')).join('')}${p.empty}</div>${railNav}</div>`;
  if (v === 'menu') {
    const groups = new Map<string, Product[]>();
    for (const x of p.list) groups.set(x.category, [...(groups.get(x.category) ?? []), x]);
    return `<div class="head">${p.h}${intro}${p.tabs}</div><div class="lists">${[...groups].map(([g, ps]) => `<section><h3>${esc(g)}</h3>${ps.map(x => `<article class="dish" data-product="${esc(x.id)}"><button type="button" class="open" data-act="go" data-to="product:${esc(x.id)}" aria-label="${esc(x.name)}"><span class="name">${esc(x.name)}</span><i aria-hidden="true"></i>${price(x, c.design)}<small>${esc(x.tagline)}${x.badge ? `&nbsp;<em>${esc(x.badge)}</em>` : ''}</small></button><button type="button" class="plus" data-act="add" data-id="${esc(x.id)}" ${x.soldOut ? 'disabled' : ''} aria-label="Add ${esc(x.name)} to bag">${icon('plus')}</button><span class="peek" aria-hidden="true">${pic(x.image)}</span></article>`).join('')}</section>`).join('')}${p.empty}</div>${p.cta}`;
  }
  if (v === 'ring') {
    const n = Math.max(5, p.list.length);
    return `<div class="head">${p.h}${intro}</div><div class="ring" style="--n:${n};--rad:${(0.5 / Math.tan(Math.PI / n) + 0.1).toFixed(3)}" data-ring><div class="drum">${p.list.map((x, i) => `<article class="pc" style="--i:${i}" data-product="${esc(x.id)}"><button type="button" class="shot" data-act="go" data-to="product:${esc(x.id)}" aria-label="${esc(x.name)}">${pic(x.image, x.name)}</button><footer><span class="name">${esc(x.name)}</span>${price(x, c.design)}</footer></article>`).join('')}${p.empty}</div></div><div class="turns"><button type="button" class="ico" data-act="spin" data-dir="1" aria-label="Previous">${icon('prev')}</button><span>Drag to turn</span><button type="button" class="ico" data-act="spin" data-dir="-1" aria-label="Next">${icon('next')}</button></div>`;
  }
  return '';
}

/* ---- tiles -------------------------------------------------------------- */
export function tiles(s: Section, v: string, c: Ctx, its: Item[]) {
  const title = str(s, 'title'), text = str(s, 'text');
  const h = title || c.edit ? `<h2${ed(c, 'title')}>${esc(title)}</h2>` : '';
  const p = text || c.edit ? `<p${ed(c, 'text')}>${esc(text)}</p>` : '';
  const t = (it: Item, i: number, tag = 'h3') => `<${tag}${ed(c, `items.${i}.title`)}>${esc(it.title)}</${tag}>`;
  const tx = (it: Item, i: number) => (it.text ? `<p${ed(c, `items.${i}.text`)}>${esc(it.text)}</p>` : '');
  if (v === 'scatter') return `<div class="field">${its.map((it, i) => `<article class="p${i % 7}" data-par="${[1.6, -0.9, 0.8, -1.5, 1.1, -0.6, 1.9][i % 7]}">${go(it.to, 'im', pic(it.image, it.title), it.title || 'Open')}</article>`).join('')}<div class="mid">${h}${p}</div></div>`;
  if (v === 'columns') {
    const cols: string[][] = [[], [], []];
    its.forEach((it, i) => cols[i % 3].push(`<article>${go(it.to, 'im', pic(it.image, it.title), it.title)}<div>${t(it, i)}${tx(it, i)}</div></article>`));
    return `${h}<div class="cols">${cols.map((x, i) => `<div data-par="${[0.5, -0.9, 1.1][i]}">${x.join('')}</div>`).join('')}</div>`;
  }
  if (v === 'labels') return `${h}<div class="set">${its.map((it, i) => `<article>${go(it.to, 'im', pic(it.image, it.title), it.title)}<div>${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ''}${t(it, i)}${it.cta ? go(it.to, 'label', esc(it.cta)) : ''}</div></article>`).join('')}</div>`;
  if (v === 'pop') return `${h}<div class="set">${its.map((it, i) => `<article class="k${i % 6}">${go(it.to, 'im', pic(it.image, it.title), it.title)}<div>${t(it, i)}${tx(it, i)}</div></article>`).join('')}</div>`;
  if (v === 'quartet') return `${h || p ? `<div class="head">${h}${p}</div>` : ''}<div class="set n${its.length}">${its.map((it, i) => `<article>${go(it.to, 'im', pic(it.image, it.title), it.title)}${t(it, i)}${tx(it, i)}${it.cta ? go(it.to, 'more', esc(it.cta)) : ''}</article>`).join('')}</div>`;
  if (v === 'pair') return `${h}<div class="set">${its.slice(0, 2).map((it, i) => `<article>${go(it.to, 'im', pic(it.image, it.title), it.title)}<div>${t(it, i)}${tx(it, i)}${it.cta ? go(it.to, 'more', esc(it.cta)) : ''}</div></article>`).join('')}</div>`;
  if (v === 'circles') return `${h}<div class="railwrap"><div class="rail">${its.map((it, i) => `<article>${go(it.to, 'im', pic(it.image, it.title), it.title)}${t(it, i)}${tx(it, i)}</article>`).join('')}</div>${railNav}</div>`;
  if (v === 'services') return `<div class="head">${h}${p}</div><div class="set">${its.map((it, i) => `<article>${go(it.to, 'im', pic(it.image, it.title), it.title)}<div>${t(it, i)}${tx(it, i)}${it.cta ? go(it.to, 'more', esc(it.cta)) : ''}</div></article>`).join('')}</div>`;
  return '';
}

/* ---- everything else ---------------------------------------------------- */
const SWIRL = `<svg class="swirls" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="chrome" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#8d93a8"/><stop offset=".5" stop-color="#fff"/><stop offset=".75" stop-color="#5d6378"/><stop offset="1" stop-color="#f7f8ff"/></linearGradient></defs><g fill="none" stroke="url(#chrome)" stroke-width="13" stroke-linecap="round"><path pathLength="1" d="M-40 250C80 60 230 60 220 170S70 250 130 130 380-30 460 60"/><path pathLength="1" d="M1240 90C1120 300 960 330 970 210s150-90 90 40-240 170-330 70"/></g></svg>`;

export function footerBlock(s: Section, c: Ctx, cols: string, small: string) {
  const mail = str(s, 'email');
  return `<div class="top"><h2${ed(c, 'call')}>${esc(str(s, 'call'))}</h2>${mail ? go(/^[a-z]+:/i.test(mail) ? mail : `mailto:${mail}`, 'round', `<span>${icon('up')}</span>`, `Email ${mail}`) : ''}</div><div class="cols"><p class="note"${ed(c, 'note')}>${esc(str(s, 'note'))}</p><div class="groups">${cols}</div></div>${small}`;
}

export function body(s: Section, v: string, c: Ctx, its: Item[]): string {
  const h = (tag = 'h2') => (str(s, 'title') || c.edit ? `<${tag}${ed(c, 'title')}>${esc(str(s, 'title'))}</${tag}>` : '');
  const p = (k = 'text') => (str(s, k) || c.edit ? `<p${ed(c, k)}>${esc(str(s, k))}</p>` : '');
  const btn = str(s, 'cta') ? go(href(s), 'btn', esc(str(s, 'cta'))) : '';
  switch (`${s.type}-${v}`) {
    case 'announcement-split': return its.slice(0, 2).map((it, i) => `<span class="msg"><span${ed(c, `items.${i}.text`)}>${esc(it.text)}</span>${it.cta ? go(it.to, 'more', esc(it.cta)) : ''}</span>`).join('');
    case 'statement-words': {
      const im = (k: string) => (imageUrl(str(s, k)) ? `<span class="chip">${pic(str(s, k))}</span>` : '');
      const title = str(s, 'title'), n = count(title);
      return pin(2.8, 1, `<h2 style="--n:${n}">${words(c, 'title', title, {[Math.max(1, Math.round(n * 0.3))]: im('image'), [Math.max(2, Math.round(n * 0.7))]: im('image2')})}</h2>${p()}`);
    }
    case 'statement-sideways': return pin(2.6, 0.45, `<h2 class="slide"${ed(c, 'title')}>${esc(str(s, 'title'))}</h2><div class="lens">${pic(str(s, 'image'))}</div>${p()}`);
    case 'statement-peel': return pin(2.4, 1, `<div class="page2">${h()}${p()}${btn}</div><div class="sheet">${pic(str(s, 'image'))}</div><div class="curl" aria-hidden="true"></div>`);
    case 'statement-steps': {
      const st = items(s, 'steps');
      return pin(st.length + 0.6, 0, `${st.map((it, i) => `<div class="bg" style="--i:${i}">${pic(it.image)}</div>`).join('')}<div class="veil"></div>${str(s, 'title') || c.edit ? `<p class="kicker"${ed(c, 'title')}>${esc(str(s, 'title'))}</p>` : ''}${st.map((it, i) => `<div class="step" style="--i:${i}"><h2${ed(c, `steps.${i}.title`)}>${esc(it.title)}</h2><p${ed(c, `steps.${i}.text`)}>${esc(it.text)}</p></div>`).join('')}<span class="pips" aria-hidden="true">${st.map((_, i) => `<i style="--i:${i}"></i>`).join('')}</span>`, ` style="--n:${st.length}"`);
    }
    case 'media-grow': return pin(2.4, 1, `<div class="win">${pic(its[0]?.image ?? '')}</div><div class="copy">${h()}${p()}</div>`);
    case 'media-device': return pin(3, 0.35, `<div class="copy">${h()}${p()}</div><div class="lap"><div class="lid"><div class="scr">${pic(its[0]?.image ?? '')}</div></div><div class="base"></div></div>${its[0]?.title ? `<h3 class="last"${ed(c, 'items.0.title')}>${esc(its[0].title)}</h3>` : ''}`);
    case 'media-story': {
      const k = str(s, 'kicker');
      const points = its.map((it, i) => (it.title || it.text ? `<li><b${ed(c, `items.${i}.title`)}>${esc(it.title)}</b><span${ed(c, `items.${i}.text`)}>${esc(it.text)}</span></li>` : '')).join('');
      return `<div class="both${s.props.flip === true ? ' flip' : ''}"><div class="pane">${pic(its[0]?.image ?? '')}</div><div class="copy">${k ? `<span class="kicker"${ed(c, 'kicker')}>${esc(k)}</span>` : ''}${h()}${p()}${points ? `<ul class="points">${points}</ul>` : ''}${str(s, 'cta') ? go(href(s), 'more', esc(str(s, 'cta'))) : ''}</div></div>`;
    }
    case 'logos-aurora': {
      const one = its.map(it => (imageUrl(it.image) ? pic(it.image, it.label) : `<b>${esc(it.label)}</b>`)).join('');
      return `<div class="glow" aria-hidden="true"><i></i><i></i><i></i></div>${h()}<div class="line"><span>${one}</span><span aria-hidden="true">${one}</span></div><div class="line rev" aria-hidden="true"><span>${one}</span><span>${one}</span></div>`;
    }
    case 'newsletter-swirl': return `${SWIRL}${str(s, 'tag') ? `<span class="sticker"${ed(c, 'tag')}>${esc(str(s, 'tag'))}</span>` : ''}<div class="copy">${h()}${p()}<form data-act="subscribe"><input type="email" required placeholder="Email address" aria-label="Email address"><button class="btn" type="submit">${esc(str(s, 'cta'))}</button></form></div>`;
  }
  switch (s.type) {
    case 'hotspots': {
      const on = c.ui[s.id]?.spot ?? -1;
      const n = (x: string, fb: number) => Math.max(4, Math.min(96, Number.isFinite(parseFloat(x)) ? parseFloat(x) : fb));
      return `${h()}<div class="set n${Math.min(its.length, 6)}">${(v === 'scene' ? its.slice(0, 1) : its).map((it, i) => {
        const x = c.design.products.find(q => it.to === `product:${q.id}`) ?? c.design.products[i % Math.max(1, c.design.products.length)];
        return `<article>${pic(it.image)}${x ? `<div class="spot${n(it.x, 50) > 55 ? ' flip' : ''}${n(it.y, 50) > 55 ? ' high' : ''}" style="left:${n(it.x, 50)}%;top:${n(it.y, 50)}%"><button type="button" class="dot${on === i ? ' on' : ''}" data-act="spot" data-n="${i}" aria-expanded="${on === i}" aria-label="Show ${esc(x.name)}">${icon('plus')}</button>${on === i ? `<div class="tip">${pic(x.image, x.name)}<div><b>${esc(x.name)}</b>${price(x, c.design)}${go(`product:${x.id}`, 'more', 'View')}</div></div>` : ''}</div>` : ''}</article>`;
      }).join('')}</div>`;
    }
    case 'divider':
      if (v === 'steps') return `<div class="blocks" aria-hidden="true">${[3, 2, 2, 1, 1, 2, 3, 1, 2, 3, 2, 1].map((n, i) => `<i style="--h:${n};--i:${i}"></i>`).join('')}</div>`;
      if (v === 'wave') return '<svg viewBox="0 0 2400 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60C150 0 300 0 450 60s300 60 450 0 200-60 300 0c150 60 300 60 450 0s300-60 450 0 200 60 300 0v60H0z"/></svg>';
      return '<i aria-hidden="true"></i>';
    case 'stats': return `${h()}<div class="set">${its.map((it, i) => `<div class="fig"><b data-count${ed(c, `items.${i}.title`)}>${esc(it.title)}</b><span${ed(c, `items.${i}.text`)}>${esc(it.text)}</span></div>`).join('')}</div>`;
    case 'quotes': {
      const one = (it: Item, i: number) => `<blockquote><p${ed(c, `items.${i}.text`)}>${esc(it.text)}</p><footer>${imageUrl(it.image) ? pic(it.image, it.title) : ''}<span><b${ed(c, `items.${i}.title`)}>${esc(it.title)}</b><small${ed(c, `items.${i}.meta`)}>${esc(it.meta)}</small></span></footer></blockquote>`;
      if (v === 'cards') return `${h()}<div class="set">${its.map(one).join('')}</div>`;
      const i = its.length ? (c.ui[s.id]?.slide ?? 0) % its.length : 0;
      return `${h()}${its[i] ? one(its[i], i) : ''}${its.length > 1 ? `<div class="ctl"><button type="button" class="ico" data-act="slide" data-dir="-1" aria-label="Previous">${icon('prev')}</button><button type="button" class="ico" data-act="slide" data-dir="1" aria-label="Next">${icon('next')}</button></div>` : ''}`;
    }
    case 'faq': return `<div class="head">${h()}${p()}</div><div class="qs">${its.map((it, i) => (c.edit
      ? `<div class="q open"><div class="ask"><span${ed(c, `items.${i}.title`)}>${esc(it.title)}</span>${icon('plus')}</div><p${ed(c, `items.${i}.text`)}>${esc(it.text)}</p></div>`
      : `<details class="q" name="faq-${esc(s.id)}"><summary class="ask"><span>${esc(it.title)}</span>${icon('plus')}</summary><p>${esc(it.text)}</p></details>`)).join('')}</div>`;
    case 'booking': {
      const split = (k: string) => str(s, k).split(',').map(x => x.trim()).filter(Boolean);
      const sel = (name: string, label: string, os: string[]) => (os.length ? `<label>${label}<select name="${name}" required>${os.map(o => `<option>${esc(o)}</option>`).join('')}</select></label>` : '');
      const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      return `<div class="pane">${pic(str(s, 'image'))}</div><div class="copy">${h()}${p()}<form data-act="booking"><label>Name<input name="name" required autocomplete="name" maxlength="80"></label><label>Email<input name="email" type="email" required autocomplete="email" maxlength="120"></label><label>Phone<input name="phone" type="tel" autocomplete="tel" maxlength="40"></label>${sel('service', 'What for', split('services'))}<label>Date<input name="date" type="date" required min="${today}"></label>${sel('time', 'Time', split('times'))}${s.props.guests === true ? '<label>People<input name="guests" type="number" min="1" max="50" value="2" required></label>' : ''}<label class="wide">Anything we should know?<textarea name="message" rows="3" maxlength="1000"></textarea></label><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="btn" type="submit">${esc(str(s, 'cta'))}</button></form></div>`;
    }
  }
  return '';
}
