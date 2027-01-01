import type {Item, Product, Section} from '../model';
import {imageUrl} from '../media';
import {ed, esc, go, icon, items, pic, price, railNav, safeColor, stars, str, type Ctx} from './html';

/**
 * The Showreel blocks: the motion from our films and from hand-built sites, as blocks anyone can edit.
 *
 * Scenes work like the ones in scenes.ts: `--p` runs from 0 to 1 while you scroll through a `.pin`.
 * `data-soft` lets it glide after the scroll, `data-near` gives an element `--y` (1 below the screen,
 * 0 in the middle, -1 above), `data-see` adds `.seen` once it arrives, and `data-fit` sets type as wide
 * as its box. Looks live in show.css, and every scene has a pose for visitors who want less motion.
 */
const pin = (len: number, still: number, inner: string, style = '') => `<div class="pin" data-soft style="--len:${len.toFixed(2)};--p:0;${style}" data-still="${still}"><div class="hold">${inner}</div></div>`;
const ref = (v: string) => esc(imageUrl(v));
const cut = (v: string, cls = '', alt = '') => (imageUrl(v) ? `<img class="${cls}" src="${ref(v)}" alt="${esc(alt)}" decoding="async">` : '');
const isCut = (v: string) => /^media:cut-/.test(v) || /\.png($|\?)/i.test(v) || v.startsWith('data:image/png');
const t = (s: Section, c: Ctx, k: string, tag: string, cls = '') => (str(s, k) || c.edit ? `<${tag}${cls ? ` class="${cls}"` : ''}${ed(c, k)}>${esc(str(s, k))}</${tag}>` : '');
const it = (x: Item, i: number, c: Ctx, k: string, tag: string, cls = '', list = 'items') => (x[k] || c.edit ? `<${tag}${cls ? ` class="${cls}"` : ''}${ed(c, `${list}.${i}.${k}`)}>${esc(x[k])}</${tag}>` : '');
const link = (s: Section, cls = 'btn', k = 'cta', to = 'to') => (str(s, k) ? go(str(s, to), cls, esc(str(s, k))) : '');
const paint = (x: Item) => `${safeColor(x.color) ? `--c:${safeColor(x.color)};` : ''}${safeColor(x.ink) ? `--k:${safeColor(x.ink)};` : ''}`;
/** Two halves of a line, split at the word nearest the middle. */
function halves(text: string) {
  const w = text.trim().split(/\s+/);
  if (w.length < 2) return [text, ''];
  let best = 1, gap = Infinity;
  for (let i = 1; i < w.length; i++) {
    const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length);
    if (d < gap) [gap, best] = [d, i];
  }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')];
}
const spell = (text: string) => [...text].map((ch, i) => `<i style="--i:${i}">${ch === ' ' ? '&nbsp;' : esc(ch)}</i>`).join('');

/* ---- header ------------------------------------------------------------- */
export function header(s: Section, v: string, p: {logo: string; links: string; icons: string; burger: string}) {
  if (v !== 'capsule') return '';
  return `<div class="bar"><span class="burger">${p.burger}</span>${p.logo}<nav class="links" data-glide><span class="glide" aria-hidden="true"></span>${p.links}</nav>${p.icons}${link(s, 'btn small', 'cta', 'ctaTo')}</div>`;
}

