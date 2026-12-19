import {clamp01, ease, range} from '../engine/easing';
import {rng} from '../engine/random';
import {MONO_STACK, font, pathBBox, pathLength, rgba, trimStroke} from './helpers';
import {bool, num, str, type PresetDef} from './types';

const APPLE_ISH_PATH =
  'M50 8 C60 8 66 0 66 0 C66 0 68 10 60 18 C54 24 46 22 46 22 C46 22 44 14 50 8 Z M30 30 C40 24 50 30 56 30 C62 30 70 24 80 28 C88 32 92 40 92 40 C80 48 80 66 94 74 C90 86 80 100 70 100 C62 100 60 96 52 96 C44 96 40 100 32 100 C20 100 4 76 4 56 C4 40 16 32 30 30 Z';

export const lineArt: PresetDef[] = [
  {
    id: 'line-shape',
    name: 'Trim-path shape',
    category: 'Lines & Vectors',
    description: 'A circle, rounded rectangle, line or arrow draws itself on and off, with adjustable start/end trim and stroke.',
    techniques: '#10 Line drawing and trim-path · Animated outlines · Connecting lines',
    kind: 'graphic',
    duration: 3,
    params: [
      {key: 'shape', label: 'Shape', type: 'select', default: 'circle', options: [
        {value: 'circle', label: 'Circle'},
        {value: 'rect', label: 'Rounded rectangle'},
        {value: 'line', label: 'Line'},
        {value: 'arrow', label: 'Arrow'},
        {value: 'underline', label: 'Swoosh underline'},
      ]},
      {key: 'w', label: 'Width', type: 'number', default: 420, min: 2, max: 6000, step: 1},
      {key: 'h', label: 'Height', type: 'number', default: 420, min: 2, max: 6000, step: 1},
      {key: 'color', label: 'Colour', type: 'color', default: '#FFFFFF'},
      {key: 'stroke', label: 'Stroke width', type: 'number', default: 6, min: 0.25, max: 200, step: 0.25},
      {key: 'drawOn', label: 'Draw-on duration', type: 'number', default: 1.2, min: 0.05, max: 20, step: 0.05},
      {key: 'drawOff', label: 'Draw off at end', type: 'bool', default: true},
      {key: 'dashed', label: 'Dashed', type: 'bool', default: false},
    ],
    bounds: p => ({w: num(p, 'w') + num(p, 'stroke') * 2, h: (str(p, 'shape') === 'line' ? num(p, 'stroke') * 8 : num(p, 'h')) + num(p, 'stroke') * 2}),
    draw(ctx, p, f) {
      const w = num(p, 'w'), h = num(p, 'h');
      const shape = str(p, 'shape');
      let path: Path2D, len: number;
      if (shape === 'circle') {
        path = new Path2D();
        path.ellipse(0, 0, w / 2, h / 2, 0, -Math.PI / 2, Math.PI * 1.5);
        len = Math.PI * (3 * (w / 2 + h / 2) - Math.sqrt((3 * w / 2 + h / 2) * (w / 2 + 3 * h / 2)));
      } else if (shape === 'rect') {
        path = new Path2D();
        path.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.15);
        len = 2 * (w + h);
      } else if (shape === 'underline') {
        path = new Path2D(`M${-w / 2} ${h * 0.05} C${-w / 4} ${-h * 0.08} ${w / 4} ${h * 0.12} ${w / 2} ${-h * 0.04}`);
        len = w * 1.05;
      } else {
        path = new Path2D(`M${-w / 2} 0 L${w / 2} 0`);
        len = w;
        if (shape === 'arrow') {
          const hs = Math.min(60, w * 0.12);
          path.addPath(new Path2D(`M${w / 2 - hs} ${-hs * 0.7} L${w / 2} 0 L${w / 2 - hs} ${hs * 0.7}`));
          len = w + hs * 2.5;
        }
      }
      const k = ease('expoInOut', range(f.t, 0, num(p, 'drawOn')));
      const o = bool(p, 'drawOff') ? ease('expoInOut', range(f.t, f.dur - num(p, 'drawOn') * 0.8, f.dur)) : 0;
      ctx.strokeStyle = str(p, 'color');
      ctx.lineWidth = num(p, 'stroke');
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (bool(p, 'dashed')) {
        // Reveal a dashed path by clipping progressively along x.
        ctx.save();
        ctx.beginPath();
        ctx.rect(-w / 2 - 50 + (w + 100) * o, -h, (w + 100) * (k - o), h * 2);
        ctx.clip();
        ctx.setLineDash([num(p, 'stroke') * 3, num(p, 'stroke') * 3]);
        ctx.stroke(path);
        ctx.restore();
      } else trimStroke(ctx, path, len, o, k);
    },
  },
  {
    id: 'line-svg',
    name: 'SVG path draw (logo)',
    category: 'Lines & Vectors',
    description: 'Paste any SVG path data (or import an .svg) — it traces its outline, then fills in. Perfect for logo animation.',
    techniques: '#10 Logo drawing · #80 Logo animation · Vectors',
    kind: 'graphic',
    duration: 4,
    params: [
      {key: 'd', label: 'SVG path data (d)', type: 'textarea', default: APPLE_ISH_PATH},
      {key: 'size', label: 'Height', type: 'number', default: 360, min: 4, max: 6000, step: 1},
      {key: 'stroke', label: 'Stroke colour', type: 'color', default: '#FFFFFF'},
      {key: 'strokeW', label: 'Stroke width', type: 'number', default: 1.2, min: 0.1, max: 40, step: 0.1},
      {key: 'fill', label: 'Fill colour', type: 'color', default: '#FFFFFF'},
      {key: 'doFill', label: 'Fill after tracing', type: 'bool', default: true},
      {key: 'traceDur', label: 'Trace duration', type: 'number', default: 1.8, min: 0.05, max: 30, step: 0.05},
    ],
    bounds: p => {
      const b = pathBBox(str(p, 'd'));
      const s = num(p, 'size') / b.h;
      return {w: b.w * s, h: num(p, 'size')};
    },
    draw(ctx, p, f) {
      const d = str(p, 'd');
      const b = pathBBox(d);
      const s = num(p, 'size') / b.h;
      ctx.scale(s, s);
      ctx.translate(-b.x - b.w / 2, -b.y - b.h / 2);
      let path: Path2D;
      try {
        path = new Path2D(d);
      } catch {
        return;
      }
      const len = pathLength(d);
      const k = ease('easeInOut', range(f.t, 0, num(p, 'traceDur')));
      const fk = bool(p, 'doFill') ? ease('apple', range(f.t, num(p, 'traceDur') * 0.8, num(p, 'traceDur') + 0.6)) : 0;
      const out = ease('easeIn', range(f.t, f.dur - 0.5, f.dur));
      ctx.globalAlpha *= 1 - out;
      if (fk > 0) {
        ctx.fillStyle = rgba(str(p, 'fill'), fk);
        ctx.fill(path);
      }
      ctx.strokeStyle = str(p, 'stroke');
      ctx.lineWidth = num(p, 'strokeW') / Math.max(0.0001, s) * 3;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.globalAlpha *= 1 - fk * 0.7;
      trimStroke(ctx, path, len, 0, k);
    },
  },
  {
    id: 'line-circuit',
    name: 'Circuit pathways',
    category: 'Lines & Vectors',
    description: 'Procedural circuit traces route out from the centre and draw on, with glowing pulses running along them.',
    techniques: '#10 Circuit pathways · #63 Procedural animation · #72 HUD graphics',
    kind: 'graphic',
    duration: 5,
    params: [
      {key: 'count', label: 'Traces', type: 'number', default: 28, min: 1, max: 200, step: 1},
      {key: 'w', label: 'Width', type: 'number', default: 1400, min: 40, max: 8000, step: 1},
      {key: 'h', label: 'Height', type: 'number', default: 800, min: 40, max: 8000, step: 1},
      {key: 'core', label: 'Core size', type: 'number', default: 200, min: 0, max: 2000, step: 1},
      {key: 'color', label: 'Trace colour', type: 'color', default: '#30D158'},
      {key: 'pulse', label: 'Pulse colour', type: 'color', default: '#FFFFFF'},
    ],
    bounds: p => ({w: num(p, 'w'), h: num(p, 'h')}),
    draw(ctx, p, f) {
      const r = rng(f.seed);
      const W = num(p, 'w'), H = num(p, 'h'), C = num(p, 'core');
      const k = ease('easeOut', range(f.t, 0, 2.2));
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < num(p, 'count'); i++) {
        const side = Math.floor(r() * 4);
        const off = (r() - 0.5) * C * 0.9;
        const pts: [number, number][] = [];
        let x = side === 0 ? -C / 2 : side === 1 ? C / 2 : off;
        let y = side === 2 ? -C / 2 : side === 3 ? C / 2 : off;
        pts.push([x, y]);
        const dir = side === 0 ? [-1, 0] : side === 1 ? [1, 0] : side === 2 ? [0, -1] : [0, 1];
        const segs = 2 + Math.floor(r() * 3);
        for (let s = 0; s < segs; s++) {
          const L = (s % 2 === 0 ? (r() * 0.25 + 0.08) : r() * 0.12) * Math.max(W, H);
          if (s % 2 === 0) {
            x += dir[0] * L;
            y += dir[1] * L;
          } else {
            const diag = (r() > 0.5 ? 1 : -1) * L;
            x += dir[0] * L * 0.7 + (dir[0] === 0 ? diag : 0);
            y += dir[1] * L * 0.7 + (dir[1] === 0 ? diag : 0);
          }
          x = Math.max(-W / 2, Math.min(W / 2, x));
          y = Math.max(-H / 2, Math.min(H / 2, y));
          pts.push([x, y]);
        }
        const path = new Path2D();
        let len = 0;
        pts.forEach(([px, py], j) => {
          if (j) {
            path.lineTo(px, py);
            len += Math.hypot(px - pts[j - 1][0], py - pts[j - 1][1]);
          } else path.moveTo(px, py);
        });
        const delay = r() * 0.5;
        const kk = clamp01((k - delay) / (1 - delay));
        ctx.strokeStyle = rgba(str(p, 'color'), 0.55);
        trimStroke(ctx, path, len, 0, kk);
        if (kk >= 1) {
          const end = pts[pts.length - 1];
          ctx.fillStyle = str(p, 'color');
          ctx.beginPath();
          ctx.arc(end[0], end[1], 4, 0, Math.PI * 2);
          ctx.fill();
          const pp = (f.t * (0.3 + r() * 0.4) + r()) % 1;
          ctx.strokeStyle = str(p, 'pulse');
          ctx.lineWidth = 3;
          trimStroke(ctx, path, len, pp, Math.min(1, pp + 0.08));
          ctx.lineWidth = 2;
        }
      }
      if (C > 0) {
        ctx.strokeStyle = str(p, 'color');
        ctx.lineWidth = 3;
        ctx.globalAlpha *= ease('apple', range(f.t, 0, 0.6));
        ctx.beginPath();
        ctx.roundRect(-C / 2, -C / 2, C, C, C * 0.12);
        ctx.stroke();
      }
    },
  },
  {
    id: 'line-orbits',
    name: 'Circular line orbits',
    category: 'Lines & Vectors',
    description: 'Concentric arcs sweep and orbit at different speeds — elegant circular line animation for logos or loaders.',
    techniques: '#10 Circular line animations · #69 Seamless loops',
    kind: 'graphic',
    duration: 5,
    params: [
      {key: 'rings', label: 'Rings', type: 'number', default: 5, min: 1, max: 40, step: 1},
      {key: 'size', label: 'Outer diameter', type: 'number', default: 520, min: 4, max: 6000, step: 1},
      {key: 'color', label: 'Colour', type: 'color', default: '#FFFFFF'},
      {key: 'stroke', label: 'Stroke width', type: 'number', default: 3, min: 0.25, max: 60, step: 0.25},
      {key: 'speed', label: 'Speed', type: 'number', default: 1, min: -10, max: 10, step: 0.05},
    ],
    bounds: p => ({w: num(p, 'size') + 20, h: num(p, 'size') + 20}),
    draw(ctx, p, f) {
      const n = num(p, 'rings');
      const R = num(p, 'size') / 2;
      ctx.strokeStyle = str(p, 'color');
      ctx.lineWidth = num(p, 'stroke');
      ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const r = R * (1 - i / (n + 1));
        const k = ease('expoOut', range(f.t, i * 0.08, i * 0.08 + 1.2));
        const span = (0.25 + 0.5 * ((i * 37) % 10) / 10) * Math.PI * 2 * k;
        const a0 = f.t * num(p, 'speed') * (i % 2 ? -1 : 1) * (0.4 + i * 0.15) + i;
        ctx.globalAlpha = 0.35 + 0.65 * (1 - i / n);
        ctx.beginPath();
        ctx.arc(0, 0, r, a0, a0 + span);
        ctx.stroke();
      }
    },
  },
  {
    id: 'line-hud',
    name: 'HUD overlay',
    category: 'Lines & Vectors',
    description: 'Futuristic heads-up display: rotating tick rings, crosshair brackets and live readouts.',
    techniques: '#72 HUD graphics · #10 Technical annotations',
    kind: 'graphic',
    duration: 6,
    params: [
      {key: 'size', label: 'Size', type: 'number', default: 520, min: 10, max: 6000, step: 1},
      {key: 'color', label: 'Colour', type: 'color', default: '#64D2FF'},
      {key: 'label', label: 'Readout label', type: 'text', default: 'TARGET LOCK'},
      {key: 'readout', label: 'Show numbers', type: 'bool', default: true},
    ],
    bounds: p => ({w: num(p, 'size') * 1.6, h: num(p, 'size') * 1.2}),
    draw(ctx, p, f) {
      const R = num(p, 'size') / 2;
      const c = str(p, 'color');
      const k = ease('expoOut', range(f.t, 0, 1));
      ctx.strokeStyle = c;
      ctx.fillStyle = c;
      ctx.lineWidth = 2;
      ctx.globalAlpha *= k;
      // tick ring
      ctx.save();
      ctx.rotate(f.t * 0.3);
      for (let i = 0; i < 120; i++) {
        const a = (i / 120) * Math.PI * 2;
        const l = i % 10 === 0 ? 18 : 8;
        ctx.globalAlpha = k * (i / 120 < k ? 0.8 : 0);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * R, Math.sin(a) * R);
        ctx.lineTo(Math.cos(a) * (R - l), Math.sin(a) * (R - l));
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = k;
      ctx.save();
      ctx.rotate(-f.t * 0.7);
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, R * 0.78, i * (Math.PI * 2 / 3), i * (Math.PI * 2 / 3) + 1.2 * k);
        ctx.stroke();
      }
      ctx.restore();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.55 * k, 0, Math.PI * 2);
      ctx.setLineDash([6, 10]);
      ctx.stroke();
      ctx.setLineDash([]);
      const b = R * 0.25;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        ctx.beginPath();
        ctx.moveTo(sx * b, sy * b * 0.4);
        ctx.lineTo(sx * b, sy * b);
        ctx.lineTo(sx * b * 0.4, sy * b);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      if (bool(p, 'readout')) {
        ctx.font = `600 ${Math.max(10, R * 0.07)}px ${MONO_STACK}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(str(p, 'label'), R * 1.05, -R * 0.3);
        ctx.globalAlpha = k * 0.7;
        const n1 = (Math.sin(f.t * 1.3) * 50 + 50).toFixed(2);
        const n2 = (f.t * 123.4 % 360).toFixed(1);
        ctx.fillText(`RNG ${n1}m`, R * 1.05, -R * 0.12);
        ctx.fillText(`AZM ${n2}°`, R * 1.05, R * 0.04);
        ctx.textAlign = 'right';
        ctx.fillText(`SYS ${(f.t * 10).toFixed(0).padStart(4, '0')}`, -R * 1.05, R * 0.3);
      }
      void font;
    },
  },
];
