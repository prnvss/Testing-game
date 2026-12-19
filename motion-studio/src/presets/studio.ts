import {ease, range} from '../engine/easing';
import {rng} from '../engine/random';
import {CODE, CONDENSED, EDITORIAL, EXTENDED} from './fonts';
import {rgba, setTracking} from './helpers';
import {bool, num, str, type Ctx, type FrameInfo, type ParamSpec, type PresetDef} from './types';

/**
 * Graphics for the two reference styles (see docs/STYLE_ANALYSIS.md):
 *  - Studio HUD (Herman Huang reference): black HUD frames with a thin grid,
 *    red corner squares and mono labels; level-select chapter cards; typed
 *    "+ ITEM" checklists; condensed / chrome titles; glitch flashes.
 *  - Film diary (Sleepy Charlie reference): italic serif captions that build
 *    word by word in the free space; big condensed red caps.
 * None of these read the footage, so exports keep the overlay (original
 * pixels) path.
 */

const full = (_p: unknown, comp: {w: number; h: number}) => ({w: comp.w, h: comp.h});
export const HUD_RED = '#E5262A';
export const FILM_RED = '#D2232A';

const fontX = (size: number, weight = 800) => `${weight} expanded ${size}px ${EXTENDED}`;
const fontC = (size: number) => `400 ${size}px ${CONDENSED}`;
const fontE = (size: number, italic = true) => `${italic ? 'italic ' : ''}400 ${size}px ${EDITORIAL}`;
const fontM = (size: number, weight = 400) => `${weight} ${size}px ${CODE}`;

/** Comma-separated seconds ("0,1.2,2.4") → numbers. */
export const parseTimes = (s: string) =>
  s
    .split(',')
    .map(x => parseFloat(x))
    .filter(x => Number.isFinite(x));

/** Geometry of the 9:16 window on the HUD checklist screen (shared with the director). */
export function phoneRect(W: number, H: number) {
  const h = H * 0.74, w = (h * 9) / 16, bar = Math.max(10, h * 0.035);
  const cx = -W * 0.17, cy = 0;
  return {cx, cy, w, h, bar, media: {cx: W / 2 + cx, cy: H / 2 + cy + bar / 2, w, h: h - bar}};
}

/** Black HUD frame: thin grid, red corner squares, tiny edge labels. */
export function hudFrame(ctx: Ctx, f: FrameInfo, opts: {fill?: boolean; kicker?: string; caption?: string; accent?: string}) {
  const W = f.comp.w, H = f.comp.h, a = opts.accent ?? HUD_RED;
  if (opts.fill !== false) {
    ctx.fillStyle = '#060607';
    ctx.fillRect(-W / 2, -H / 2, W, H);
  }
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.055)';
  ctx.lineWidth = Math.max(1, H / 1080);
  ctx.beginPath();
  for (let i = 1; i < 12; i++) {
    const x = -W / 2 + (W * i) / 12;
    ctx.moveTo(x, -H / 2);
    ctx.lineTo(x, H / 2);
  }
  for (let i = 1; i < 7; i++) {
    const y = -H / 2 + (H * i) / 7;
    ctx.moveTo(-W / 2, y);
    ctx.lineTo(W / 2, y);
  }
  ctx.stroke();
  const m = H * 0.03, sq = Math.max(4, H * 0.0075);
  ctx.fillStyle = a;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ctx.fillRect(sx * (W / 2 - m) - sq / 2, sy * (H / 2 - m) - sq / 2, sq, sq);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = fontM(H * 0.009);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.translate(-W / 2 + m * 0.9, 0);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(String(new Date().getFullYear()), 0, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(W / 2 - m * 0.9, 0);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('MOTION STUDIO', 0, 0);
  ctx.restore();
  if (opts.kicker) {
    ctx.fillStyle = a;
    ctx.font = fontM(H * 0.012);
    ctx.textAlign = 'right';
    ctx.fillText(opts.kicker, W / 2 - m * 3.2, -H / 2 + m * 2.4);
  }
  if (opts.caption) {
    const x1 = W / 2 - m * 3.2, y1 = H / 2 - m * 3.2;
    ctx.strokeStyle = a;
    ctx.lineWidth = Math.max(1.5, H * 0.002);
    ctx.beginPath();
    ctx.moveTo(x1 - W * 0.09, y1 - H * 0.035);
    ctx.lineTo(x1, y1 - H * 0.035);
    ctx.stroke();
    ctx.beginPath(); // ↖ arrow
    const ax = x1 - H * 0.006, ay = y1 - H * 0.06, s = H * 0.014;
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax - s, ay - s);
    ctx.moveTo(ax - s, ay - s);
    ctx.lineTo(ax - s, ay - s * 0.35);
    ctx.moveTo(ax - s, ay - s);
    ctx.lineTo(ax - s * 0.35, ay - s);
    ctx.stroke();
    ctx.fillStyle = a;
    ctx.font = fontM(H * 0.0095);
    ctx.textAlign = 'right';
    opts.caption.toUpperCase().split('\n').forEach((line, i) => ctx.fillText(line, x1, y1 - H * 0.018 + i * H * 0.013));
  }
  ctx.restore();
}