/* ---- hero --------------------------------------------------------------- */
interface HeroParts {title: string; text: string; cta: string; kicker: string}
export function hero(s: Section, v: string, c: Ctx, p: HeroParts) {
  const its = items(s, v === 'apart' ? 'layers' : 'frames'), n = Math.max(1, its.length);
  const two = link(s, 'btn ghost', 'cta2', 'to2');
  const row = p.cta || two ? `<div class="row">${p.cta}${two}</div>` : '';
  if (v === 'flood') {
    return pin(n * 0.85 + 0.4, 0, `${its.map((x, i) => `<article class="fl" style="--i:${i};${paint(x)}"><${i ? 'h2' : 'h1'} class="word" data-fit=".94" data-tall=".62"><span${ed(c, `frames.${i}.title`)}>${c.edit ? esc(x.title) : spell(x.title)}</span></${i ? 'h2' : 'h1'}><div class="thing">${cut(x.image, '', x.title)}</div><div class="foot">${it(x, i, c, 'text', 'p', '', 'frames')}${x.cta ? go(x.to, 'btn', esc(x.cta)) : ''}</div></article>`).join('')}<span class="pips" aria-hidden="true">${its.map((_, i) => `<i style="--i:${i}"></i>`).join('')}</span><span class="cue" aria-hidden="true">Scroll</span>`, `--n:${n};`);
  }
  if (v === 'door') {
    const [a, b] = halves(str(s, 'title'));
    const shape = ['arch', 'round', 'pill', 'square', 'cross'].includes(str(s, 'shape')) ? str(s, 'shape') : 'arch';
    const title = c.edit ? `<h1 class="ln a"${ed(c, 'title')}>${esc(str(s, 'title'))}</h1>` : `<h1 aria-label="${esc(str(s, 'title'))}"><span class="ln a" aria-hidden="true">${esc(a)}</span><span class="ln b" aria-hidden="true">${esc(b)}</span></h1>`;
    return pin(3, 0, `<div class="lead">${p.kicker}</div>${title}<div class="leaf is-${shape}">${pic(str(s, 'image'), '', 'sky')}</div>${c.edit ? '' : `<div class="leaf is-${shape} over" aria-hidden="true"><span class="ln a">${esc(a)}</span><span class="ln b">${esc(b)}</span></div>`}<div class="inside">${t(s, c, 'inside', 'h2')}${p.text}${row}</div><span class="cue" aria-hidden="true">Scroll</span>`);
  }
  if (v === 'wheel') {
    return pin(n * 0.7 + 0.6, 0, `<div class="top">${p.kicker}<div class="names" data-tick>${its.map((x, i) => `<${i ? 'h2' : 'h1'} style="--i:${i}" data-fit=".95" data-tall=".3"><span${ed(c, `frames.${i}.title`)}>${esc(x.title)}</span></${i ? 'h2' : 'h1'}>`).join('')}</div></div><div class="wheel">${its.map((x, i) => `<div class="dish${s.props.plate === false ? ' bare' : ''}" style="--i:${i}">${go(x.to, 'open', cut(x.image, '', x.title) || pic(x.image, x.title), x.title)}</div>`).join('')}</div><div class="foot"><div class="says">${its.map((x, i) => `<p style="--i:${i}"${ed(c, `frames.${i}.text`)}>${esc(x.text)}</p>`).join('')}</div>${p.cta}</div>`, `--n:${n};`);
  }
  if (v === 'apart') {
    const ends = its.map((x, i) => Math.max(1, Math.min(100, parseFloat(x.at) || ((i + 1) * 100) / n)));
    // Each layer is the same picture, cut along a gentle curve so it reads as round.
    const edge = (at: number, back: boolean) => {
      const pts = Array.from({length: 11}, (_, i) => `${i * 10}% ${(at <= 0 ? -5 : at >= 100 ? 105 : at + 2.4 * (1 - ((i - 5) / 5) ** 2) - 1.2).toFixed(2)}%`);
      return (back ? pts.reverse() : pts).join(',');
    };
    const ratio = 'style="--ratio:1.05"';
    return pin(3.4, 0.5, `<h1 class="word" data-fit=".97" data-tall=".8"><span${ed(c, 'title')}>${c.edit ? esc(str(s, 'title')) : spell(str(s, 'title'))}</span></h1><div class="thing" ${ratio}>${its.map((_, i) => `<div class="cutaway" style="--i:${i};clip-path:polygon(${edge(i ? ends[i - 1] : 0, false)},${edge(i === n - 1 ? 100 : ends[i], true)})">${cut(str(s, 'object'))}</div>`).join('')}${its.map((x, i) => `<div class="tagged ${i % 2 ? 'r' : 'l'}" style="--i:${i};--at:${((i ? ends[i - 1] : 0) + ends[i]) / 2}"><b${ed(c, `layers.${i}.title`)}>${esc(x.title)}</b><span${ed(c, `layers.${i}.text`)}>${esc(x.text)}</span></div>`).join('')}</div><div class="foot">${p.text}${row}</div>${str(s, 'stamp') ? `<b class="stamp"${ed(c, 'stamp')}>${esc(str(s, 'stamp'))}</b>` : ''}<span class="cue" aria-hidden="true">Scroll</span>`, `--n:${n};`);
  }
  if (v === 'through') {
    const word = str(s, 'title'), id = `th-${s.id.replace(/\W/g, '')}`;
    return pin(3, 0, `${pic(str(s, 'image'), '', 'sky')}<svg class="cover" data-through aria-hidden="true"><defs><mask id="${id}"><rect width="100%" height="100%" fill="#fff"/><g class="zoom"><text text-anchor="middle" fill="#000">${esc(word)}</text></g></mask></defs><rect width="100%" height="100%" mask="url(#${id})"/></svg><h1 class="${c.edit ? 'kicker own' : 'sr'}"${ed(c, 'title')}>${esc(word)}</h1><div class="lead">${p.kicker}</div><div class="inside">${t(s, c, 'inside', 'h2')}${p.text}${row}</div><span class="cue" aria-hidden="true">Scroll</span>`);
  }
  if (v === 'wall') {
    const cols: string[][] = [[], [], [], []];
    const shots = its.length ? Array.from({length: Math.max(12, its.length)}, (_, i) => its[i % its.length]) : [];
    shots.forEach((x, i) => cols[i % 4].push(`<div class="brick">${pic(x.image, i < its.length ? x.title : '')}</div>`));
    return pin(3, 0, `<div class="plane" aria-hidden="true">${cols.map((x, i) => `<div style="--i:${i}">${x.join('')}</div>`).join('')}</div><div class="copy">${p.kicker}${p.title}${p.text}${row}</div><div class="inside">${t(s, c, 'inside', 'h2')}${link(s, 'btn', 'cta')}</div>`);
  }
  if (v === 'reel') {
    const quick = 0.62;
    const roll = c.edit ? '' : `<div class="roll" aria-hidden="true" style="--n:${n};--each:${quick}s">${its.map((x, i) => `<div class="fr" style="--i:${i};${paint(x)}">${imageUrl(x.image) && !isCut(x.image) ? pic(x.image) : cut(x.image, 'solo')}${x.title ? `<b data-fit=".92" data-tall=".7"><span>${esc(x.title)}</span></b>` : ''}</div>`).join('')}</div>`;
    return `<div class="set-piece"><div class="copy">${p.kicker}${p.title}${p.text}${row}</div><div class="hang" data-near>${cut(str(s, 'object'))}</div></div>${roll}`;
  }
  return '';
}

