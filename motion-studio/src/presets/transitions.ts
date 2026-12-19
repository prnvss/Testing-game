import {clamp01, ease, lerp, range} from '../engine/easing';
import {noise1} from '../engine/random';
import {rgba} from './helpers';
import {scratch} from './scratch';
import {bool, num, str, type Ctx, type FrameInfo, type PresetDef, type Surface} from './types';

/**
 * Transitions are adjustment layers: centre one over a cut. They ramp in to the
 * cut (the layer's midpoint) and back out, processing everything beneath.
 */
const peak = (p: number, e: Parameters<typeof ease>[0] = 'easeInOut') => (p < 0.5 ? ease(e, p * 2) : ease(e, (1 - p) * 2));
const full = (_p: unknown, comp: {w: number; h: number}) => ({w: comp.w, h: comp.h});
const draw = (ctx: Ctx, src: Surface, f: FrameInfo) => ctx.drawImage(src, 0, 0, f.comp.w, f.comp.h);

const amountParam = (d: number, max = 1, label = 'Amount') => ({key: 'amount', label, type: 'number' as const, default: d, min: 0, max, step: 0.01});

export const transitions: PresetDef[] = [
  {
    id: 'tr-scale',
    name: 'Scale punch',
    category: 'Transitions',
    description: 'The frame punches in (or pulls out) through the cut with a touch of blur — a scale transition.',
    techniques: '#11 Scale transitions',
    kind: 'adjust',
    duration: 0.8,
    params: [amountParam(0.35, 3), {key: 'mode', label: 'Direction', type: 'select', default: 'in', options: [{value: 'in', label: 'Zoom in'}, {value: 'out', label: 'Zoom out'}]}, {key: 'blur', label: 'Blur', type: 'number', default: 12, min: 0, max: 100, step: 1}],
    bounds: full,
    process(ctx, src, p, f) {
      const k = peak(f.p, 'expoInOut');
      const s = str(p, 'mode') === 'in' ? 1 + num(p, 'amount') * k : 1 / (1 + num(p, 'amount') * k);
      const W = f.comp.w, H = f.comp.h;
      ctx.save();
      ctx.fillStyle = '#000';
      if (s < 1) ctx.fillRect(0, 0, W, H);
      ctx.translate(W / 2, H / 2);
      ctx.scale(s, s);
      ctx.translate(-W / 2, -H / 2);
      ctx.filter = `blur(${(k * num(p, 'blur') * f.rs).toFixed(1)}px)`;
      draw(ctx, src, f);
      ctx.restore();
    },
  },
  {
    id: 'tr-whip',
    name: 'Whip pan',
    category: 'Transitions',
    description: 'A fast camera-like whip with directional motion blur: outgoing shot flies out, incoming flies in.',
    techniques: '#13 Whip-pan transitions · #14 Motion blur transitions',
    kind: 'adjust',
    duration: 0.6,
    params: [
      {key: 'direction', label: 'Direction', type: 'select', default: 'left', options: [
        {value: 'left', label: 'Left'}, {value: 'right', label: 'Right'}, {value: 'up', label: 'Up'}, {value: 'down', label: 'Down'},
      ]},
      {key: 'samples', label: 'Blur samples', type: 'number', default: 12, min: 2, max: 40, step: 1},
      amountParam(1, 2, 'Distance'),
    ],
    bounds: full,
    process(ctx, src, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const dir = str(p, 'direction');
      const vx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0, vy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
      const e = f.p < 0.5 ? ease('easeIn', f.p * 2) : ease('easeOut', (f.p - 0.5) * 2) - 1;
      const dist = num(p, 'amount') * (vx ? W : H);
      const off = e * dist;
      const speed = peak(f.p, 'easeIn');
      const n = Math.max(2, Math.round(num(p, 'samples')));
      const spread = speed * dist * 0.25;
      ctx.save();
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 1 / n;
      for (let i = 0; i < n; i++) {
        const o = off + (i / (n - 1) - 0.5) * spread;
        // Wrap so the frame never leaves black gaps.
        const ox = ((o * vx) % W + W) % W, oy = ((o * vy) % H + H) % H;
        for (const [dx, dy] of [[0, 0], [-W, 0], [0, -H], [-W, -H]]) {
          if ((vx === 0 && dx) || (vy === 0 && dy)) continue;
          ctx.drawImage(src, ox + dx, oy + dy, W, H);
        }
      }
      ctx.restore();
    },
  },
  {
    id: 'tr-zoom-blur',
    name: 'Zoom blur',
    category: 'Transitions',
    description: 'A radial zoom-blur burst through the cut — motion blur that makes fast moves feel fluid.',
    techniques: '#14 Motion blur transitions · #19 Camera push',
    kind: 'adjust',
    duration: 0.7,
    params: [amountParam(0.4, 2), {key: 'samples', label: 'Samples', type: 'number', default: 10, min: 2, max: 40, step: 1}],
    bounds: full,
    process(ctx, src, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const k = peak(f.p, 'easeIn');
      const n = Math.max(2, Math.round(num(p, 'samples')));
      ctx.save();
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 1 / n;
      for (let i = 0; i < n; i++) {
        const s = 1 + (i / (n - 1)) * num(p, 'amount') * k;
        ctx.drawImage(src, W / 2 - (W * s) / 2, H / 2 - (H * s) / 2, W * s, H * s);
      }
      ctx.restore();
    },
  },
  {
    id: 'tr-defocus',
    name: 'Defocus',
    category: 'Transitions',
    description: 'Focus racks off into a soft bokeh blur and back — the gentle Apple-style scene change.',
    techniques: '#15 Defocus transitions · #53 Depth of field',
    kind: 'adjust',
    duration: 1,
    params: [{key: 'blur', label: 'Max blur', type: 'number', default: 40, min: 0, max: 200, step: 1}, {key: 'bright', label: 'Bloom', type: 'number', default: 0.15, min: 0, max: 1, step: 0.01}],
    bounds: full,
    process(ctx, src, p, f) {
      const k = peak(f.p, 'easeInOut');
      ctx.save();
      ctx.filter = `blur(${(k * num(p, 'blur') * f.rs).toFixed(1)}px) brightness(${1 + k * num(p, 'bright')})`;
      const W = f.comp.w, H = f.comp.h;
      const s = 1 + k * 0.04;
      ctx.drawImage(src, W / 2 - (W * s) / 2, H / 2 - (H * s) / 2, W * s, H * s);
      ctx.restore();
    },
  },
  {
    id: 'tr-spin',
    name: 'Rotational spin',
    category: 'Transitions',
    description: 'The frame spins through the cut with rotational motion blur and a slight zoom to cover the corners.',
    techniques: '#20 Rotational transitions',
    kind: 'adjust',
    duration: 0.7,
    params: [{key: 'angle', label: 'Max angle (°)', type: 'number', default: 90, min: -720, max: 720, step: 1}, {key: 'samples', label: 'Blur samples', type: 'number', default: 8, min: 1, max: 30, step: 1}],
    bounds: full,
    process(ctx, src, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const e = f.p < 0.5 ? ease('easeIn', f.p * 2) : ease('easeOut', (f.p - 0.5) * 2) - 1;
      const ang = (e * num(p, 'angle') * Math.PI) / 180;
      const speed = peak(f.p, 'easeIn');
      const n = Math.max(1, Math.round(num(p, 'samples')));
      const cover = 1 + speed * 0.6;
      ctx.save();
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 1 / n;
      for (let i = 0; i < n; i++) {
        const a = ang + (n > 1 ? (i / (n - 1) - 0.5) : 0) * speed * 0.35;
        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.rotate(a);
        ctx.scale(cover, cover);
        ctx.drawImage(src, -W / 2, -H / 2, W, H);
        ctx.restore();
      }
      ctx.restore();
    },
  },
  {
    id: 'tr-wave',
    name: 'Liquid wave',
    category: 'Transitions',
    description: 'The picture ripples like liquid through the cut — an organic wave distortion.',
    techniques: '#22 Liquid/wave transitions',
    kind: 'adjust',
    duration: 1,
    params: [amountParam(60, 400, 'Wave height'), {key: 'freq', label: 'Frequency', type: 'number', default: 6, min: 0.5, max: 40, step: 0.5}, {key: 'vertical', label: 'Vertical waves', type: 'bool', default: false}],
    bounds: full,
    process(ctx, src, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const k = peak(f.p, 'easeInOut');
      const amp = num(p, 'amount') * k;
      const vert = bool(p, 'vertical');
      const slices = 90;
      const sw = src.width, sh = src.height;
      ctx.save();
      ctx.filter = `blur(${(k * 3 * f.rs).toFixed(1)}px)`;
      for (let i = 0; i < slices; i++) {
        const t0 = i / slices, t1 = (i + 1) / slices;
        const off = Math.sin(t0 * Math.PI * num(p, 'freq') + f.t * 8) * amp;
        if (!vert) ctx.drawImage(src, 0, t0 * sh, sw, (t1 - t0) * sh + 1, off, t0 * H, W, (t1 - t0) * H + 0.5);
        else ctx.drawImage(src, t0 * sw, 0, (t1 - t0) * sw + 1, sh, t0 * W, off, (t1 - t0) * W + 0.5, H);
      }
      ctx.restore();
    },
  },
  {
    id: 'tr-displace',
    name: 'Displacement glitch',
    category: 'Transitions',
    description: 'Blocks of the image shear and displace with RGB offsets, then snap back — a displacement-map style cut.',
    techniques: '#21 Displacement transitions · #56 Chromatic aberration',
    kind: 'adjust',
    duration: 0.6,
    params: [amountParam(0.15, 1), {key: 'blocks', label: 'Bands', type: 'number', default: 18, min: 2, max: 120, step: 1}],
    bounds: full,
    process(ctx, src, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const k = peak(f.p, 'easeIn');
      const n = Math.round(num(p, 'blocks'));
      const sw = src.width, sh = src.height;
      const tick = Math.floor(f.t * f.comp.fps / 2);
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n;
        const off = noise1(i * 3.7 + tick * 11.1, f.seed) * W * num(p, 'amount') * k;
        ctx.drawImage(src, 0, t0 * sh, sw, (t1 - t0) * sh, off, t0 * H, W, (t1 - t0) * H);
      }
      if (k > 0.05) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.5 * k;
        ctx.fillStyle = 'rgba(255,0,80,0.25)';
        ctx.fillRect(0, H * clamp01(noise1(tick, 9) * 0.5 + 0.5), W, H * 0.05);
        ctx.restore();
      }
    },
  },
  {
    id: 'tr-pixel',
    name: 'Pixel mosaic',
    category: 'Transitions',
    description: 'The image breaks into a pixel grid at the cut, then resolves back to full detail.',
    techniques: '#23 Pixel/mosaic transitions',
    kind: 'adjust',
    duration: 0.8,
    params: [{key: 'block', label: 'Max block size', type: 'number', default: 80, min: 2, max: 400, step: 1}],
    bounds: full,
    process(ctx, src, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const k = peak(f.p, 'easeIn');
      const b = Math.max(1, num(p, 'block') * k * f.rs);
      if (b <= 1.01) return;
      const {c, ctx: s} = scratch('mosaic', src.width / b, src.height / b);
      s.drawImage(src, 0, 0, c.width, c.height);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(c, 0, 0, W, H);
      ctx.restore();
    },
  },
  {
    id: 'tr-radial',
    name: 'Radial wipe',
    category: 'Transitions',
    description: 'A clock-hand wipe sweeps a colour plate on, then sweeps it off to reveal the next shot.',
    techniques: '#17 Radial reveals',
    kind: 'adjust',
    duration: 1,
    params: [{key: 'color', label: 'Plate colour', type: 'color', default: '#000000'}, {key: 'soft', label: 'Feather', type: 'number', default: 0, min: 0, max: 100, step: 1}],
    bounds: full,
    process(ctx, _src, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const R = Math.hypot(W, H);
      const a0 = -Math.PI / 2;
      let s: number, e: number;
      if (f.p < 0.5) {
        s = a0;
        e = a0 + ease('easeInOut', f.p * 2) * Math.PI * 2;
      } else {
        s = a0 + ease('easeInOut', (f.p - 0.5) * 2) * Math.PI * 2;
        e = a0 + Math.PI * 2;
      }
      if (e - s < 0.001) return;
      ctx.save();
      if (num(p, 'soft') > 0) ctx.filter = `blur(${(num(p, 'soft') * f.rs).toFixed(1)}px)`;
      ctx.fillStyle = str(p, 'color');
      ctx.beginPath();
      ctx.moveTo(W / 2, H / 2);
      ctx.arc(W / 2, H / 2, R, s, e);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
  },
  {
    id: 'tr-shape-wipe',
    name: 'Shape / object wipe',
    category: 'Transitions',
    description: 'A circle, bar or diagonal plate grows to fill the screen, then exits to reveal the next shot.',
    techniques: '#12 Mask reveals · #24 Object wipe transitions · #17 Radial reveals',
    kind: 'adjust',
    duration: 1,
    params: [
      {key: 'shape', label: 'Shape', type: 'select', default: 'circle', options: [
        {value: 'circle', label: 'Circle (iris)'}, {value: 'bar', label: 'Horizontal bar'}, {value: 'diagonal', label: 'Diagonal plate'}, {value: 'rounded', label: 'Rounded card'},
      ]},
      {key: 'color', label: 'Colour', type: 'color', default: '#0A84FF'},
      {key: 'color2', label: 'Second colour (layered)', type: 'color', default: '#FFFFFF'},
      {key: 'layered', label: 'Two-tone layered wipe', type: 'bool', default: true},
    ],
    bounds: full,
    process(ctx, _src, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const shape = str(p, 'shape');
      const plate = (k1: number, k2: number, color: string) => {
        if (k1 <= k2) return;
        ctx.fillStyle = color;
        ctx.beginPath();
        if (shape === 'circle') {
          const R = Math.hypot(W, H) / 2;
          ctx.arc(W / 2, H / 2, R * k1, 0, Math.PI * 2);
          if (k2 > 0) ctx.arc(W / 2, H / 2, R * k2, 0, Math.PI * 2, true);
        } else if (shape === 'bar') {
          ctx.rect(-W * 0.05 + k2 * W * 1.1, 0, (k1 - k2) * W * 1.1, H);
        } else if (shape === 'rounded') {
          const w = W * k1 * 1.1, h = H * k1 * 1.1;
          ctx.roundRect(W / 2 - w / 2, H / 2 - h / 2, w, h, Math.min(w, h) * 0.2 * (1 - k1) + 1);
          if (k2 > 0) {
            const w2 = W * k2 * 1.1, h2 = H * k2 * 1.1;
            ctx.roundRect(W / 2 - w2 / 2, H / 2 - h2 / 2, w2, h2, Math.min(w2, h2) * 0.2 * (1 - k2) + 1);
          }
        } else {
          const sk = H * 0.6;
          const x1 = lerp(-sk, W, k2), x2 = lerp(-sk, W + sk, k1);
          ctx.moveTo(x1, H);
          ctx.lineTo(x1 + sk, 0);
          ctx.lineTo(x2, 0);
          ctx.lineTo(x2 - sk, H);
          ctx.closePath();
        }
        ctx.fill('evenodd');
      };
      const inK = (d: number) => ease('expoInOut', range(f.p, d, 0.5 + d * 0.2));
      const outK = (d: number) => ease('expoInOut', range(f.p, 0.5 - d * 0.2, 1 - d));
      ctx.save();
      if (bool(p, 'layered')) plate(inK(0), outK(0.15), str(p, 'color2'));
      plate(inK(bool(p, 'layered') ? 0.12 : 0), outK(0), str(p, 'color'));
      ctx.restore();
    },
  },
  {
    id: 'tr-dip',
    name: 'Dip to colour',
    category: 'Transitions',
    description: 'Fade through black, white or any colour across the cut.',
    techniques: 'Cinematic pacing · scene-to-scene storytelling',
    kind: 'adjust',
    duration: 1,
    params: [{key: 'color', label: 'Colour', type: 'color', default: '#000000'}],
    bounds: full,
    process(ctx, _src, p, f) {
      ctx.fillStyle = rgba(str(p, 'color'), peak(f.p, 'easeInOut'));
      ctx.fillRect(0, 0, f.comp.w, f.comp.h);
    },
  },
  {
    id: 'tr-light-sweep',
    name: 'Light sweep',
    category: 'Transitions',
    description: 'A bright streak of light travels across the frame (and a soft flash at the cut). Also great over logos and products.',
    techniques: '#16 Light sweep transitions · #54 Light wrapping · #52 Reflections',
    kind: 'adjust',
    duration: 1.2,
    params: [
      {key: 'color', label: 'Light colour', type: 'color', default: '#FFFFFF'},
      {key: 'width', label: 'Streak width', type: 'number', default: 0.18, min: 0.01, max: 1, step: 0.01},
      {key: 'angle', label: 'Angle (°)', type: 'number', default: 20, min: -90, max: 90, step: 1},
      {key: 'intensity', label: 'Intensity', type: 'number', default: 0.8, min: 0, max: 2, step: 0.01},
      {key: 'flash', label: 'Flash at midpoint', type: 'bool', default: true},
    ],
    bounds: full,
    process(ctx, _src, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const x = lerp(-W * 0.4, W * 1.4, ease('easeInOut', f.p));
      const sw = W * num(p, 'width');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(x, H / 2);
      ctx.rotate((num(p, 'angle') * Math.PI) / 180);
      const g = ctx.createLinearGradient(-sw, 0, sw, 0);
      const c = str(p, 'color'), I = num(p, 'intensity');
      g.addColorStop(0, rgba(c, 0));
      g.addColorStop(0.45, rgba(c, 0.35 * I));
      g.addColorStop(0.5, rgba(c, 0.9 * I));
      g.addColorStop(0.55, rgba(c, 0.35 * I));
      g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g;
      ctx.fillRect(-sw, -H * 1.5, sw * 2, H * 3);
      ctx.restore();
      if (bool(p, 'flash')) {
        ctx.fillStyle = rgba(str(p, 'color'), Math.max(0, 1 - Math.abs(f.p - 0.5) * 8) * 0.6 * I);
        ctx.fillRect(0, 0, W, H);
      }
    },
  },
  {
    id: 'tr-push',
    name: 'Camera push / pull',
    category: 'Transitions',
    description: 'A slow, continuous camera push-in (or pull-out) on everything beneath — cinematic Ken Burns with optional drift.',
    techniques: '#19 Camera push/pull · #3 Slow camera push-ins · #6 Camera-driven parallax',
    kind: 'adjust',
    duration: 5,
    params: [
      {key: 'mode', label: 'Move', type: 'select', default: 'push', options: [{value: 'push', label: 'Push in'}, {value: 'pull', label: 'Pull out'}]},
      amountParam(0.15, 2, 'Zoom amount'),
      {key: 'driftX', label: 'Drift X', type: 'number', default: 0, min: -1, max: 1, step: 0.01},
      {key: 'driftY', label: 'Drift Y', type: 'number', default: 0, min: -1, max: 1, step: 0.01},
      {key: 'easeName', label: 'Ease', type: 'select', default: 'easeInOut', options: [{value: 'linear', label: 'Linear'}, {value: 'easeInOut', label: 'Ease in-out'}, {value: 'expoOut', label: 'Expo out'}]},
    ],
    bounds: full,
    process(ctx, src, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const k = ease(str(p, 'easeName') as 'linear', f.p);
      const amt = num(p, 'amount');
      const s = str(p, 'mode') === 'push' ? 1 + amt * k : 1 + amt * (1 - k);
      const dx = num(p, 'driftX') * W * (s - 1) * 0.5 * (k * 2 - 1);
      const dy = num(p, 'driftY') * H * (s - 1) * 0.5 * (k * 2 - 1);
      ctx.save();
      ctx.translate(W / 2 + dx, H / 2 + dy);
      ctx.scale(s, s);
      ctx.drawImage(src, -W / 2, -H / 2, W, H);
      ctx.restore();
    },
  },
];
