import {clamp01, ease, lerp, range} from '../engine/easing';
import {noise1} from '../engine/random';
import type {Params} from '../engine/types';
import {FONT_OPTIONS, font, lines, measure, rgba, rrect, setTracking} from './helpers';
import {layoutText} from './text-layout';
import {bool, num, str, type ParamSpec, type PresetDef} from './types';

const ALIGN = [
  {value: 'center', label: 'Centre'},
  {value: 'left', label: 'Left'},
  {value: 'right', label: 'Right'},
];

export function textParams(text: string, size = 140, weight = 700, color = '#FFFFFF'): ParamSpec[] {
  return [
    {key: 'text', label: 'Text', type: 'textarea', default: text},
    {key: 'font', label: 'Font', type: 'select', default: 'sans', options: FONT_OPTIONS},
    {key: 'size', label: 'Size', type: 'number', default: size, min: 8, max: 1200, step: 1},
    {key: 'weight', label: 'Weight', type: 'number', default: weight, min: 100, max: 900, step: 100},
    {key: 'color', label: 'Colour', type: 'color', default: color},
    {key: 'tracking', label: 'Tracking', type: 'number', default: -2, min: -40, max: 200, step: 0.5},
    {key: 'lineHeight', label: 'Line height', type: 'number', default: 1.08, min: 0.6, max: 3, step: 0.02},
    {key: 'align', label: 'Align', type: 'select', default: 'center', options: ALIGN},
  ];
}

const fstr = (p: Params, scale = 1) => font(num(p, 'size') * scale, num(p, 'weight'), str(p, 'font'));
const layout = (p: Params, trackingOverride?: number) =>
  layoutText(str(p, 'text'), fstr(p), num(p, 'size'), trackingOverride ?? num(p, 'tracking'), num(p, 'lineHeight'), str(p, 'align'));
const textBounds = (p: Params) => {
  const L = layout(p);
  return {w: L.w + num(p, 'size') * 0.2, h: L.h + num(p, 'size') * 0.1};
};

/** Shared timing: how far through its own in/out animation glyph i is. */
function staggered(i: number, count: number, t: number, dur: number, inDur: number, stagger: number, outDur: number) {
  const spread = stagger * Math.max(0, count - 1);
  const kin = range(t, i * stagger, i * stagger + inDur);
  const outStart = dur - outDur - spread + i * stagger;
  const kout = outDur > 0 ? 1 - range(t, outStart, outStart + outDur) : 1;
  return {kin, kout};
}

const MODE_CHAR = [
  {value: 'rise', label: 'Rise from mask'},
  {value: 'blur', label: 'Blur in'},
  {value: 'scale', label: 'Scale up'},
  {value: 'fade', label: 'Fade'},
  {value: 'drop', label: 'Drop + spring'},
  {value: 'flip', label: 'Flip (3D)'},
];