/** Text with an RGB-split slice glitch (amount 0–1). */
function glitchText(ctx: Ctx, text: string, x: number, y: number, fill: string | CanvasGradient, amount: number, seed: number) {
  if (amount <= 0.01) {
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
    return;
  }
  const r = rng(seed);
  const d = amount * ctx.canvas.height * 0.012;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = 'rgba(255,40,60,0.9)';
  ctx.fillText(text, x - d, y);
  ctx.fillStyle = 'rgba(40,220,255,0.9)';
  ctx.fillText(text, x + d, y);
  ctx.restore();
  const m = ctx.measureText(text);
  const top = y - m.actualBoundingBoxAscent, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const bands = 6;
  for (let i = 0; i < bands; i++) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-1e5, top + (h * i) / bands, 2e5, h / bands + 1);
    ctx.clip();
    ctx.fillStyle = fill;
    ctx.fillText(text, x + (r() - 0.5) * d * 6, y);
    ctx.restore();
  }
}

/** Glitch envelope: strong in the first `inDur` seconds and the last `outDur`. */
const glitchAmt = (f: FrameInfo, inDur = 0.18, outDur = 0.1) => Math.max(1 - range(f.t, 0, inDur), range(f.t, f.dur - outDur, f.dur));
const frameSeed = (f: FrameInfo) => f.seed + Math.floor(f.time * f.comp.fps);

/** Wraps text into lines that fit maxW (respects explicit newlines). */
function wrap(ctx: Ctx, text: string, maxW: number) {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const t = line ? line + ' ' + word : word;
      if (line && ctx.measureText(t).width > maxW) {
        out.push(line);
        line = word;
      } else line = t;
    }
    out.push(line);
  }
  return out;
}

function chrome(ctx: Ctx, top: number, h: number) {
  const g = ctx.createLinearGradient(0, top, 0, top + h);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.42, '#C9CBD0');
  g.addColorStop(0.5, '#6E7076');
  g.addColorStop(0.62, '#E8E9EC');
  g.addColorStop(1, '#8D9096');
  return g;
}

const kickerParam = (d = ''): ParamSpec => ({key: 'kicker', label: 'Corner label', type: 'text', default: d});
const captionParam = (d = ''): ParamSpec => ({key: 'caption', label: 'Bottom-right caption', type: 'text', default: d});

