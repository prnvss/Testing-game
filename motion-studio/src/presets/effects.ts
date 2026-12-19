import {ease, range} from '../engine/easing';
import {rng} from '../engine/random';
import {rgba} from './helpers';
import {scratch} from './scratch';
import {bool, num, str, type PresetDef} from './types';

const full = (_p: unknown, comp: {w: number; h: number}) => ({w: comp.w, h: comp.h});

const grainTiles = new Map<number, HTMLCanvasElement>();
function grainTile(seed: number) {
  let c = grainTiles.get(seed);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(256, 256);
  const r = rng(seed + 1);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.round(128 + (r() + r() + r() - 1.5) * 120);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  grainTiles.set(seed, c);
  return c;
}

export const effects: PresetDef[] = [
  {
    id: 'fx-grain',
    name: 'Film grain',
    category: 'Effects',
    description: 'Fine, animated film grain that adds texture and hides banding in gradients.',
    techniques: '#55 Subtle film grain',
    kind: 'adjust',
    duration: 10,
    params: [{key: 'amount', label: 'Amount', type: 'number', default: 0.12, min: 0, max: 1, step: 0.01}, {key: 'size', label: 'Grain size', type: 'number', default: 1, min: 0.5, max: 6, step: 0.1}],
    bounds: full,
    process(ctx, _src, p, f) {
      const tile = grainTile(f.seed % 4);
      const frame = Math.floor(f.t * f.comp.fps);
      const r = rng(frame * 7919 + f.seed);
      const pat = ctx.createPattern(tile, 'repeat')!;
      const s = num(p, 'size') / f.rs;
      pat.setTransform(new DOMMatrix().translate(r() * 256, r() * 256).scale(s, s));
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha *= num(p, 'amount');
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, f.comp.w, f.comp.h);
      ctx.restore();
    },
  },
  {
    id: 'fx-chroma',
    name: 'Chromatic aberration',
    category: 'Effects',
    description: 'Subtle red/blue fringing that grows toward the edges of frame, like a real lens.',
    techniques: '#56 Chromatic aberration',
    kind: 'adjust',
    duration: 10,
    params: [{key: 'amount', label: 'Amount', type: 'number', default: 0.004, min: 0, max: 0.05, step: 0.0005}, {key: 'pulse', label: 'Pulse with time', type: 'bool', default: false}],
    bounds: full,
    process(ctx, src, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const a = num(p, 'amount') * (bool(p, 'pulse') ? 0.5 + 0.5 * Math.sin(f.t * 4) : 1);
      if (a <= 0) return;
      const ch = (key: string, color: string) => {
        const {c, ctx: s} = scratch(key, src.width, src.height);
        s.drawImage(src, 0, 0);
        s.globalCompositeOperation = 'multiply';
        s.fillStyle = color;
        s.fillRect(0, 0, c.width, c.height);
        return c;
      };
      const R = ch('ca-r', '#ff0000'), G = ch('ca-g', '#00ff00'), B = ch('ca-b', '#0000ff');
      ctx.save();
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      const at = (img: HTMLCanvasElement, s: number) => ctx.drawImage(img, W / 2 - (W * s) / 2, H / 2 - (H * s) / 2, W * s, H * s);
      at(R, 1 + a);
      at(G, 1);
      at(B, 1 - a);
      ctx.restore();
    },
  },
  {
    id: 'fx-bloom',
    name: 'Bloom & glow',
    category: 'Effects',
    description: 'Bright areas bleed a soft, luminous glow — the polished highlight look.',
    techniques: '#49 Bloom and glow',
    kind: 'adjust',
    duration: 10,
    params: [
      {key: 'amount', label: 'Strength', type: 'number', default: 0.6, min: 0, max: 2, step: 0.01},
      {key: 'radius', label: 'Radius', type: 'number', default: 30, min: 1, max: 200, step: 1},
      {key: 'threshold', label: 'Threshold', type: 'number', default: 0.6, min: 0, max: 0.95, step: 0.01},
    ],
    bounds: full,
    process(ctx, src, p, f) {
      const scale = 0.5;
      const {c, ctx: s} = scratch('bloom', src.width * scale, src.height * scale);
      const th = num(p, 'threshold');
      // Crush shadows so only highlights survive, then blur.
      s.filter = `brightness(${(1 - th) * 1.2 + 0.2}) contrast(${1 + th * 4}) blur(${(num(p, 'radius') * f.rs * scale).toFixed(1)}px)`;
      s.drawImage(src, 0, 0, c.width, c.height);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha *= Math.min(1, num(p, 'amount'));
      ctx.drawImage(c, 0, 0, f.comp.w, f.comp.h);
      if (num(p, 'amount') > 1) {
        ctx.globalAlpha = num(p, 'amount') - 1;
        ctx.drawImage(c, 0, 0, f.comp.w, f.comp.h);
      }
      ctx.restore();
    },
  },
  {
    id: 'fx-dof',
    name: 'Depth of field (tilt-shift)',
    category: 'Effects',
    description: 'Keeps a band in sharp focus and blurs the foreground and background — fakes a shallow-focus lens or macro look. The focus band can rack over time.',
    techniques: '#53 Depth of field · #7 Shallow depth of field / focus pulling',
    kind: 'adjust',
    duration: 10,
    params: [
      {key: 'blur', label: 'Blur', type: 'number', default: 18, min: 0, max: 120, step: 1},
      {key: 'focus', label: 'Focus position (0–1)', type: 'number', default: 0.5, min: 0, max: 1, step: 0.01},
      {key: 'focusEnd', label: 'Focus pull to', type: 'number', default: 0.5, min: 0, max: 1, step: 0.01},
      {key: 'band', label: 'Sharp band size', type: 'number', default: 0.25, min: 0, max: 1, step: 0.01},
      {key: 'radial', label: 'Radial (centre focus)', type: 'bool', default: false},
    ],
    bounds: full,
    process(ctx, src, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const {c, ctx: s} = scratch('dof', src.width, src.height);
      s.filter = `blur(${(num(p, 'blur') * f.rs).toFixed(1)}px)`;
      s.drawImage(src, 0, 0);
      s.filter = 'none';
      s.globalCompositeOperation = 'destination-out';
      const fy = (num(p, 'focus') + (num(p, 'focusEnd') - num(p, 'focus')) * ease('easeInOut', f.p)) * c.height;
      const b = num(p, 'band');
      let g: CanvasGradient;
      if (bool(p, 'radial')) {
        g = s.createRadialGradient(c.width / 2, fy, 0, c.width / 2, fy, Math.max(c.width, c.height) * (b + 0.25));
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(Math.min(0.99, b * 1.5), 'rgba(0,0,0,1)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
      } else {
        g = s.createLinearGradient(0, 0, 0, c.height);
        const half = (b * c.height) / 2;
        const stop = (y: number) => Math.min(1, Math.max(0, y / c.height));
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(stop(fy - half * 2.2), 'rgba(0,0,0,0)');
        g.addColorStop(stop(fy - half), 'rgba(0,0,0,1)');
        g.addColorStop(stop(fy + half), 'rgba(0,0,0,1)');
        g.addColorStop(stop(fy + half * 2.2), 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
      }
      s.fillStyle = g;
      s.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(c, 0, 0, W, H);
    },
  },
  {
    id: 'fx-grade',
    name: 'Colour grade',
    category: 'Effects',
    description: 'Exposure, contrast, saturation, warmth and a split-tone tint for a consistent, premium look.',
    techniques: 'Restrained colour palettes · Material realism',
    kind: 'adjust',
    duration: 10,
    params: [
      {key: 'brightness', label: 'Exposure', type: 'number', default: 1, min: 0, max: 3, step: 0.01},
      {key: 'contrast', label: 'Contrast', type: 'number', default: 1.08, min: 0, max: 3, step: 0.01},
      {key: 'saturate', label: 'Saturation', type: 'number', default: 1.05, min: 0, max: 3, step: 0.01},
      {key: 'hue', label: 'Hue shift (°)', type: 'number', default: 0, min: -180, max: 180, step: 1},
      {key: 'tint', label: 'Tint colour', type: 'color', default: '#FF9F0A'},
      {key: 'tintAmount', label: 'Tint amount', type: 'number', default: 0, min: 0, max: 1, step: 0.01},
    ],
    bounds: full,
    process(ctx, src, p, f) {
      ctx.save();
      ctx.filter = `brightness(${num(p, 'brightness')}) contrast(${num(p, 'contrast')}) saturate(${num(p, 'saturate')}) hue-rotate(${num(p, 'hue')}deg)`;
      ctx.drawImage(src, 0, 0, f.comp.w, f.comp.h);
      ctx.restore();
      if (num(p, 'tintAmount') > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'soft-light';
        ctx.fillStyle = rgba(str(p, 'tint'), num(p, 'tintAmount'));
        ctx.fillRect(0, 0, f.comp.w, f.comp.h);
        ctx.restore();
      }
    },
  },
  {
    id: 'fx-vignette',
    name: 'Vignette',
    category: 'Effects',
    description: 'Darkens the corners to pull the eye to the subject.',
    techniques: 'Minimalist composition · Cinematic pacing',
    kind: 'adjust',
    duration: 10,
    params: [{key: 'amount', label: 'Darkness', type: 'number', default: 0.55, min: 0, max: 1, step: 0.01}, {key: 'size', label: 'Clear centre', type: 'number', default: 0.45, min: 0, max: 1, step: 0.01}, {key: 'color', label: 'Colour', type: 'color', default: '#000000'}],
    bounds: full,
    process(ctx, _src, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const R = Math.hypot(W, H) / 2;
      const g = ctx.createRadialGradient(W / 2, H / 2, R * num(p, 'size'), W / 2, H / 2, R);
      g.addColorStop(0, rgba(str(p, 'color'), 0));
      g.addColorStop(1, rgba(str(p, 'color'), num(p, 'amount')));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    },
  },
  {
    id: 'fx-letterbox',
    name: 'Cinematic letterbox',
    category: 'Effects',
    description: 'Black bars slide in to a cinematic aspect ratio (2.39:1 by default) and out again.',
    techniques: 'Cinematic pacing',
    kind: 'adjust',
    duration: 10,
    params: [{key: 'ratio', label: 'Aspect ratio', type: 'number', default: 2.39, min: 1, max: 4, step: 0.01}, {key: 'animate', label: 'Slide in/out', type: 'bool', default: true}],
    bounds: full,
    process(ctx, _src, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const target = Math.max(0, (H - W / num(p, 'ratio')) / 2);
      const k = bool(p, 'animate') ? ease('expoInOut', range(f.t, 0, 0.8)) * (1 - ease('expoInOut', range(f.t, f.dur - 0.8, f.dur))) : 1;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, target * k);
      ctx.fillRect(0, H - target * k, W, target * k);
    },
  },
  {
    id: 'fx-lens',
    name: 'Glass lens refraction',
    category: 'Effects',
    description: 'A floating glass lens that magnifies and refracts whatever is behind it, with chromatic edges. Drag it over your footage.',
    techniques: '#57 Glass refraction · #60 Caustic-style highlights · #4 Refraction and distortion',
    kind: 'graphic',
    needsBelow: true,
    duration: 6,
    params: [
      {key: 'size', label: 'Diameter', type: 'number', default: 360, min: 10, max: 4000, step: 1},
      {key: 'zoom', label: 'Magnification', type: 'number', default: 1.4, min: 0.3, max: 4, step: 0.01},
      {key: 'shape', label: 'Shape', type: 'select', default: 'circle', options: [{value: 'circle', label: 'Circle'}, {value: 'pill', label: 'Pill'}]},
    ],
    bounds: p => ({w: num(p, 'size') * (p.shape === 'pill' ? 2 : 1), h: num(p, 'size')}),
    draw(ctx, p, f) {
      const d = num(p, 'size');
      const w = str(p, 'shape') === 'pill' ? d * 2 : d;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-w / 2, -d / 2, w, d, d / 2);
      ctx.clip();
      f.drawBelow(ctx, 'saturate(1.2)', num(p, 'zoom'));
      // Inner shading for thickness.
      const g = ctx.createRadialGradient(0, 0, d * 0.25, 0, 0, d * 0.6);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = g;
      ctx.fillRect(-w / 2, -d / 2, w, d);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-w / 2, -d / 2, w, d, d / 2);
      ctx.lineWidth = 3;
      const rim = ctx.createLinearGradient(-w / 2, -d / 2, w / 2, d / 2);
      rim.addColorStop(0, 'rgba(255,255,255,0.9)');
      rim.addColorStop(0.5, 'rgba(120,200,255,0.2)');
      rim.addColorStop(1, 'rgba(255,120,160,0.6)');
      ctx.strokeStyle = rim;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-w * 0.2, -d * 0.28, w * 0.18, d * 0.07, -0.3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fill();
      ctx.restore();
    },
  },
];
