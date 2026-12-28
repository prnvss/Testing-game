import type {Item, Product, Section} from '../model';
import {imageUrl} from '../media';
import {ed, esc, go, icon, pic, str, type Ctx} from './html';
import {button, cell, head, kicker, mail, MARKS, socials, tel, text} from './kin';

/** Markup for the second set of Linden styles and for Spectrum. Their looks live in near.css. */
const more = (s: Section, k = 'cta', to = 'to') => (str(s, k) ? go(str(s, to), 'read', `${esc(str(s, k))}${icon('next')}`) : '');
const wave = (cls: string, ...paths: string[]) => `<svg class="wave ${cls}" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">${paths.join('')}</svg>`;
const PRISMA = '<svg class="mk" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="spx" x2="1" y2="1"><stop stop-color="#0b6bff"/><stop offset=".5" stop-color="#8a12f5"/><stop offset="1" stop-color="#ff6b5e"/></linearGradient></defs><path fill="url(#spx)" d="M16 2a14 14 0 1 0 14 14h-9a5 5 0 1 1-5-5Z"/><circle cx="25" cy="7" r="4" fill="#ff6b5e"/></svg>';

export function header(s: Section, v: string, p: {logo: string; links: string; icons: string; burger: string}) {
  if (v !== 'classic' && v !== 'twoline') return '';
  const logo = p.logo.replace('<span', `${imageUrl(str(s, 'logoImage')) ? '' : v === 'classic' ? MARKS.strip : PRISMA}<span`);
  const bar = `<div class="bar"><span class="burger">${p.burger}</span>${logo}<nav class="links">${p.links}</nav>${p.icons}${v === 'twoline' ? button(s, 'btn small', 'cta', 'ctaTo') : ''}</div>`;
  return v === 'classic' ? bar : `<div class="thin"><span>${icon('globe')}${esc(str(s, 'info'))}</span>${tel(s, 'call')}${socials(s)}</div>${bar}`;
}

export function hero(s: Section, v: string, p: {title: string; text: string; cta: string; kicker: string}, c: Ctx) {
  const back = pic(str(s, 'image'), '', 'back');
  if (v === 'arch') return `${back}<div class="copy">${p.kicker}${p.title}${p.text}<div class="row">${p.cta}${button(s, 'btn dark', 'cta2', 'to2')}</div></div>${wave('low', '<path fill="var(--bg)" d="M0 120C380 -22 1060 -22 1440 120Z"/>')}`;
  if (v === 'spectrum') return `${back}<div class="copy">${p.kicker}${p.title}${p.text}<div class="row">${p.cta}${button(s, 'btn ghost', 'cta2', 'to2')}</div>${str(s, 'floating') ? `<div class="club"><i>${icon('palette')}</i><i>${icon('layers')}</i><i>${icon('zap')}</i>${text(s, c, 'floating', 'b')}</div>` : ''}</div>${wave('low', '<path fill="#7f86ff" d="M0 34C240 30 420 84 700 96V120H0Z"/><path fill="#3fd08a" d="M1440 20C1270 26 1130 60 900 100V120H1440Z"/><path fill="var(--bg)" d="M0 84C330 116 520 22 800 28C1060 34 1190 92 1440 88V120H0Z"/>')}`;
  return '';
}

export function products(s: Section, v: string, c: Ctx, p: {list: Product[]; tabs: string; empty: string; draw: (p: Product) => string}) {
  if (v !== 'showcase') return '';
  return `${side(s, c)}${p.tabs}<div class="grid">${p.list.map(p.draw).join('')}${p.empty}</div>`;
}

/** Gradient heading on the left, a few words and a link on the right. */
const side = (s: Section, c: Ctx) => `<div class="aside">${text(s, c, 'title', 'h2', 'hue')}<div>${text(s, c, 'text', 'p')}${more(s)}</div></div>`;

export function tiles(s: Section, v: string, c: Ctx, its: Item[]) {
  if (v !== 'team') return '';
  return `${head(s, c)}<div class="set of${its.length}">${its.map((it, i) => `<article>${go(it.to, 'im', pic(it.image, it.title), it.title)}${cell(c, it, i, 'title', 'h3')}${cell(c, it, i, 'tag', 'span', 'tag')}${socials(s)}${cell(c, it, i, 'text', 'p')}</article>`).join('')}</div>`;
}