/* ---- products ----------------------------------------------------------- */
interface CardParts {badge: string; heart: string; attrs: string; open: (cls: string, inner: string) => string; add: (cls: string, inner: string) => string}
export function popCard(p: Product, c: Ctx, k: CardParts) {
  const tint = safeColor(p.swatches?.[0]);
  return `<article class="pc pc-pop${isCut(p.image) ? ' cutout' : ''}" ${k.attrs}${tint ? ` style="--c:${tint}"` : ''}><div class="frame">${k.open('shot', pic(p.image, p.name))}${k.badge}${k.heart}${k.add('grab', `<span>${p.soldOut ? 'Sold out' : 'Add to bag'}</span>${icon('plus')}`)}</div><footer><span class="name">${esc(p.name)}</span>${price(p, c.design)}<small>${esc(p.tagline)}</small></footer></article>`;
}
interface ListParts {list: Product[]; h: string; cta: string; tabs: string; empty: string; draw: (p: Product) => string}
export function products(s: Section, v: string, c: Ctx, p: ListParts) {
  const text = t(s, c, 'text', 'p');
  if (v === 'pop') return `<div class="head">${p.h}${text}${p.cta}</div>${p.tabs}<div class="grid">${p.list.map(p.draw).join('')}${p.empty}</div>`;
  if (v === 'stage') {
    const n = p.list.length;
    if (!n) return `${p.h}${p.empty}`;
    const ui = c.ui[s.id] ?? {}, i = (ui.slide ?? 0) % n, x = p.list[i], was = p.list[(ui.was ?? i) % n];
    const col = (q: Product) => safeColor(q.swatches?.[0]) || 'var(--surface)';
    const dot = (to: number, cls: string, inner: string, label: string, extra = '') => `<button type="button" class="${cls}" data-act="dot" data-n="${(to + n) % n}" aria-label="${esc(label)}"${extra}>${inner}</button>`;
    return `<div class="stage${ui.was === undefined ? '' : ' swap'}" style="--c:${col(x)};--was:${col(was)}" data-product="${esc(x.id)}"><div class="wash" aria-hidden="true"></div><div class="word" data-fit=".96" data-tall=".66" aria-hidden="true"><span>${spell(x.word || x.name.split(' ').pop() || '')}</span></div><div class="pick">${p.h}<div role="group" aria-label="Choose">${p.list.map((q, j) => dot(j, j === i ? 'on' : '', `<span>${esc(q.name)}</span>`, q.name, ` aria-pressed="${j === i}"`)).join('')}</div></div><button type="button" class="thing${isCut(x.image) ? '' : ' photo'}" data-act="go" data-to="product:${esc(x.id)}" aria-label="${esc(x.name)}">${pic(x.image, x.name)}</button><div class="deal"><h3>${esc(x.name)}</h3><p>${esc(x.tagline)}</p>${x.reviews ? `<span class="rate">${stars(x)}</span>` : ''}${price(x, c.design)}<button type="button" class="btn" data-act="add" data-id="${esc(x.id)}" ${x.soldOut ? 'disabled' : ''}>${x.soldOut ? 'Sold out' : 'Add to bag'}</button></div><div class="ctl">${dot(i - 1, 'ico', icon('prev'), 'Previous')}<span>${i + 1} / ${n}</span>${dot(i + 1, 'ico', icon('next'), 'Next')}</div></div>`;
  }
  return '';
}