export const kineticType: PresetDef[] = [
  {
    id: 'type-char',
    name: 'Character reveal',
    category: 'Kinetic Type',
    description: 'Letters animate in one by one — rise from a mask, blur in, scale, drop with a spring or flip in 3D.',
    techniques: '#1 Kinetic typography · #26 Character animation',
    kind: 'graphic',
    duration: 4,
    params: [
      ...textParams('Think different.'),
      {key: 'mode', label: 'Style', type: 'select', default: 'rise', options: MODE_CHAR},
      {key: 'stagger', label: 'Stagger (s)', type: 'number', default: 0.035, min: 0, max: 0.5, step: 0.005},
      {key: 'charDur', label: 'Letter duration (s)', type: 'number', default: 0.7, min: 0.05, max: 3, step: 0.05},
      {key: 'outro', label: 'Animate out', type: 'bool', default: true},
    ],
    bounds: textBounds,
    draw(ctx, p, f) {
      const L = layout(p);
      const size = num(p, 'size');
      const mode = str(p, 'mode');
      const n = L.glyphs.length;
      ctx.font = fstr(p);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const color = str(p, 'color');
      const outDur = bool(p, 'outro') ? Math.min(0.5, f.dur * 0.2) : 0;
      for (const g of L.glyphs) {
        const {kin, kout} = staggered(g.i, n, f.t, f.dur, num(p, 'charDur'), num(p, 'stagger'), outDur);
        const k = Math.min(kin, kout);
        if (k <= 0) continue;
        ctx.save();
        let a = 1;
        if (mode === 'rise') {
          // Clip each line so letters rise out of an invisible baseline mask.
          ctx.beginPath();
          ctx.rect(g.x - g.w, g.y - L.lineH / 2, g.w * 2, L.lineH);
          ctx.clip();
          const e = kin < 1 ? ease('expoOut', kin) : ease('expoOut', kout);
          ctx.translate(g.x, g.y + (1 - e) * L.lineH * (kin < 1 ? 1 : -1));
        } else if (mode === 'blur') {
          const e = ease('apple', k);
          ctx.filter = `blur(${((1 - e) * size * 0.12 * f.rs * f.layerScale).toFixed(2)}px)`;
          a = e;
          ctx.translate(g.x, g.y);
          ctx.scale(lerp(1.25, 1, e), lerp(1.25, 1, e));
        } else if (mode === 'scale') {
          const e = ease('backOut', k);
          a = clamp01(k * 2);
          ctx.translate(g.x, g.y);
          ctx.scale(Math.max(0.001, e), Math.max(0.001, e));
        } else if (mode === 'drop') {
          const e = kin < 1 ? ease('spring', kin) : ease('apple', kout);
          a = clamp01(k * 3);
          ctx.translate(g.x, g.y - (1 - e) * size * 0.8);
        } else if (mode === 'flip') {
          const e = ease('expoOut', k);
          a = clamp01(k * 2);
          ctx.translate(g.x, g.y);
          ctx.scale(1, Math.max(0.001, Math.sin((e * Math.PI) / 2)));
          ctx.transform(1, 0, (1 - e) * -0.4, 1, 0, 0);
        } else {
          a = ease('apple', k);
          ctx.translate(g.x, g.y);
        }
        ctx.globalAlpha *= a;
        ctx.fillStyle = color;
        ctx.fillText(g.ch, 0, 0);
        ctx.restore();
      }
    },
  },
  {
    id: 'type-word',
    name: 'Word-by-word',
    category: 'Kinetic Type',
    description: 'Each word pops, rises or scales in on its own beat; the newest word can be highlighted in an accent colour.',
    techniques: '#1 Kinetic typography (word-by-word scaling) · #33 Kinetic subtitles',
    kind: 'graphic',
    duration: 4,
    params: [
      ...textParams('Fast. Powerful.\nBeautifully simple.', 110),
      {key: 'mode', label: 'Style', type: 'select', default: 'pop', options: [
        {value: 'pop', label: 'Pop (spring scale)'},
        {value: 'rise', label: 'Rise'},
        {value: 'blur', label: 'Blur in'},
        {value: 'zoom', label: 'Zoom from big'},
      ]},
      {key: 'wordGap', label: 'Seconds per word', type: 'number', default: 0.28, min: 0.02, max: 3, step: 0.01},
      {key: 'accent', label: 'Highlight colour', type: 'color', default: '#2997FF'},
      {key: 'highlight', label: 'Highlight newest word', type: 'bool', default: false},
    ],
    bounds: textBounds,
    draw(ctx, p, f) {
      const L = layout(p);
      const size = num(p, 'size');
      const gap = num(p, 'wordGap');
      const mode = str(p, 'mode');
      ctx.font = fstr(p);
      setTracking(ctx, num(p, 'tracking'));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const outK = 1 - range(f.t, f.dur - 0.4, f.dur);
      const current = Math.floor(f.t / gap);
      for (const w of L.words) {
        const k = range(f.t, w.i * gap, w.i * gap + 0.6);
        if (k <= 0) continue;
        ctx.save();
        ctx.translate(w.x, w.y);
        let a = 1;
        if (mode === 'pop') {
          const e = ease('spring', k);
          ctx.scale(Math.max(0.001, e), Math.max(0.001, e));
          a = clamp01(k * 4);
        } else if (mode === 'rise') {
          const e = ease('expoOut', k);
          ctx.translate(0, (1 - e) * size * 0.6);
          a = e;
        } else if (mode === 'blur') {
          const e = ease('apple', k);
          ctx.filter = `blur(${((1 - e) * size * 0.15 * f.rs * f.layerScale).toFixed(2)}px)`;
          a = e;
        } else {
          const e = ease('expoOut', k);
          const s = lerp(3, 1, e);
          ctx.scale(s, s);
          a = e;
        }
        ctx.globalAlpha *= a * outK;
        ctx.fillStyle = bool(p, 'highlight') && w.i === current ? str(p, 'accent') : str(p, 'color');
        ctx.fillText(w.text, 0, 0);
        ctx.restore();
      }
    },
  },
  {
    id: 'type-tracking',
    name: 'Tracking title',
    category: 'Kinetic Type',
    description: 'Letter spacing glides from wide to tight (or the reverse) while the title fades — the classic keynote title move.',
    techniques: '#27 Tracking animation · #1 Tracking expansion and contraction',
    kind: 'graphic',
    duration: 4,
    params: [
      ...textParams('PRO', 220, 600),
      {key: 'fromTracking', label: 'Start tracking', type: 'number', default: 80, min: -40, max: 400, step: 1},
      {key: 'blur', label: 'Blur while moving', type: 'bool', default: true},
    ],
    bounds: p => {
      const L = layout(p, Math.max(num(p, 'tracking'), num(p, 'fromTracking')));
      return {w: L.w, h: L.h};
    },
    draw(ctx, p, f) {
      const e = ease('expoOut', range(f.t, 0, f.dur * 0.85));
      const tr = lerp(num(p, 'fromTracking'), num(p, 'tracking'), e);
      const L = layout(p, tr);
      ctx.font = fstr(p);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = str(p, 'color');
      const fade = range(f.t, 0, 0.8) * (1 - range(f.t, f.dur - 0.5, f.dur));
      ctx.globalAlpha *= ease('apple', fade);
      if (bool(p, 'blur')) ctx.filter = `blur(${((1 - e) * num(p, 'size') * 0.05 * f.rs * f.layerScale).toFixed(2)}px)`;
      for (const g of L.glyphs) ctx.fillText(g.ch, g.x, g.y);
    },
  },
  {
    id: 'type-oversized',
    name: 'Oversized headline',
    category: 'Kinetic Type',
    description: 'A huge headline rises line by line out of a mask, then slowly pushes in. Size it past the frame edges for drama.',
    techniques: '#25 Oversized typography · #1 Oversized typography transitions',
    kind: 'graphic',
    duration: 5,
    params: [...textParams('Hello,\nfuture.', 360, 800), {key: 'push', label: 'Slow push amount', type: 'number', default: 0.08, min: 0, max: 0.6, step: 0.01}],
    bounds: textBounds,
    draw(ctx, p, f) {
      const L = layout(p);
      const s = 1 + num(p, 'push') * f.p;
      ctx.scale(s, s);
      ctx.font = fstr(p);
      setTracking(ctx, num(p, 'tracking'));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = str(p, 'color');
      const ls = lines(str(p, 'text'));
      ls.forEach((line, li) => {
        const k = ease('expoOut', range(f.t, li * 0.18, li * 0.18 + 1.1));
        const out = ease('easeIn', range(f.t, f.dur - 0.6, f.dur));
        const y = -L.h / 2 + L.lineH * (li + 0.5);
        const lw = L.lineWidths[li];
        const x = str(p, 'align') === 'left' ? -L.w / 2 + lw / 2 : str(p, 'align') === 'right' ? L.w / 2 - lw / 2 : 0;
        ctx.save();
        ctx.beginPath();
        ctx.rect(-L.w, y - L.lineH / 2, L.w * 2, L.lineH);
        ctx.clip();
        ctx.fillText(line, x, y + (1 - k) * L.lineH - out * L.lineH);
        ctx.restore();
      });
    },
  },
  {
    id: 'type-mask',
    name: 'Text mask reveal',
    category: 'Kinetic Type',
    description: 'A solid accent bar sweeps across and leaves the text behind it — a mask reveal with a wipe direction.',
    techniques: '#28 Text masking · #12 Mask reveals',
    kind: 'graphic',
    duration: 4,
    params: [
      ...textParams('Designed by you.', 120),
      {key: 'barColor', label: 'Bar colour', type: 'color', default: '#2997FF'},
      {key: 'direction', label: 'Direction', type: 'select', default: 'right', options: [
        {value: 'right', label: 'Left → right'},
        {value: 'left', label: 'Right → left'},
        {value: 'up', label: 'Bottom → top'},
      ]},
      {key: 'showBar', label: 'Show sweeping bar', type: 'bool', default: true},
    ],
    bounds: textBounds,
    draw(ctx, p, f) {
      const L = layout(p);
      const W = L.w + 20, H = L.h + 10;
      const dir = str(p, 'direction');
      const k1 = ease('expoInOut', range(f.t, 0, 0.7));
      const k2 = ease('expoInOut', range(f.t, 0.55, 1.25));
      const o1 = ease('expoInOut', range(f.t, f.dur - 1.1, f.dur - 0.5));
      const o2 = ease('expoInOut', range(f.t, f.dur - 0.7, f.dur));
      const outPhase = o1 > 0;
      // In: bar [k2, k1], text [0, k2]. Out: bar [o2, o1], text [o1, 1].
      const textA = outPhase ? o1 : 0, textB = outPhase ? 1 : k2;
      const barA = outPhase ? o2 : k2, barB = outPhase ? o1 : k1;
      const rectFor = (a: number, b: number): [number, number, number, number] => {
        if (dir === 'up') return [-W / 2, H / 2 - b * H, W, (b - a) * H];
        if (dir === 'left') return [W / 2 - b * W, -H / 2, (b - a) * W, H];
        return [-W / 2 + a * W, -H / 2, (b - a) * W, H];
      };
      if (textB > textA) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(...rectFor(textA, textB));
        ctx.clip();
        ctx.font = fstr(p);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = str(p, 'color');
        for (const g of L.glyphs) ctx.fillText(g.ch, g.x, g.y);
        ctx.restore();
      }
      if (bool(p, 'showBar') && barB > barA) {
        ctx.fillStyle = str(p, 'barColor');
        ctx.fillRect(...rectFor(barA, barB));
      }
    },
  },
  {
    id: 'type-3d',
    name: '3D perspective text',
    category: 'Kinetic Type',
    description: 'Lines flip up into place on a perspective plane, then the block tilts gently in space (2.5D).',
    techniques: '#31 Text perspective · #1 Text moving in 3D space',
    kind: 'graphic',
    duration: 4,
    params: [...textParams('Spatial.\nComputing.', 150, 700), {key: 'tilt', label: 'Idle tilt', type: 'number', default: 0.15, min: 0, max: 0.6, step: 0.01}],
    bounds: textBounds,
    draw(ctx, p, f) {
      const L = layout(p);
      ctx.font = fstr(p);
      setTracking(ctx, num(p, 'tracking'));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tilt = num(p, 'tilt');
      // Fake perspective: skew + vertical squash that changes over time.
      const sway = Math.sin(f.t * 0.9) * tilt;
      ctx.transform(1, sway * 0.15, -sway * 0.35, 1 - Math.abs(sway) * 0.2, 0, 0);
      const ls = lines(str(p, 'text'));
      ls.forEach((line, li) => {
        const k = ease('expoOut', range(f.t, li * 0.15, li * 0.15 + 0.9));
        const ko = ease('easeIn', range(f.t, f.dur - 0.6 + li * 0.08, f.dur));
        const ang = (1 - k) * (Math.PI / 2) + ko * (Math.PI / 2);
        const y = -L.h / 2 + L.lineH * (li + 0.5);
        const lw = L.lineWidths[li];
        const x = str(p, 'align') === 'left' ? -L.w / 2 + lw / 2 : str(p, 'align') === 'right' ? L.w / 2 - lw / 2 : 0;
        ctx.save();
        ctx.translate(x, y + L.lineH / 2);
        const sy = Math.max(0.001, Math.cos(ang));
        ctx.scale(1 + (1 - sy) * 0.15, sy);
        ctx.globalAlpha *= clamp01(sy * 1.4);
        ctx.fillStyle = str(p, 'color');
        ctx.fillText(line, 0, -L.lineH / 2);
        ctx.restore();
      });
    },
  },
  {
    id: 'type-extrude',
    name: 'Extruded 3D text',
    category: 'Kinetic Type',
    description: 'Text with a dimensional extrusion that swings as the "camera" orbits (2.5D extrusion).',
    techniques: '#29 3D typography · #65 3D text extrusion',
    kind: 'graphic',
    duration: 5,
    params: [
      ...textParams('M5', 320, 800),
      {key: 'sideColor', label: 'Extrusion colour', type: 'color', default: '#3A3A44'},
      {key: 'depth', label: 'Depth', type: 'number', default: 40, min: 0, max: 200, step: 1},
      {key: 'swing', label: 'Orbit swing', type: 'number', default: 1, min: 0, max: 3, step: 0.05},
    ],
    bounds: p => {
      const b = textBounds(p);
      return {w: b.w + num(p, 'depth') * 2, h: b.h + num(p, 'depth') * 2};
    },
    draw(ctx, p, f) {
      const L = layout(p);
      const depth = num(p, 'depth');
      const ang = Math.sin(f.t * 0.8) * 0.9 * num(p, 'swing') + Math.PI * 0.25;
      const dx = Math.cos(ang) * depth, dy = Math.sin(ang) * depth * 0.6;
      ctx.font = fstr(p);
      setTracking(ctx, num(p, 'tracking'));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const steps = Math.max(1, Math.round(depth / 2));
      const ls = lines(str(p, 'text'));
      for (let s = steps; s >= 1; s--) {
        const t = s / steps;
        ctx.fillStyle = rgba(str(p, 'sideColor'), 1);
        ctx.globalAlpha = 1 - t * 0.3;
        ls.forEach((line, li) => ctx.fillText(line, dx * t, -L.h / 2 + L.lineH * (li + 0.5) + dy * t));
      }
      ctx.globalAlpha = 1;
      const g = ctx.createLinearGradient(0, -L.h / 2, 0, L.h / 2);
      g.addColorStop(0, str(p, 'color'));
      g.addColorStop(1, rgba(str(p, 'color'), 0.75));
      ctx.fillStyle = g;
      ls.forEach((line, li) => ctx.fillText(line, 0, -L.h / 2 + L.lineH * (li + 0.5)));
    },
  },
  {
    id: 'type-clip',
    name: 'Video inside text',
    category: 'Kinetic Type',
    description: 'Your footage shows through the letters. Optionally zooms through the text to reveal the full frame.',
    techniques: '#30 Typography clipping · #28 Text masking',
    kind: 'graphic',
    isolate: true,
    duration: 5,
    params: [
      ...textParams('WILD', 420, 900),
      {key: 'bg', label: 'Surround colour', type: 'color', default: '#000000'},
      {key: 'bgOpacity', label: 'Surround opacity', type: 'number', default: 1, min: 0, max: 1, step: 0.01},
      {key: 'zoomThrough', label: 'Zoom through at end', type: 'bool', default: true},
    ],
    bounds: (_p, comp) => ({w: comp.w, h: comp.h}),
    draw(ctx, p, f) {
      const L = layout(p);
      const zk = bool(p, 'zoomThrough') ? ease('easeIn', range(f.t, f.dur * 0.6, f.dur)) : 0;
      const s = lerp(1, 40, zk * zk);
      // Surround (punch the text out of a solid plate).
      ctx.save();
      ctx.beginPath();
      ctx.rect(-f.comp.w, -f.comp.h, f.comp.w * 2, f.comp.h * 2);
      ctx.globalAlpha *= num(p, 'bgOpacity') * (1 - clamp01(zk * 1.5));
      ctx.fillStyle = str(p, 'bg');
      ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
      ctx.scale(s, s);
      ctx.font = fstr(p);
      setTracking(ctx, num(p, 'tracking'));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#000';
      lines(str(p, 'text')).forEach((line, li) => ctx.fillText(line, 0, -L.h / 2 + L.lineH * (li + 0.5)));
      ctx.restore();
    },
  },
  {
    id: 'type-counter',
    name: 'Number counter',
    category: 'Kinetic Type',
    description: 'A big specification number counts up with an Apple-style ease, with prefix, suffix and a caption.',
    techniques: '#34 Number typography · #8 Number counters',
    kind: 'graphic',
    duration: 3,
    params: [
      {key: 'from', label: 'From', type: 'number', default: 0, step: 1},
      {key: 'to', label: 'To', type: 'number', default: 22, step: 1},
      {key: 'decimals', label: 'Decimals', type: 'number', default: 0, min: 0, max: 4, step: 1},
      {key: 'prefix', label: 'Prefix', type: 'text', default: 'Up to '},
      {key: 'suffix', label: 'Suffix', type: 'text', default: ' hrs'},
      {key: 'caption', label: 'Caption', type: 'text', default: 'battery life'},
      {key: 'size', label: 'Size', type: 'number', default: 200, min: 10, max: 1000, step: 1},
      {key: 'weight', label: 'Weight', type: 'number', default: 700, min: 100, max: 900, step: 100},
      {key: 'font', label: 'Font', type: 'select', default: 'sans', options: FONT_OPTIONS},
      {key: 'color', label: 'Number colour', type: 'color', default: '#FFFFFF'},
      {key: 'accent', label: 'Prefix/suffix colour', type: 'color', default: '#A1A1A6'},
      {key: 'countDur', label: 'Count duration (s)', type: 'number', default: 1.6, min: 0.1, max: 20, step: 0.1},
      {key: 'gradient', label: 'Gradient number', type: 'bool', default: true},
      {key: 'grad2', label: 'Gradient end', type: 'color', default: '#FF6A3D', showIf: {key: 'gradient', equals: [true]}},
    ],
    bounds: p => {
      const size = num(p, 'size');
      const big = font(size, num(p, 'weight'), str(p, 'font'));
      const small = font(size * 0.36, 600, str(p, 'font'));
      const w = measure(str(p, 'prefix'), small) + measure(Number(num(p, 'to')).toFixed(num(p, 'decimals')), big) + measure(str(p, 'suffix'), small);
      return {w: w + size * 0.3, h: size * 1.6};
    },
    draw(ctx, p, f) {
      const size = num(p, 'size');
      const k = ease('expoOut', range(f.t, 0, num(p, 'countDur')));
      const val = lerp(num(p, 'from'), num(p, 'to'), k);
      const digits = val.toLocaleString('en-US', {minimumFractionDigits: num(p, 'decimals'), maximumFractionDigits: num(p, 'decimals')});
      const finalDigits = num(p, 'to').toLocaleString('en-US', {minimumFractionDigits: num(p, 'decimals'), maximumFractionDigits: num(p, 'decimals')});
      const big = font(size, num(p, 'weight'), str(p, 'font'));
      const small = font(size * 0.36, 600, str(p, 'font'));
      const pre = str(p, 'prefix'), suf = str(p, 'suffix');
      // Use the final width so the number doesn't jitter while counting.
      const wPre = measure(pre, small), wNum = measure(finalDigits, big), wSuf = measure(suf, small);
      const total = wPre + wNum + wSuf;
      let x = -total / 2;
      const appear = ease('apple', range(f.t, 0, 0.5)) * (1 - range(f.t, f.dur - 0.4, f.dur));
      ctx.globalAlpha *= appear;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      const base = size * 0.32;
      ctx.font = small;
      ctx.fillStyle = str(p, 'accent');
      ctx.fillText(pre, x, base);
      x += wPre;
      ctx.font = big;
      (ctx as unknown as {fontVariantNumeric?: string}).fontVariantNumeric = 'tabular-nums';
      if (bool(p, 'gradient')) {
        const g = ctx.createLinearGradient(x, -size * 0.6, x + wNum, size * 0.3);
        g.addColorStop(0, str(p, 'color'));
        g.addColorStop(1, str(p, 'grad2'));
        ctx.fillStyle = g;
      } else ctx.fillStyle = str(p, 'color');
      ctx.textAlign = 'right';
      ctx.fillText(digits, x + wNum, base);
      x += wNum;
      ctx.textAlign = 'left';
      ctx.font = small;
      ctx.fillStyle = str(p, 'accent');
      ctx.fillText(suf, x, base);
      if (str(p, 'caption')) {
        ctx.textAlign = 'center';
        ctx.font = font(size * 0.2, 500, str(p, 'font'));
        ctx.fillStyle = str(p, 'accent');
        ctx.globalAlpha *= ease('apple', range(f.t, 0.3, 1));
        ctx.fillText(str(p, 'caption'), 0, base + size * 0.36);
      }
    },
  },
  {
    id: 'type-subtitle',
    name: 'Kinetic subtitles',
    category: 'Kinetic Type',
    description: 'Words appear in sync with a voiceover, paced evenly across the layer (or by words-per-second). The spoken word is highlighted.',
    techniques: '#33 Kinetic subtitles',
    kind: 'graphic',
    duration: 6,
    params: [
      {key: 'text', label: 'Script', type: 'textarea', default: 'This is the most powerful chip we have ever made'},
      {key: 'size', label: 'Size', type: 'number', default: 64, min: 8, max: 400, step: 1},
      {key: 'weight', label: 'Weight', type: 'number', default: 700, min: 100, max: 900, step: 100},
      {key: 'font', label: 'Font', type: 'select', default: 'sans', options: FONT_OPTIONS},
      {key: 'color', label: 'Spoken colour', type: 'color', default: '#FFFFFF'},
      {key: 'dim', label: 'Upcoming colour', type: 'color', default: '#FFFFFF'},
      {key: 'dimOpacity', label: 'Upcoming opacity', type: 'number', default: 0, min: 0, max: 1, step: 0.05},
      {key: 'accent', label: 'Active word colour', type: 'color', default: '#FFD60A'},
      {key: 'maxWidth', label: 'Max line width', type: 'number', default: 1200, min: 100, max: 4000, step: 10},
      {key: 'box', label: 'Background pill', type: 'bool', default: false},
      {key: 'boxColor', label: 'Pill colour', type: 'color', default: '#000000', showIf: {key: 'box', equals: [true]}},
    ],
    bounds: p => {
      const lay = wrapWords(p);
      return {w: Math.min(num(p, 'maxWidth'), lay.w) + num(p, 'size'), h: lay.h + num(p, 'size') * 0.5};
    },
    draw(ctx, p, f) {
      const lay = wrapWords(p);
      const n = lay.words.length;
      const per = f.dur / Math.max(1, n + 1);
      const active = Math.floor(f.t / per);
      if (bool(p, 'box')) {
        ctx.save();
        ctx.globalAlpha *= 0.6 * ease('apple', range(f.t, 0, 0.3));
        ctx.fillStyle = str(p, 'boxColor');
        rrect(ctx, 0, 0, lay.w + num(p, 'size') * 0.8, lay.h + num(p, 'size') * 0.4, num(p, 'size') * 0.4);
        ctx.fill();
        ctx.restore();
      }
      ctx.font = font(num(p, 'size'), num(p, 'weight'), str(p, 'font'));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      lay.words.forEach((w, i) => {
        const k = range(f.t, i * per, i * per + 0.25);
        ctx.save();
        if (k <= 0) {
          ctx.globalAlpha *= num(p, 'dimOpacity');
          ctx.fillStyle = str(p, 'dim');
        } else {
          const e = ease('expoOut', k);
          ctx.translate(0, (1 - e) * num(p, 'size') * 0.25);
          ctx.globalAlpha *= lerp(num(p, 'dimOpacity'), 1, e);
          ctx.fillStyle = i === active ? str(p, 'accent') : str(p, 'color');
        }
        ctx.fillText(w.text, w.x, w.y);
        ctx.restore();
      });
    },
  },
  {
    id: 'type-liquid',
    name: 'Liquid typography',
    category: 'Kinetic Type',
    description: 'Text ripples and flows like liquid before settling crisp (and melts away at the end).',
    techniques: '#76 Liquid typography · #22 Liquid/wave',
    kind: 'graphic',
    duration: 4,
    params: [
      ...textParams('Fluid', 260, 800),
      {key: 'amp', label: 'Wave amount', type: 'number', default: 40, min: 0, max: 300, step: 1},
      {key: 'freq', label: 'Wave frequency', type: 'number', default: 3, min: 0.2, max: 20, step: 0.1},
      {key: 'settle', label: 'Settle by (s)', type: 'number', default: 1.4, min: 0.1, max: 10, step: 0.1},
    ],
    bounds: p => {
      const b = textBounds(p);
      return {w: b.w + num(p, 'amp') * 2, h: b.h};
    },
    draw(ctx, p, f) {
      const L = layout(p);
      const inA = 1 - ease('easeOut', range(f.t, 0, num(p, 'settle')));
      const outA = ease('easeIn', range(f.t, f.dur - 0.8, f.dur));
      const amp = num(p, 'amp') * Math.max(inA, outA);
      ctx.globalAlpha *= clamp01(f.t * 3) * (1 - outA);
      const slices = 48;
      const sh = (L.h + 20) / slices;
      ctx.font = fstr(p);
      setTracking(ctx, num(p, 'tracking'));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = str(p, 'color');
      const ls = lines(str(p, 'text'));
      for (let i = 0; i < slices; i++) {
        const y0 = -L.h / 2 - 10 + i * sh;
        const off = Math.sin(i / slices * Math.PI * num(p, 'freq') + f.t * 6) * amp + noise1(i * 0.3 + f.t * 2, f.seed) * amp * 0.3;
        ctx.save();
        ctx.beginPath();
        ctx.rect(-L.w, y0, L.w * 2, sh + 0.8);
        ctx.clip();
        ls.forEach((line, li) => ctx.fillText(line, off, -L.h / 2 + L.lineH * (li + 0.5)));
        ctx.restore();
      }
    },
  },
  {
    id: 'type-lower-third',
    name: 'Lower third',
    category: 'Kinetic Type',
    description: 'Name and title with an accent line that draws on, then the text slides out from behind it.',
    techniques: '#1 Kinetic typography · #12 Mask reveals',
    kind: 'graphic',
    duration: 5,
    params: [
      {key: 'title', label: 'Title', type: 'text', default: 'Craig Federighi'},
      {key: 'subtitle', label: 'Subtitle', type: 'text', default: 'Senior Vice President, Software'},
      {key: 'size', label: 'Title size', type: 'number', default: 56, min: 8, max: 300, step: 1},
      {key: 'font', label: 'Font', type: 'select', default: 'sans', options: FONT_OPTIONS},
      {key: 'color', label: 'Text colour', type: 'color', default: '#FFFFFF'},
      {key: 'subColor', label: 'Subtitle colour', type: 'color', default: '#A1A1A6'},
      {key: 'accent', label: 'Accent line', type: 'color', default: '#2997FF'},
    ],
    bounds: p => {
      const s = num(p, 'size');
      const w = Math.max(measure(str(p, 'title'), font(s, 700, str(p, 'font'))), measure(str(p, 'subtitle'), font(s * 0.55, 500, str(p, 'font'))));
      return {w: w + s * 0.8, h: s * 2.4};
    },
    draw(ctx, p, f) {
      const s = num(p, 'size');
      const b = this.bounds(p, f.comp);
      const x0 = -b.w / 2;
      const lineK = ease('expoOut', range(f.t, 0, 0.6)) * (1 - ease('expoInOut', range(f.t, f.dur - 0.5, f.dur)));
      const textK = ease('expoOut', range(f.t, 0.25, 1.1)) * (1 - ease('expoInOut', range(f.t, f.dur - 0.8, f.dur - 0.2)));
      ctx.fillStyle = str(p, 'accent');
      ctx.fillRect(x0, -b.h / 2 + s * 0.15, s * 0.09, (b.h - s * 0.3) * lineK);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0 + s * 0.09, -b.h / 2, b.w, b.h);
      ctx.clip();
      const dx = (1 - textK) * -b.w * 0.6;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.font = font(s, 700, str(p, 'font'));
      ctx.fillStyle = str(p, 'color');
      ctx.fillText(str(p, 'title'), x0 + s * 0.4 + dx, -b.h / 2 + s * 1.05);
      ctx.font = font(s * 0.55, 500, str(p, 'font'));
      ctx.fillStyle = str(p, 'subColor');
      ctx.fillText(str(p, 'subtitle'), x0 + s * 0.4 + dx * 1.2, -b.h / 2 + s * 1.85);
      ctx.restore();
    },
  },
];

/** Word wrap for subtitles. */
function wrapWords(p: Params) {
  const size = num(p, 'size');
  const f = font(size, num(p, 'weight'), str(p, 'font'));
  const maxW = num(p, 'maxWidth');
  const words = str(p, 'text').split(/\s+/).filter(Boolean);
  const space = measure(' ', f);
  const rows: {text: string; w: number}[][] = [[]];
  let rowW = 0;
  for (const text of words) {
    const w = measure(text, f);
    if (rowW + w > maxW && rows[rows.length - 1].length) {
      rows.push([]);
      rowW = 0;
    }
    rows[rows.length - 1].push({text, w});
    rowW += w + space;
  }
  const lineH = size * 1.25;
  const out: {text: string; x: number; y: number}[] = [];
  let maxRow = 0;
  rows.forEach((row, ri) => {
    const total = row.reduce((s, w) => s + w.w, 0) + space * (row.length - 1);
    maxRow = Math.max(maxRow, total);
    let x = -total / 2;
    for (const w of row) {
      out.push({text: w.text, x: x + w.w / 2, y: (ri - (rows.length - 1) / 2) * lineH});
      x += w.w + space;
    }
  });
  return {words: out, w: maxRow, h: rows.length * lineH};
}