export function body(s: Section, v: string, c: Ctx, its: Item[]): string {
  const set = (one: (it: Item, i: number) => string) => `<div class="set of${its.length}">${its.map(one).join('')}</div>`;
  const flip = s.props.flip === true ? ' flip' : '';
  switch (`${s.type}-${v}`) {
    case 'media-tinted': case 'media-halves':
      return `<div class="both${flip}"><div class="copy">${kicker(s, c)}${text(s, c, 'title', 'h2')}${text(s, c, 'text', 'p')}${button(s, 'btn small')}</div><div class="half">${pic(str(s, 'image'))}</div></div>`;
    case 'media-heart':
      return `${str(s, 'title') || str(s, 'text') ? head(s, c) : ''}<div class="both${flip}"><div class="copy"><i class="ic">${icon(str(s, 'icon') || 'care')}</i>${text(s, c, 'lead', 'h2')}${text(s, c, 'text2', 'p')}${more(s)}</div><div class="half">${pic(str(s, 'image'))}</div></div>`;
    case 'media-framed':
      return `${pic(str(s, 'image2'), '', 'back')}<div class="both${flip}"><div class="half">${pic(str(s, 'image'))}</div><div class="copy">${kicker(s, c)}${text(s, c, 'title', 'h2')}${text(s, c, 'text', 'p')}${button(s, 'btn small')}</div></div>`;
    case 'media-mosaic':
      return `<div class="top">${kicker(s, c)}${text(s, c, 'title', 'h2', 'hue')}${text(s, c, 'text', 'p')}</div><div class="both"><div class="copy">${text(s, c, 'lead', 'h3')}${text(s, c, 'text2', 'p')}<ul>${its.map((it, i) => `<li><i>${icon(it.icon || 'star')}</i><span>${cell(c, it, i, 'title', 'b')}${cell(c, it, i, 'text', 'span')}</span></li>`).join('')}</ul>${str(s, 'cta') ? button(s, 'btn pale') : ''}</div><div class="art">${pic(str(s, 'image2'), '', 'a2')}${pic(str(s, 'image3'), '', 'a3')}${pic(str(s, 'image'), '', 'a1')}</div></div>`;
    case 'media-slant':
      return `<i class="ribbon r1" aria-hidden="true"></i><i class="ribbon r2" aria-hidden="true"></i><div class="both"><div class="copy">${kicker(s, c)}${text(s, c, 'title', 'h2')}${text(s, c, 'text', 'p')}<ul>${its.map((it, i) => `<li>${cell(c, it, i, 'title', 'b')}${cell(c, it, i, 'text', 'span')}</li>`).join('')}</ul>${more(s)}</div><div class="slab"><div class="glass">${pic(str(s, 'image'))}</div></div></div>`;
    case 'statement-join': return `${pic(str(s, 'image'), '', 'back')}<div class="copy">${text(s, c, 'title', 'h2')}${text(s, c, 'text', 'p')}${button(s)}</div>`;
    case 'statement-duet': return `${head(s, c)}<div class="both"><div class="hot">${pic(str(s, 'image'), '', 'back')}${text(s, c, 'lead', 'h3')}${button(s, 'btn dark')}</div><div class="cold">${text(s, c, 'text2', 'p')}</div></div>`;
    case 'statement-bar': return c.edit ? `<div class="line">${text(s, c, 'title', 'b')}</div>` : go(str(s, 'to'), 'line', `<b>${esc(str(s, 'title'))}</b>`);
    case 'statement-figure': return `<i class="veil" aria-hidden="true"></i><div class="both"><div class="copy">${str(s, 'number') || c.edit ? `<strong data-count${ed(c, 'number')}>${esc(str(s, 'number'))}</strong>` : ''}${text(s, c, 'title', 'h2')}${text(s, c, 'text', 'p')}${button(s, 'btn ghost')}</div><div class="half">${pic(str(s, 'image'))}</div></div>`;
    case 'statement-invite': return `<div class="wrap"><div>${text(s, c, 'title', 'h2')}${text(s, c, 'text', 'p')}</div>${button(s)}</div>`;
    case 'stats-icons': return `${str(s, 'title') ? head(s, c) : ''}${set((it, i) => `<div class="fig"><i>${icon(it.icon || 'star')}</i><b data-count${ed(c, `items.${i}.title`)}>${esc(it.title)}</b>${cell(c, it, i, 'text', 'span')}</div>`)}`;
    case 'stats-bars': return `<div class="wrap">${text(s, c, 'title', 'h2')}${text(s, c, 'text', 'p')}${set((it, i) => `<div class="fig">${cell(c, it, i, 'text', 'span')}${cell(c, it, i, 'title', 'b')}<i aria-hidden="true"><u style="width:${Math.max(0, Math.min(100, parseFloat(it.title) || 0))}%"></u></i></div>`)}</div>`;
    case 'perks-discs': return `${head(s, c, '', 'intro')}${set((it, i) => `<article><i class="ic">${icon(it.icon)}</i>${cell(c, it, i, 'text', 'h3')}${cell(c, it, i, 'note', 'p')}${it.cta ? go(it.to, 'read', esc(it.cta)) : ''}</article>`)}`;
    case 'perks-gems': return set((it, i) => `<article><i class="ic">${icon(it.icon)}</i>${cell(c, it, i, 'text', 'h3')}${cell(c, it, i, 'note', 'p')}${it.cta ? go(it.to, 'read', `${esc(it.cta)}${icon('next')}`) : ''}</article>`);
    case 'perks-dusk': return `<div class="wrap">${kicker(s, c)}${str(s, 'title') ? text(s, c, 'title', 'h2') : ''}${set((it, i) => `<article><i class="ic">${icon(it.icon)}</i><div>${cell(c, it, i, 'text', 'h3')}${cell(c, it, i, 'note', 'p')}</div></article>`)}</div>`;
    case 'pricing-curve': {
      const plan = (it: Item, i: number) => `<article class="${it.tag ? 'best' : ''}"><div class="planlid">${cell(c, it, i, 'tag', 'em')}<p class="sum"><b${ed(c, `items.${i}.price`)}>${esc(it.price)}</b>${cell(c, it, i, 'per', 'small')}</p>${cell(c, it, i, 'title', 'h3')}</div><ul>${(it.text ?? '').split('\n').filter(Boolean).map(l => `<li>${esc(l)}</li>`).join('')}</ul>${it.cta ? go(it.to, 'btn', `${icon('bag')}${esc(it.cta)}`) : ''}</article>`;
      return `${wave('high', '<path fill="url(#spw)" d="M0 0C420 0 500 112 820 112C1080 112 1180 8 1440 0Z"/><path fill="var(--bg)" d="M0 0C420 0 520 88 820 90C1080 92 1200 6 1440 0Z"/><defs><linearGradient id="spw"><stop stop-color="#ff5f7a"/><stop offset=".6" stop-color="#8a12f5"/><stop offset="1" stop-color="#0b6bff"/></linearGradient></defs>')}${head(s, c)}<div class="both"><div class="copy"><i class="ic">${icon('layers')}</i>${text(s, c, 'lead', 'h3')}${text(s, c, 'text2', 'p')}</div>${set(plan)}</div>`;
    }
    case 'journal-latest': return `<div class="line">${text(s, c, 'title', 'h2')}${more(s)}</div>${set((it, i) => `<article>${go(it.to, 'im', pic(it.image, it.title), it.title)}<div class="txt">${cell(c, it, i, 'title', 'h3')}${cell(c, it, i, 'text', 'p')}${go(it.to, 'read', 'Continue reading')}</div></article>`)}`;
    case 'journal-topics': return `${side(s, c)}${set((it, i) => `<article>${go(it.to, 'im', `${pic(it.image, it.title)}${wave('low', '<path fill="var(--bg)" d="M0 60C400 150 900 130 1440 20V121H0Z"/>')}`, it.title)}<div class="txt">${cell(c, it, i, 'tag', 'span', 'tag')}${cell(c, it, i, 'title', 'h3')}<small>${icon('clock')}${esc(it.meta)}</small></div><div class="foot">${go(it.to, 'read', `Read more${icon('next')}`)}</div></article>`)}`;
  }
  return '';
}

export function footer(s: Section, v: string, c: Ctx, cols: string, small: string) {
  const name = `<h2${ed(c, 'wordmark')}>${esc(str(s, 'wordmark'))}</h2>`, note = text(s, c, 'note', 'p', 'note');
  if (v === 'charcoal') return `<div class="cols"><div class="lead"><div class="nm">${MARKS.strip}${name}</div>${note}${tel(s, 'pill')}${str(s, 'email') ? go(mail(str(s, 'email')), 'pill', `${icon('mail')}<span>${esc(str(s, 'email'))}</span>`) : ''}</div><div class="groups">${cols}</div></div><div class="last">${small}${socials(s)}</div>`;
  if (v === 'card') return `<div class="cols"><div class="lead"><div class="nm">${PRISMA}${name}</div>${note}${socials(s)}</div><div class="groups">${cols}</div>${str(s, 'image') ? go(str(s, 'to'), 'promo2', `${pic(str(s, 'image'))}<span>${esc(str(s, 'cta'))}${icon('next')}</span>`) : ''}</div>${small}`;
  return '';
}