/* ---- tiles -------------------------------------------------------------- */
export function tiles(s: Section, v: string, c: Ctx, its: Item[]) {
  const h = t(s, c, 'title', 'h2'), p = t(s, c, 'text', 'p');
  if (v === 'deck') return `<div class="head">${h}${p}</div><div class="pile">${its.map((x, i) => `<article style="--i:${i};${paint(x)}"><div class="copy"><span class="no" aria-hidden="true">${i + 1}</span>${it(x, i, c, 'title', 'h3')}${it(x, i, c, 'text', 'p')}${x.cta ? go(x.to, 'btn ghost', esc(x.cta)) : ''}</div><div class="im${isCut(x.image) ? ' cutout' : ''}">${pic(x.image, x.title)}</div></article>`).join('')}</div>`;
  if (v === 'slats') return `<div class="head">${h}${p}</div><div class="slats">${its.map((x, i) => `<article style="--i:${i};${paint(x)}">${go(x.to, 'im', pic(x.image, x.title), x.title || 'Open')}<div>${it(x, i, c, 'title', 'h3')}${it(x, i, c, 'text', 'p')}</div></article>`).join('')}</div>`;
  if (v === 'slide') return pin(Math.max(2, its.length * 0.55 + 1), 0, `<div class="track"><div class="head">${h}${p}<span class="way" aria-hidden="true">${icon('arrow')}</span></div>${its.map((x, i) => `<article class="k${i % 4}">${go(x.to, 'im', pic(x.image, x.title), x.title || 'Open')}<div>${it(x, i, c, 'title', 'h3')}${it(x, i, c, 'text', 'p')}</div></article>`).join('')}</div><u class="bar" aria-hidden="true"><i></i></u>`);
  return '';
}

/* ---- footer ------------------------------------------------------------- */
export function footer(s: Section, v: string, c: Ctx, cols: string, small: string) {
  if (v !== 'big') return '';
  const mark = str(s, 'wordmark');
  return `<div class="cols">${t(s, c, 'note', 'p', 'note')}<div class="groups">${cols}</div></div><div class="name" data-see data-fit=".98" role="img" aria-label="${esc(mark)}"><span>${c.edit ? esc(mark) : spell(mark)}</span></div>${small}`;
}