export const studio: PresetDef[] = [
  {
    id: 'st-hud-card',
    name: 'HUD title card',
    category: 'Studio Styles',
    description: 'Full-screen black HUD card with a glitch-in title: chapter titles, product names, statements and end cards (Studio HUD style).',
    techniques: 'Herman Huang reference · #29 Bold sans titles · #71 Glitch',
    kind: 'graphic',
    fullFrame: true,
    duration: 1.6,
    params: [
      {key: 'title', label: 'Title', type: 'text', default: 'CHAPTER TITLE'},
      {key: 'look', label: 'Title style', type: 'select', default: 'chrome', options: [
        {value: 'chrome', label: 'Chrome condensed (product / chapter)'},
        {value: 'red', label: 'Red condensed (statement)'},
        {value: 'extended', label: 'White extended (clean)'},
      ]},
      {key: 'sub', label: 'Spec lines', type: 'text', default: ''},
      kickerParam('[ 01 ]'),
      captionParam(''),
      {key: 'size', label: 'Title size (% of height)', type: 'number', default: 17, min: 3, max: 40, step: 0.5},
      {key: 'window', label: 'Retro window frame', type: 'bool', default: false},
    ],
    bounds: full,
    draw(ctx, p, f) {
      const W = f.comp.w, H = f.comp.h;
      hudFrame(ctx, f, {kicker: str(p, 'kicker'), caption: str(p, 'caption')});
      const lookName = str(p, 'look');
      const size = (H * num(p, 'size')) / 100;
      const g = glitchAmt(f);
      if (bool(p, 'window')) {
        const ww = W * 0.5, wh = H * 0.55;
        ctx.save();
        ctx.shadowColor = rgba(HUD_RED, 0.5);
        ctx.shadowBlur = H * 0.03;
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = Math.max(2, H * 0.003);
        ctx.strokeRect(-ww / 2, -wh / 2, ww, wh);
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillRect(-ww / 2, -wh / 2, ww, H * 0.022);
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      const lines = str(p, 'title').toUpperCase().split('\n');
      ctx.font = lookName === 'extended' ? fontX(size * 0.55) : fontC(size);
      setTracking(ctx, lookName === 'extended' ? 0 : -size * 0.01);
      const lh = lookName === 'extended' ? size * 0.7 : size * 0.98;
      const subLines = str(p, 'sub') ? str(p, 'sub').split('\n') : [];
      const blockH = lh * lines.length;
      let y = -blockH / 2 + lh * 0.82 - (subLines.length ? H * 0.02 : 0);
      const pop = 1 + 0.06 * (1 - ease('expoOut', range(f.t, 0, 0.35)));
      ctx.save();
      ctx.scale(pop, pop);
      for (const line of lines) {
        const fill = lookName === 'red' ? HUD_RED : lookName === 'chrome' ? chrome(ctx, y - size * 0.8, size * 0.85) : '#FFFFFF';
        glitchText(ctx, line, 0, y, fill, g, frameSeed(f));
        y += lh;
      }
      ctx.restore();
      setTracking(ctx, 0);
      if (subLines.length) {
        ctx.font = fontM(H * 0.012);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        const shown = Math.floor(range(f.t, 0.15, 0.7) * 400);
        let used = 0;
        subLines.forEach((s, i) => {
          const part = s.toUpperCase().slice(0, Math.max(0, shown - used));
          used += s.length;
          ctx.textAlign = i % 2 ? 'right' : 'left';
          ctx.fillText(part, (i % 2 ? 1 : -1) * W * 0.16, y - lh * 0.35 + H * 0.03 + Math.floor(i / 2) * H * 0.018);
        });
      }
    },
  },
  {
    id: 'st-level-select',
    name: 'Level-select chapter card',
    category: 'Studio Styles',
    description: 'Game-menu chapter navigator: numbered cards slide in and the current chapter lights up red, so viewers always know where they are.',
    techniques: 'Herman Huang reference · #35 UI animation · chapter markers',
    kind: 'graphic',
    fullFrame: true,
    duration: 1.5,
    params: [
      {key: 'count', label: 'Chapters', type: 'number', default: 5, min: 2, max: 8, step: 1},
      {key: 'active', label: 'Current chapter', type: 'number', default: 1, min: 1, max: 8, step: 1},
      {key: 'word', label: 'Card word', type: 'text', default: 'LEVEL'},
      {key: 'label', label: 'Label above current', type: 'text', default: ''},
      {key: 'headline', label: 'Headline', type: 'text', default: ''},
      kickerParam(''),
    ],
    bounds: full,
    draw(ctx, p, f) {
      const W = f.comp.w, H = f.comp.h;
      hudFrame(ctx, f, {kicker: str(p, 'kicker')});
      const n = Math.max(2, Math.min(8, Math.round(num(p, 'count'))));
      const act = Math.max(1, Math.min(n, Math.round(num(p, 'active'))));
      const cw = Math.min(W * 0.105, (W * 0.8) / (n * 1.13)), ch = cw * 1.42, gap = cw * 0.13;
      const total = n * cw + (n - 1) * gap;
      const hasHead = Boolean(str(p, 'headline'));
      const cy = hasHead ? -H * 0.06 : 0;
      const lit = ease('expoOut', range(f.t, 0.32, 0.55));
      for (let i = 0; i < n; i++) {
        const k = ease('expoOut', range(f.t, i * 0.04, 0.3 + i * 0.04));
        if (k <= 0) continue;
        const x = -total / 2 + i * (cw + gap);
        const y = cy - ch / 2 + (1 - k) * H * 0.05;
        const isAct = i + 1 === act;
        const notch = cw * 0.2;
        ctx.save();
        ctx.globalAlpha *= k;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + cw - notch, y);
        ctx.lineTo(x + cw, y + notch);
        ctx.lineTo(x + cw, y + ch);
        ctx.lineTo(x, y + ch);
        ctx.closePath();
        if (isAct && lit > 0) {
          ctx.save();
          ctx.shadowColor = rgba(HUD_RED, 0.8 * lit);
          ctx.shadowBlur = H * 0.06 * lit;
          ctx.fillStyle = rgba(HUD_RED, lit);
          ctx.fill();
          ctx.restore();
        }
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(1.5, H * 0.0028);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.font = fontX(cw * 0.1, 700);
        ctx.fillText(str(p, 'word').toUpperCase(), x + cw / 2, y + ch * 0.2);
        ctx.font = fontX(cw * 0.62, 900);
        ctx.fillText(String(i + 1), x + cw / 2, y + ch * 0.78);
        if (isAct && str(p, 'label') && lit > 0) {
          ctx.fillStyle = HUD_RED;
          ctx.font = fontM(H * 0.012, 700);
          ctx.fillText(str(p, 'label').toUpperCase(), x + cw / 2, y - H * 0.018);
        }
        ctx.restore();
      }
      if (hasHead) {
        const k = range(f.t, 0.45, 1.0);
        const text = str(p, 'headline').toUpperCase();
        ctx.font = fontX(H * 0.05);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        const shown = text.slice(0, Math.ceil(k * text.length));
        ctx.fillText(shown, 0, cy + ch / 2 + H * 0.12);
      }
    },
  },
  {
    id: 'st-hud-bg',
    name: 'HUD background',
    category: 'Studio Styles',
    description: 'The black grid frame with red corner marks used behind HUD screens. Put a video or image layer on top of it.',
    techniques: 'Herman Huang reference · #35 UI animation',
    kind: 'graphic',
    fullFrame: true,
    duration: 3,
    params: [kickerParam('[ EX 1/3 ]'), captionParam('')],
    bounds: full,
    draw(ctx, p, f) {
      hudFrame(ctx, f, {kicker: str(p, 'kicker'), caption: str(p, 'caption')});
    },
  },
  {
    id: 'st-checklist',
    name: 'Typed checklist',
    category: 'Studio Styles',
    description: '"+ ITEM" lines typed on one by one with a cursor, beside a 9:16 window (put a video under the window). Great for recapping a list.',
    techniques: 'Herman Huang reference · #27 Typewriter · #43 Checklists',
    kind: 'graphic',
    fullFrame: true,
    duration: 4,
    params: [
      {key: 'items', label: 'Items (one per line)', type: 'text', default: 'JUMP CUT\nPUNCHY CAPTIONS\nLIGHT LEAKS'},
      {key: 'times', label: 'Item start times (s, comma separated)', type: 'text', default: '0.2,0.9,1.6'},
      {key: 'phone', label: '9:16 window frame', type: 'bool', default: true},
      {key: 'size', label: 'Text size (% of height)', type: 'number', default: 4.6, min: 1, max: 12, step: 0.1},
    ],
    bounds: full,
    draw(ctx, p, f) {
      const W = f.comp.w, H = f.comp.h;
      if (bool(p, 'phone')) {
        const r = phoneRect(W, H);
        const k = ease('expoOut', range(f.t, 0, 0.35));
        ctx.save();
        ctx.globalAlpha *= k;
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = Math.max(1.5, H * 0.0022);
        ctx.strokeRect(r.cx - r.w / 2, r.cy - r.h / 2, r.w, r.h);
        ctx.fillStyle = '#F4F4F4';
        ctx.fillRect(r.cx - r.w / 2, r.cy - r.h / 2, r.w, r.bar);
        ctx.fillStyle = '#111';
        ctx.font = fontM(r.bar * 0.8, 700);
        ctx.textAlign = 'right';
        ctx.fillText('✦', r.cx + r.w / 2 - r.bar * 0.4, r.cy - r.h / 2 + r.bar * 0.8);
        ctx.restore();
      }
      const items = str(p, 'items').split('\n').map(s => s.trim()).filter(Boolean);
      const times = parseTimes(str(p, 'times'));
      const size = (H * num(p, 'size')) / 100;
      ctx.font = fontX(size);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      const x0 = bool(p, 'phone') ? W * 0.07 : -W * 0.3;
      const maxW = bool(p, 'phone') ? W * 0.36 : W * 0.6;
      let y = -H * 0.24;
      let cursorAt: [number, number] | null = null;
      items.forEach((item, i) => {
        const t0 = times[i] ?? (i * f.dur * 0.6) / Math.max(1, items.length);
        const lines = wrap(ctx, item.toUpperCase(), maxW - size * 1.1);
        const totalChars = lines.join(' ').length;
        const n = Math.floor(Math.max(0, f.t - t0) * 26);
        if (f.t < t0) {
          y += lines.length * size * 1.18 + size * 0.42;
          return;
        }
        ctx.fillText('+', x0, y);
        let used = 0;
        lines.forEach((ln, li) => {
          const part = ln.slice(0, Math.max(0, n - used));
          used += ln.length + 1;
          ctx.fillText(part, x0 + size * 1.1, y + li * size * 1.18);
          if (n < totalChars && part.length > 0 && part.length <= ln.length) cursorAt = [x0 + size * 1.1 + ctx.measureText(part).width + size * 0.15, y + li * size * 1.18];
        });
        if (n >= totalChars && i === items.length - 1) cursorAt = null;
        y += lines.length * size * 1.18 + size * 0.42;
      });
      const nextStart = times.find(t => t > f.t);
      if (!cursorAt && nextStart !== undefined) cursorAt = [x0, y];
      if (cursorAt && Math.floor(f.t * 2.4) % 2 === 0) {
        const [cx, cy] = cursorAt as [number, number];
        ctx.fillRect(cx, cy - size * 0.85, Math.max(2, size * 0.08), size);
      }
    },
  },
  {
    id: 'st-counter',
    name: 'Stat counter',
    category: 'Studio Styles',
    description: 'A big number counts up with a short caption: glitchy red HUD digits or an italic serif, to match the style.',
    techniques: 'Herman Huang / Sleepy Charlie references · #8 Number counters',
    kind: 'graphic',
    duration: 2.6,
    params: [
      {key: 'from', label: 'From', type: 'number', default: 0, step: 1},
      {key: 'to', label: 'To', type: 'number', default: 91, step: 1},
      {key: 'decimals', label: 'Decimals', type: 'number', default: 0, min: 0, max: 3, step: 1},
      {key: 'prefix', label: 'Prefix', type: 'text', default: ''},
      {key: 'suffix', label: 'Suffix', type: 'text', default: '%'},
      {key: 'caption', label: 'Caption', type: 'text', default: 'of viewers leave in the first minute'},
      {key: 'style', label: 'Style', type: 'select', default: 'hud', options: [
        {value: 'hud', label: 'HUD red glitch'},
        {value: 'serif', label: 'Editorial serif'},
      ]},
      {key: 'size', label: 'Number size', type: 'number', default: 240, min: 20, max: 1200, step: 1},
      {key: 'align', label: 'Align', type: 'select', default: 'center', options: [
        {value: 'left', label: 'Left'},
        {value: 'center', label: 'Centre'},
        {value: 'right', label: 'Right'},
      ]},
    ],
    bounds: p => ({w: num(p, 'size') * 3.2, h: num(p, 'size') * 1.6}),
    draw(ctx, p, f) {
      const size = num(p, 'size');
      const k = ease('expoOut', range(f.t, 0.05, 1.0));
      const v = num(p, 'from') + (num(p, 'to') - num(p, 'from')) * k;
      const text = `${str(p, 'prefix')}${v.toFixed(num(p, 'decimals'))}${str(p, 'suffix')}`;
      const al = str(p, 'align') as CanvasTextAlign;
      const bw = size * 3.2;
      const x = al === 'left' ? -bw / 2 : al === 'right' ? bw / 2 : 0;
      ctx.textAlign = al;
      const serif = str(p, 'style') === 'serif';
      ctx.font = serif ? fontE(size) : fontX(size * 0.62, 900);
      const fade = range(f.t, 0, 0.12);
      ctx.globalAlpha *= fade;
      if (serif) {
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = size * 0.08;
        ctx.fillText(text, x, size * 0.1);
      } else glitchText(ctx, text, x, size * 0.1, HUD_RED, glitchAmt(f, 0.25, 0.12), frameSeed(f));
      const cap = str(p, 'caption');
      if (cap) {
        const ck = range(f.t, 0.35, 0.9);
        ctx.shadowBlur = 0;
        ctx.font = serif ? fontE(size * 0.2) : fontM(size * 0.085, 700);
        ctx.fillStyle = serif ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.85)';
        const c = serif ? cap : cap.toUpperCase();
        ctx.fillText(c.slice(0, Math.ceil(ck * c.length)), x, size * 0.1 + size * (serif ? 0.38 : 0.3));
      }
    },
  },
  {
    id: 'st-serif-caption',
    name: 'Serif caption (word by word)',
    category: 'Studio Styles',
    description: 'Italic serif words appear one at a time in the free space beside you, with chosen words in red (Film diary style).',
    techniques: 'Sleepy Charlie reference · #25 Kinetic type · #26 Character animation',
    kind: 'graphic',
    duration: 3,
    params: [
      {key: 'text', label: 'Text', type: 'text', default: 'You know what, don’t care.'},
      {key: 'times', label: 'Word times (s, comma separated; blank = even)', type: 'text', default: ''},
      {key: 'accent', label: 'Red words (comma separated)', type: 'text', default: ''},
      {key: 'size', label: 'Size', type: 'number', default: 64, min: 8, max: 600, step: 1},
      {key: 'width', label: 'Max width', type: 'number', default: 620, min: 50, max: 4000, step: 1},
      {key: 'color', label: 'Colour', type: 'color', default: '#FFFFFF'},
      {key: 'red', label: 'Accent colour', type: 'color', default: FILM_RED},
      {key: 'align', label: 'Align', type: 'select', default: 'left', options: [
        {value: 'left', label: 'Left'},
        {value: 'center', label: 'Centre'},
        {value: 'right', label: 'Right'},
      ]},
    ],
    bounds: p => ({w: num(p, 'width'), h: num(p, 'size') * 3.4}),
    draw(ctx, p, f) {
      const size = num(p, 'size'), maxW = num(p, 'width');
      ctx.font = fontE(size);
      const words = str(p, 'text').split(/\s+/).filter(Boolean);
      const times = parseTimes(str(p, 'times'));
      const accent = new Set(str(p, 'accent').toLowerCase().split(',').map(s => s.trim()).filter(Boolean));
      const space = ctx.measureText(' ').width;
      // lay out words into lines
      const lines: {w: string; width: number; i: number}[][] = [[]];
      let lw = 0;
      words.forEach((w, i) => {
        const width = ctx.measureText(w).width;
        if (lines[lines.length - 1].length && lw + space + width > maxW) {
          lines.push([]);
          lw = 0;
        }
        lines[lines.length - 1].push({w, width, i});
        lw += (lw ? space : 0) + width;
      });
      const lh = size * 1.08;
      const al = str(p, 'align');
      let y = -((lines.length - 1) * lh) / 2 + size * 0.3;
      ctx.textAlign = 'left';
      ctx.shadowColor = 'rgba(0,0,0,0.3)';
      ctx.shadowBlur = size * 0.25;
      for (const line of lines) {
        const total = line.reduce((a, w) => a + w.width, 0) + space * (line.length - 1);
        let x = al === 'left' ? -maxW / 2 : al === 'right' ? maxW / 2 - total : -total / 2;
        for (const w of line) {
          const t0 = times[w.i] ?? (w.i / Math.max(1, words.length)) * f.dur * 0.55;
          const k = range(f.t, t0, t0 + 0.14);
          if (k > 0) {
            ctx.save();
            ctx.globalAlpha *= k;
            const clean = w.w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, '');
            ctx.fillStyle = accent.has(clean) ? str(p, 'red') : str(p, 'color');
            ctx.fillText(w.w, x, y + (1 - ease('expoOut', k)) * size * 0.12);
            ctx.restore();
          }
          x += w.width + space;
        }
        y += lh;
      }
    },
  },
  {
    id: 'st-big-word',
    name: 'Big condensed word',
    category: 'Studio Styles',
    description: 'Huge condensed caps that punch in for emphasis: chapter words, jokes, calls to action.',
    techniques: 'Sleepy Charlie / Herman Huang references · #28 Oversized type',
    kind: 'graphic',
    duration: 1.4,
    params: [
      {key: 'text', label: 'Text', type: 'text', default: 'THE FILM LOOK'},
      {key: 'size', label: 'Size', type: 'number', default: 200, min: 10, max: 1500, step: 1},
      {key: 'color', label: 'Colour', type: 'color', default: FILM_RED},
      {key: 'stack', label: 'One word per line', type: 'bool', default: false},
      {key: 'tracking', label: 'Tracking', type: 'number', default: -2, min: -40, max: 80, step: 1},
    ],
    bounds: p => ({w: num(p, 'size') * 5, h: num(p, 'size') * 1.4}),
    draw(ctx, p, f) {
      const size = num(p, 'size');
      const text = str(p, 'text').toUpperCase();
      const lines = bool(p, 'stack') ? text.split(/\s+/) : text.split('\n');
      ctx.font = fontC(size);
      setTracking(ctx, num(p, 'tracking'));
      ctx.textAlign = 'center';
      ctx.fillStyle = str(p, 'color');
      const pop = 1 + 0.1 * (1 - ease('expoOut', range(f.t, 0, 0.18)));
      ctx.scale(pop, pop);
      const lh = size * 0.95;
      lines.forEach((ln, i) => ctx.fillText(ln, 0, -((lines.length - 1) * lh) / 2 + i * lh + size * 0.36));
      setTracking(ctx, 0);
    },
  },
  {
    id: 'st-subtitle',
    name: 'Small subtitle',
    category: 'Studio Styles',
    description: 'Tiny centred subtitle at the bottom of the frame, for clarity or accessibility.',
    techniques: 'Sleepy Charlie reference · subtitles',
    kind: 'graphic',
    duration: 2,
    params: [
      {key: 'text', label: 'Text', type: 'text', default: 'I made a LUT'},
      {key: 'size', label: 'Size', type: 'number', default: 34, min: 8, max: 200, step: 1},
    ],
    bounds: p => ({w: num(p, 'size') * 30, h: num(p, 'size') * 1.6}),
    draw(ctx, p) {
      const size = num(p, 'size');
      ctx.font = `600 ${size}px -apple-system, "SF Pro Text", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = size * 0.3;
      ctx.fillStyle = '#FFE14A';
      ctx.fillText(str(p, 'text'), 0, size * 0.35);
    },
  },
  {
    id: 'st-glitch',
    name: 'Glitch flash',
    category: 'Studio Styles',
    description: 'A few frames of RGB slices, scanlines and a white flash: drop it on a cut into or out of a graphic.',
    techniques: 'Herman Huang reference · #71 Glitch transitions',
    kind: 'graphic',
    fullFrame: true,
    duration: 0.25,
    params: [{key: 'intensity', label: 'Intensity', type: 'number', default: 1, min: 0, max: 2, step: 0.05}],
    bounds: full,
    draw(ctx, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const k = Math.sin(Math.PI * Math.min(1, Math.max(0, f.p))) * num(p, 'intensity');
      if (k <= 0.01) return;
      const r = rng(frameSeed(f));
      const bands = 7 + Math.floor(r() * 6);
      for (let i = 0; i < bands; i++) {
        const y = -H / 2 + r() * H, h = H * (0.01 + r() * 0.07);
        const c = r();
        ctx.fillStyle = c < 0.3 ? rgba(HUD_RED, 0.55 * k) : c < 0.55 ? `rgba(40,220,255,${0.4 * k})` : c < 0.8 ? `rgba(255,255,255,${0.35 * k})` : `rgba(0,0,0,${0.7 * k})`;
        const x = -W / 2 + (r() - 0.5) * W * 0.3 * k;
        ctx.fillRect(x, y, W * (0.4 + r() * 0.8), h);
      }
      ctx.fillStyle = `rgba(0,0,0,${0.18 * k})`;
      for (let y = -H / 2; y < H / 2; y += Math.max(2, H / 270)) ctx.fillRect(-W / 2, y, W, Math.max(1, H / 1080));
      if (f.p > 0.4 && f.p < 0.6) {
        ctx.fillStyle = `rgba(255,255,255,${0.25 * k})`;
        ctx.fillRect(-W / 2, -H / 2, W, H);
      }
    },
  },
  {
    id: 'st-vignette',
    name: 'Soft vignette',
    category: 'Studio Styles',
    description: 'Darkens the edges to pull the eye to the centre. Drawn as a graphic, so exports keep your original pixels.',
    techniques: 'Cinematic framing · film look',
    kind: 'graphic',
    fullFrame: true,
    duration: 10,
    params: [
      {key: 'amount', label: 'Darkness', type: 'number', default: 0.45, min: 0, max: 1, step: 0.01},
      {key: 'size', label: 'Clear centre', type: 'number', default: 0.5, min: 0, max: 1, step: 0.01},
    ],
    bounds: full,
    draw(ctx, p, f) {
      const W = f.comp.w, H = f.comp.h, R = Math.hypot(W, H) / 2;
      const g = ctx.createRadialGradient(0, 0, R * num(p, 'size'), 0, 0, R);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(0,0,0,${num(p, 'amount')})`);
      ctx.fillStyle = g;
      ctx.fillRect(-W / 2, -H / 2, W, H);
    },
  },
];
