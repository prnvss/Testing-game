import {ease, range} from '../engine/easing';
import {noise1, rng} from '../engine/random';
import {dither, rgba} from './helpers';
import {bool, num, str, type PresetDef} from './types';

const full = (_p: unknown, comp: {w: number; h: number}) => ({w: comp.w, h: comp.h});

export const backgrounds: PresetDef[] = [
  {
    id: 'bg-gradient',
    name: 'Gradient backdrop',
    category: 'Backgrounds & Light',
    description: 'A clean two- or three-stop gradient that slowly rotates. The quiet, premium base layer.',
    techniques: '#46 Gradient backgrounds · Restrained colour palettes',
    kind: 'graphic',
    fullFrame: true,
    duration: 10,
    params: [
      {key: 'c1', label: 'Colour 1', type: 'color', default: '#0B0B12'},
      {key: 'c2', label: 'Colour 2', type: 'color', default: '#1D1D2C'},
      {key: 'c3', label: 'Colour 3', type: 'color', default: '#000000'},
      {key: 'angle', label: 'Angle (°)', type: 'number', default: 120, min: -360, max: 360, step: 1},
      {key: 'rotate', label: 'Rotate speed', type: 'number', default: 3, min: -90, max: 90, step: 0.5},
      {key: 'radial', label: 'Radial', type: 'bool', default: false},
    ],
    bounds: full,
    draw(ctx, p, f) {
      const W = f.comp.w, H = f.comp.h;
      let g: CanvasGradient;
      if (bool(p, 'radial')) g = ctx.createRadialGradient(0, -H * 0.1, 0, 0, 0, Math.hypot(W, H) * 0.6);
      else {
        const a = ((num(p, 'angle') + f.t * num(p, 'rotate')) * Math.PI) / 180;
        const r = Math.hypot(W, H) / 2;
        g = ctx.createLinearGradient(-Math.cos(a) * r, -Math.sin(a) * r, Math.cos(a) * r, Math.sin(a) * r);
      }
      g.addColorStop(0, str(p, 'c1'));
      g.addColorStop(0.55, str(p, 'c2'));
      g.addColorStop(1, str(p, 'c3'));
      ctx.fillStyle = g;
      ctx.fillRect(-W / 2, -H / 2, W, H);
      dither(ctx, -W / 2, -H / 2, W, H);
    },
  },
  {
    id: 'bg-mesh',
    name: 'Gradient mesh',
    category: 'Backgrounds & Light',
    description: 'Organic multi-colour mesh gradient: big soft colour fields that slowly flow into each other.',
    techniques: '#46 Gradient mesh backgrounds · #75 Morphing gradients',
    kind: 'graphic',
    fullFrame: true,
    duration: 10,
    params: [
      {key: 'base', label: 'Base', type: 'color', default: '#0A0A1F'},
      {key: 'c1', label: 'Colour 1', type: 'color', default: '#FF375F'},
      {key: 'c2', label: 'Colour 2', type: 'color', default: '#5E5CE6'},
      {key: 'c3', label: 'Colour 3', type: 'color', default: '#FF9F0A'},
      {key: 'c4', label: 'Colour 4', type: 'color', default: '#64D2FF'},
      {key: 'speed', label: 'Flow speed', type: 'number', default: 0.25, min: 0, max: 4, step: 0.01},
      {key: 'intensity', label: 'Intensity', type: 'number', default: 0.85, min: 0, max: 1, step: 0.01},
    ],
    bounds: full,
    draw(ctx, p, f) {
      const W = f.comp.w, H = f.comp.h;
      ctx.fillStyle = str(p, 'base');
      ctx.fillRect(-W / 2, -H / 2, W, H);
      const cols = ['c1', 'c2', 'c3', 'c4'].map(k => str(p, k));
      const sp = num(p, 'speed');
      cols.forEach((c, i) => {
        const x = noise1(f.t * sp + i * 10, f.seed) * W * 0.45;
        const y = noise1(f.t * sp * 0.8 + i * 20 + 5, f.seed + 1) * H * 0.45;
        const r = Math.max(W, H) * (0.45 + 0.15 * noise1(f.t * sp * 0.5 + i * 3, f.seed + 2));
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rgba(c, num(p, 'intensity')));
        g.addColorStop(1, rgba(c, 0));
        ctx.fillStyle = g;
        ctx.fillRect(-W / 2, -H / 2, W, H);
      });
      dither(ctx, -W / 2, -H / 2, W, H);
    },
  },
  {
    id: 'bg-orbs',
    name: 'Glowing gradient orbs',
    category: 'Backgrounds & Light',
    description: 'Luminous orbs drift slowly through the frame and add light where they overlap.',
    techniques: '#47 Animated gradient orbs · #49 Bloom and glow',
    kind: 'graphic',
    fullFrame: true,
    duration: 10,
    params: [
      {key: 'count', label: 'Orbs', type: 'number', default: 5, min: 1, max: 40, step: 1},
      {key: 'c1', label: 'Colour A', type: 'color', default: '#FF453A'},
      {key: 'c2', label: 'Colour B', type: 'color', default: '#FF9F0A'},
      {key: 'size', label: 'Orb size', type: 'number', default: 0.35, min: 0.02, max: 2, step: 0.01},
      {key: 'speed', label: 'Drift speed', type: 'number', default: 0.15, min: 0, max: 3, step: 0.01},
      {key: 'bg', label: 'Background', type: 'color', default: '#050507'},
      {key: 'fillBg', label: 'Fill background', type: 'bool', default: true},
    ],
    bounds: full,
    draw(ctx, p, f) {
      const W = f.comp.w, H = f.comp.h;
      if (bool(p, 'fillBg')) {
        ctx.fillStyle = str(p, 'bg');
        ctx.fillRect(-W / 2, -H / 2, W, H);
      }
      ctx.globalCompositeOperation = 'lighter';
      const r = rng(f.seed);
      for (let i = 0; i < num(p, 'count'); i++) {
        const c = r() > 0.5 ? str(p, 'c1') : str(p, 'c2');
        const x = noise1(f.t * num(p, 'speed') + i * 7.3, f.seed) * W * 0.55;
        const y = noise1(f.t * num(p, 'speed') + i * 3.1 + 40, f.seed) * H * 0.55;
        const R = Math.min(W, H) * num(p, 'size') * (0.6 + r() * 0.8);
        const g = ctx.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, rgba(c, 0.55));
        g.addColorStop(0.4, rgba(c, 0.22));
        g.addColorStop(1, rgba(c, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, R, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      if (bool(p, 'fillBg')) dither(ctx, -W / 2, -H / 2, W, H);
    },
  },
  {
    id: 'bg-rays',
    name: 'Volumetric light rays',
    category: 'Backgrounds & Light',
    description: 'God-ray beams fan out from a light source, slowly rotating and shimmering, with floating dust in the light.',
    techniques: '#48 Volumetric lighting · #58 Particles',
    kind: 'graphic',
    fullFrame: true,
    duration: 10,
    params: [
      {key: 'color', label: 'Light colour', type: 'color', default: '#FFD9A8'},
      {key: 'beams', label: 'Beams', type: 'number', default: 14, min: 1, max: 80, step: 1},
      {key: 'sourceY', label: 'Source height (0 top – 1 bottom)', type: 'number', default: -0.1, min: -1, max: 2, step: 0.01},
      {key: 'intensity', label: 'Intensity', type: 'number', default: 0.35, min: 0, max: 1, step: 0.01},
      {key: 'dust', label: 'Dust particles', type: 'bool', default: true},
    ],
    bounds: full,
    draw(ctx, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const sx = 0, sy = -H / 2 + num(p, 'sourceY') * H;
      const L = Math.hypot(W, H) * 1.2;
      const r = rng(f.seed);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < num(p, 'beams'); i++) {
        const a = Math.PI / 2 + (r() - 0.5) * 1.6 + Math.sin(f.t * 0.2 + i) * 0.05;
        const w = 0.02 + r() * 0.06;
        const shimmer = 0.6 + 0.4 * Math.sin(f.t * (0.5 + r()) + i * 2);
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, L);
        g.addColorStop(0, rgba(str(p, 'color'), num(p, 'intensity') * shimmer));
        g.addColorStop(0.6, rgba(str(p, 'color'), num(p, 'intensity') * 0.25 * shimmer));
        g.addColorStop(1, rgba(str(p, 'color'), 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(a - w) * L, sy + Math.sin(a - w) * L);
        ctx.lineTo(sx + Math.cos(a + w) * L, sy + Math.sin(a + w) * L);
        ctx.closePath();
        ctx.fill();
      }
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * 0.5);
      glow.addColorStop(0, rgba(str(p, 'color'), num(p, 'intensity')));
      glow.addColorStop(1, rgba(str(p, 'color'), 0));
      ctx.fillStyle = glow;
      ctx.fillRect(-W / 2, -H / 2, W, H);
      if (bool(p, 'dust'))
        for (let i = 0; i < 120; i++) {
          const z = r();
          const x = (r() - 0.5) * W * 0.8 + Math.sin(f.t * 0.3 + i) * 20;
          const y = (((r() * H - f.t * 12 * z) % H) + H) % H - H / 2;
          ctx.fillStyle = rgba(str(p, 'color'), 0.5 * z * (0.5 + 0.5 * Math.sin(f.t * 2 + i)));
          ctx.beginPath();
          ctx.arc(x, y, 0.8 + z * 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
    },
  },
  {
    id: 'bg-particles',
    name: 'Particle field',
    category: 'Backgrounds & Light',
    description: 'Tiny particles at different depths drift and twinkle. Switch on bokeh for soft out-of-focus discs.',
    techniques: '#58 Particle systems · #53 Depth of field · #6 Depth-based movement',
    kind: 'graphic',
    fullFrame: true,
    duration: 10,
    params: [
      {key: 'count', label: 'Particles', type: 'number', default: 220, min: 1, max: 3000, step: 1},
      {key: 'color', label: 'Colour', type: 'color', default: '#FFFFFF'},
      {key: 'size', label: 'Size', type: 'number', default: 2, min: 0.2, max: 60, step: 0.1},
      {key: 'speed', label: 'Speed', type: 'number', default: 18, min: -400, max: 400, step: 1},
      {key: 'direction', label: 'Direction', type: 'select', default: 'up', options: [
        {value: 'up', label: 'Rise'},
        {value: 'down', label: 'Fall'},
        {value: 'right', label: 'Drift right'},
        {value: 'out', label: 'Warp outwards'},
      ]},
      {key: 'bokeh', label: 'Bokeh', type: 'bool', default: false},
    ],
    bounds: full,
    draw(ctx, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const r = rng(f.seed);
      const dir = str(p, 'direction');
      const sp = num(p, 'speed');
      for (let i = 0; i < num(p, 'count'); i++) {
        const z = 0.2 + r() * 0.8;
        const bx = r() * W, by = r() * H;
        let x: number, y: number;
        if (dir === 'out') {
          const ang = r() * Math.PI * 2;
          const d = ((r() + f.t * sp * 0.01 * z) % 1);
          x = Math.cos(ang) * d * d * W * 0.7;
          y = Math.sin(ang) * d * d * H * 0.7;
        } else {
          const vx = dir === 'right' ? sp * z : Math.sin(f.t * 0.5 + i) * 6;
          const vy = dir === 'up' ? -sp * z : dir === 'down' ? sp * z : 0;
          x = (((bx + vx * f.t) % W) + W) % W - W / 2;
          y = (((by + vy * f.t) % H) + H) % H - H / 2;
        }
        const tw = 0.55 + 0.45 * Math.sin(f.t * (1 + r() * 2) + i);
        const s = num(p, 'size') * z * (bool(p, 'bokeh') ? 1 + (1 - z) * 10 : 1);
        if (bool(p, 'bokeh')) {
          const g = ctx.createRadialGradient(x, y, 0, x, y, s);
          g.addColorStop(0, rgba(str(p, 'color'), 0.25 * tw));
          g.addColorStop(0.8, rgba(str(p, 'color'), 0.18 * tw));
          g.addColorStop(1, rgba(str(p, 'color'), 0));
          ctx.fillStyle = g;
        } else ctx.fillStyle = rgba(str(p, 'color'), z * tw);
        ctx.beginPath();
        ctx.arc(x, y, s, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  },
  {
    id: 'bg-grid',
    name: 'Perspective grid',
    category: 'Backgrounds & Light',
    description: 'A glowing wireframe floor rushing toward the camera with a horizon glow — HUD / wireframe aesthetic.',
    techniques: '#73 Wireframe · #72 HUD · #19 Camera push',
    kind: 'graphic',
    fullFrame: true,
    duration: 10,
    params: [
      {key: 'color', label: 'Line colour', type: 'color', default: '#5E5CE6'},
      {key: 'horizon', label: 'Horizon (0–1)', type: 'number', default: 0.5, min: 0, max: 1, step: 0.01},
      {key: 'speed', label: 'Speed', type: 'number', default: 0.6, min: -5, max: 5, step: 0.05},
      {key: 'density', label: 'Density', type: 'number', default: 24, min: 2, max: 120, step: 1},
      {key: 'ceiling', label: 'Mirror as ceiling', type: 'bool', default: false},
    ],
    bounds: full,
    draw(ctx, p, f) {
      const W = f.comp.w, H = f.comp.h;
      const hy = -H / 2 + num(p, 'horizon') * H;
      const c = str(p, 'color');
      const n = num(p, 'density');
      const planes = bool(p, 'ceiling') ? [1, -1] : [1];
      ctx.lineWidth = 1.5;
      for (const sgn of planes) {
        const depthH = sgn > 0 ? H / 2 - hy : hy + H / 2;
        for (let i = -n; i <= n; i++) {
          ctx.strokeStyle = rgba(c, 0.5);
          ctx.beginPath();
          ctx.moveTo((i / n) * W * 0.1, hy);
          ctx.lineTo((i / n) * W * 3, hy + sgn * depthH);
          ctx.stroke();
        }
        for (let j = 0; j < n; j++) {
          const z = ((j + f.t * num(p, 'speed') * 2) % n + n) % n / n;
          const y = hy + sgn * depthH * z * z;
          ctx.strokeStyle = rgba(c, z);
          ctx.beginPath();
          ctx.moveTo(-W / 2, y);
          ctx.lineTo(W / 2, y);
          ctx.stroke();
        }
      }
      const g = ctx.createLinearGradient(0, hy - H * 0.2, 0, hy + H * 0.2);
      g.addColorStop(0, rgba(c, 0));
      g.addColorStop(0.5, rgba(c, 0.45));
      g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillRect(-W / 2, hy - H * 0.2, W, H * 0.4);
    },
  },
  {
    id: 'bg-studio',
    name: 'Studio product stage',
    category: 'Backgrounds & Light',
    description: 'A dark seamless studio sweep with a top spotlight, floor falloff and contact-shadow pool — drop a product image on top.',
    techniques: '#3 Cinematic product reveals · #70 HDRI-style studio lighting · #50 Ambient occlusion · #51 Soft shadows',
    kind: 'graphic',
    fullFrame: true,
    duration: 10,
    params: [
      {key: 'bg', label: 'Backdrop', type: 'color', default: '#000000'},
      {key: 'light', label: 'Spotlight colour', type: 'color', default: '#2A2A35'},
      {key: 'floorY', label: 'Floor height (0–1)', type: 'number', default: 0.72, min: 0, max: 1, step: 0.01},
      {key: 'shadow', label: 'Contact shadow width', type: 'number', default: 0.3, min: 0, max: 1.5, step: 0.01},
      {key: 'reveal', label: 'Lights fade up', type: 'bool', default: true},
    ],
    bounds: full,
    draw(ctx, p, f) {
      const W = f.comp.w, H = f.comp.h;
      ctx.fillStyle = str(p, 'bg');
      ctx.fillRect(-W / 2, -H / 2, W, H);
      const k = bool(p, 'reveal') ? ease('easeInOut', range(f.t, 0, 2)) : 1;
      ctx.globalAlpha *= k;
      const fy = -H / 2 + num(p, 'floorY') * H;
      const g = ctx.createRadialGradient(0, -H * 0.1, 0, 0, -H * 0.1, Math.max(W, H) * 0.6);
      g.addColorStop(0, str(p, 'light'));
      g.addColorStop(1, rgba(str(p, 'bg'), 0));
      ctx.fillStyle = g;
      ctx.fillRect(-W / 2, -H / 2, W, H);
      const fl = ctx.createRadialGradient(0, fy, 0, 0, fy, W * 0.5);
      fl.addColorStop(0, 'rgba(255,255,255,0.08)');
      fl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = fl;
      ctx.save();
      ctx.translate(0, fy);
      ctx.scale(1, 0.18);
      ctx.beginPath();
      ctx.arc(0, 0, W * 0.5, 0, Math.PI * 2);
      ctx.fill();
      const sw = W * num(p, 'shadow') * 0.5;
      const sh = ctx.createRadialGradient(0, 0, 0, 0, 0, sw);
      sh.addColorStop(0, 'rgba(0,0,0,0.85)');
      sh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.arc(0, 0, sw, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      dither(ctx, -W / 2, -H / 2, W, H);
    },
  },
];