/* ---- everything else ---------------------------------------------------- */
export function body(s: Section, v: string, c: Ctx, its: Item[]): string {
  const h = t(s, c, 'title', 'h2'), p = t(s, c, 'text', 'p'), btn = link(s);
  switch (`${s.type}-${v}`) {
    case 'logos-bands': {
      const one = `<span>${its.map(x => `${imageUrl(x.image) ? cut(x.image) : ''}${x.label ? `<b>${esc(x.label)}</b>` : ''}<i>${icon('star')}</i>`).join('')}</span>`;
      const line = (cls: string) => `<div class="band ${cls}"><div>${one}${one}${one}</div></div>`;
      return `<div class="cross" data-near aria-label="${esc(its.map(x => x.label).filter(Boolean).join(', '))}" role="img">${line('a')}${line('b')}</div>`;
    }
    case 'statement-curtain': {
      const title = esc(str(s, 'title'));
      const wing = (side: string) => `<div class="wing ${side}" aria-hidden="true"><div data-fit=".94" data-tall=".5"><span>${title}</span></div></div>`;
      return pin(2.4, 0, `${pic(str(s, 'image'), '', 'sky')}<div class="inside"><h2${ed(c, 'title')}>${title}</h2>${p}${btn}</div>${wing('l')}${wing('r')}`);
    }
    case 'statement-ink': {
      const w = str(s, 'title').split(/\s+/).filter(Boolean), n = w.length;
      const chip = (k: string) => (imageUrl(str(s, k)) ? `<span class="chip${isCut(str(s, k)) ? ' cutout' : ''}">${pic(str(s, k))}</span> ` : '');
      const at: Record<number, string> = {[Math.round(n * 0.32)]: chip('image'), [Math.round(n * 0.72)]: chip('image2')};
      return `<div class="ink" data-near style="--n:${n}"><h2${ed(c, 'title')}>${c.edit ? esc(str(s, 'title')) : w.map((x, i) => `${at[i] ?? ''}<span class="iw" style="--i:${i}">${esc(x)}</span>`).join(' ')}</h2>${p || btn ? `<div class="copy">${p}${btn}</div>` : ''}</div>`;
    }
    case 'media-chapters': {
      const n = its.length || 1;
      return pin(n * 0.8 + 0.5, 0, `<div class="frames">${its.map((x, i) => `<div class="fr" style="--i:${i}">${pic(x.image, x.title)}</div>`).join('')}</div><div class="says">${h}${its.map((x, i) => `<div class="ch" style="--i:${i}"><span class="no" aria-hidden="true">${i + 1}</span>${it(x, i, c, 'title', 'h3')}${it(x, i, c, 'text', 'p')}</div>`).join('')}</div>`, `--n:${n};`);
    }
    case 'perks-path': {
      const n = its.length || 1, H = n * 40;
      const d = its.map((_, i) => (i ? `C${i % 2 ? 22 : 78} ${i * 40} ${i % 2 ? 78 : 22} ${i * 40 - 20} ${i % 2 ? 78 : 22} ${i * 40 + 20}` : `M22 0V20`)).join('');
      return `<div class="head">${h}${t(s, c, 'intro', 'p')}</div><div class="road"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg><div class="drawn" data-near="top"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg></div>${its.map((x, i) => `<div class="stop ${i % 2 ? 'r' : 'l'}" data-see><span class="pinhead">${icon(x.icon)}</span><div><b${ed(c, `items.${i}.text`)}>${esc(x.text)}</b><p${ed(c, `items.${i}.note`)}>${esc(x.note)}</p></div></div>`).join('')}</div>`;
    }
    case 'stats-wave': {
      const dots = Array.from({length: 9 * 34}, (_, i) => `<i style="--x:${i % 34};--z:${Math.floor(i / 34)}"></i>`).join('');
      const [one, ...rest] = its;
      const fig = (x: Item, i: number) => `<div class="fig"><b data-count${ed(c, `items.${i}.title`)}>${esc(x.title)}</b><span${ed(c, `items.${i}.text`)}>${esc(x.text)}</span></div>`;
      return `<div class="sea" aria-hidden="true">${dots}</div>${h}${one ? `<div class="main">${fig(one, 0)}</div>` : ''}<div class="set">${rest.map((x, i) => fig(x, i + 1)).join('')}</div>`;
    }
    case 'quotes-lean': return `${h}<div class="railwrap"><div class="rail">${its.map((x, i) => `<blockquote style="--i:${i}"><p${ed(c, `items.${i}.text`)}>${esc(x.text)}</p><footer>${imageUrl(x.image) ? pic(x.image, x.title) : ''}<span><b${ed(c, `items.${i}.title`)}>${esc(x.title)}</b><small${ed(c, `items.${i}.meta`)}>${esc(x.meta)}</small></span></footer></blockquote>`).join('')}</div>${railNav}</div>`;
    case 'newsletter-morph': return `<div class="copy">${h}${p}<form data-act="subscribe" data-see><span class="seal" aria-hidden="true">${icon('mail')}</span><input type="email" required placeholder="Email address" aria-label="Email address"><button class="btn" type="submit">${esc(str(s, 'cta'))}</button></form></div>`;
  }
  return '';
}
