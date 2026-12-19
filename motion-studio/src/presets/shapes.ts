import {clamp01, ease, lerp, range} from '../engine/easing';
import {noise1, rng} from '../engine/random';
import {FONT_OPTIONS, font, mixHex, rgba, rrect, shapePoints} from './helpers';
import {bool, num, str, type Ctx, type PresetDef} from './types';

const SHAPES = [
  {value: 'circle', label: 'Circle'},
  {value: 'square', label: 'Square'},
  {value: 'triangle', label: 'Triangle'},
  {value: 'hexagon', label: 'Hexagon'},
  {value: 'star', label: 'Star'},
  {value: 'heart', label: 'Heart'},
  {value: 'pill', label: 'Pill'},
];

function fillPoly(ctx: Ctx, pts: [number, number][]) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

/** Simple 3D → 2D projection helpers for wireframe forms. */
function rot3(x: number, y: number, z: number, ax: number, ay: number): [number, number, number] {
  const cy = Math.cos(ay), sy = Math.sin(ay);
  const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
  const cx = Math.cos(ax), sx = Math.sin(ax);
  return [x1, y * cx - z1 * sx, y * sx + z1 * cx];
}
const proj = (p: [number, number, number], fov = 3): [number, number, number] => {
  const s = fov / (fov + p[2]);
  return [p[0] * s, p[1] * s, s];
};

export const shapes: PresetDef[] = [
  {
    id: 'shape-morph',
    name: 'Shape morph',
    category: 'Morph & Shapes',
    description: 'One shape seamlessly turns into another (circle → star → heart…) with a spring, filled with a gradient.',
    techniques: '#5 Morphing transitions · #18 Shape-to-shape match',
    kind: 'graphic',
    duration: 4,
    params: [
      {key: 'from', label: 'From', type: 'select', default: 'circle', options: SHAPES},
      {key: 'to', label: 'To', type: 'select', default: 'star', options: SHAPES},
      {key: 'size', label: 'Size', type: 'number', default: 220, min: 4, max: 3000, step: 1},
      {key: 'c1', label: 'Colour A', type: 'color', default: '#FF375F'},
      {key: 'c2', label: 'Colour B', type: 'color', default: '#FF9F0A'},
      {key: 'morphAt', label: 'Morph at (s)', type: 'number', default: 1.2, min: 0, max: 60, step: 0.05},
      {key: 'morphDur', label: 'Morph duration', type: 'number', default: 0.9, min: 0.05, max: 10, step: 0.05},
      {key: 'spin', label: 'Spin while morphing', type: 'bool', default: true},
    ],
    bounds: p => ({w: num(p, 'size') * 2.4, h: num(p, 'size') * 2.2}),
    draw(ctx, p, f) {
      const r = num(p, 'size');
      const k = ease('spring', range(f.t, num(p, 'morphAt'), num(p, 'morphAt') + num(p, 'morphDur')));
      const a = shapePoints(str(p, 'from'), 180, r), b = shapePoints(str(p, 'to'), 180, r);
      const pts = a.map(([x, y], i) => [lerp(x, b[i][0], k), lerp(y, b[i][1], k)] as [number, number]);
      if (bool(p, 'spin')) ctx.rotate(Math.sin(clamp01(k) * Math.PI) * 0.4);
      fillPoly(ctx, pts);
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, str(p, 'c1'));
      g.addColorStop(1, str(p, 'c2'));
      ctx.fillStyle = g;
      ctx.fill();
    },
  },
  {
    id: 'shape-button-morph',
    name: 'Circle → button',
    category: 'Morph & Shapes',
    description: 'A dot grows and stretches into a labelled button — the classic morphing call to action.',
    techniques: '#5 Circle morphing into a button · #37 Animated buttons',
    kind: 'graphic',
    duration: 3.5,
    params: [
      {key: 'label', label: 'Label', type: 'text', default: 'Buy'},
      {key: 'w', label: 'Button width', type: 'number', default: 360, min: 10, max: 4000, step: 1},
      {key: 'h', label: 'Button height', type: 'number', default: 110, min: 10, max: 2000, step: 1},
      {key: 'color', label: 'Colour', type: 'color', default: '#0071E3'},
      {key: 'textColor', label: 'Text colour', type: 'color', default: '#FFFFFF'},
      {key: 'font', label: 'Font', type: 'select', default: 'sans', options: FONT_OPTIONS},
    ],
    bounds: p => ({w: num(p, 'w'), h: num(p, 'h')}),
    draw(ctx, p, f) {
      const W = num(p, 'w'), H = num(p, 'h');
      const k1 = ease('spring', range(f.t, 0, 0.6));
      const k2 = ease('spring', range(f.t, 0.45, 1.3));
      const out = ease('expoInOut', range(f.t, f.dur - 0.6, f.dur));
      const d = H * k1 * (1 - out);
      const w = lerp(d, W, k2 * (1 - out));
      rrect(ctx, 0, 0, Math.max(d, w), d, d / 2);
      ctx.fillStyle = str(p, 'color');
      ctx.fill();
      ctx.globalAlpha *= clamp01((k2 - 0.6) * 3) * (1 - out);
      ctx.fillStyle = str(p, 'textColor');
      ctx.font = font(H * 0.38, 600, str(p, 'font'));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(str(p, 'label'), 0, H * 0.02);
    },
  },
  {
    id: 'shape-icon-morph',
    name: 'Icon morph',
    category: 'Morph & Shapes',
    description: 'Line icons animate between states: play ↔ pause, menu ↔ close, plus ↔ check, arrow ↔ check.',
    techniques: '#43 Icon morphing',
    kind: 'graphic',
    duration: 3,
    params: [
      {key: 'pair', label: 'Icons', type: 'select', default: 'menu', options: [
        {value: 'menu', label: 'Menu ↔ Close'},
        {value: 'play', label: 'Play ↔ Pause'},
        {value: 'plus', label: 'Plus ↔ Check'},
        {value: 'arrow', label: 'Arrow ↔ Check'},
      ]},
      {key: 'size', label: 'Size', type: 'number', default: 160, min: 4, max: 2000, step: 1},
      {key: 'color', label: 'Colour', type: 'color', default: '#FFFFFF'},
      {key: 'stroke', label: 'Stroke width', type: 'number', default: 14, min: 1, max: 200, step: 0.5},
      {key: 'morphAt', label: 'Morph at (s)', type: 'number', default: 1, min: 0, max: 60, step: 0.05},
      {key: 'circle', label: 'Circle background', type: 'bool', default: true},
      {key: 'circleColor', label: 'Circle colour', type: 'color', default: '#0A84FF', showIf: {key: 'circle', equals: [true]}},
    ],
    bounds: p => ({w: num(p, 'size') * 1.6, h: num(p, 'size') * 1.6}),
    draw(ctx, p, f) {
      const s = num(p, 'size') / 2;
      const k = ease('spring', range(f.t, num(p, 'morphAt'), num(p, 'morphAt') + 0.7));
      if (bool(p, 'circle')) {
        ctx.fillStyle = str(p, 'circleColor');
        ctx.beginPath();
        ctx.arc(0, 0, s * 1.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = str(p, 'color');
      ctx.fillStyle = str(p, 'color');
      ctx.lineWidth = num(p, 'stroke');
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const L = (a: number[], b: number[]) => {
        const seg = a.map((v, i) => lerp(v, b[i], k) * s);
        ctx.beginPath();
        ctx.moveTo(seg[0], seg[1]);
        ctx.lineTo(seg[2], seg[3]);
        ctx.stroke();
      };
      const pair = str(p, 'pair');
      if (pair === 'menu') {
        L([-1, -0.6, 1, -0.6], [-0.75, -0.75, 0.75, 0.75]);
        ctx.globalAlpha *= 1 - clamp01(k * 2);
        L([-1, 0, 1, 0], [0, 0, 0, 0]);
        ctx.globalAlpha = 1;
        L([-1, 0.6, 1, 0.6], [-0.75, 0.75, 0.75, -0.75]);
      } else if (pair === 'plus') {
        L([0, -0.9, 0, 0.9], [-0.25, 0.65, 0.85, -0.55]);
        L([-0.9, 0, 0.9, 0], [-0.8, 0.05, -0.25, 0.65]);
      } else if (pair === 'arrow') {
        L([-0.9, 0, 0.9, 0], [-0.8, 0.05, -0.25, 0.6]);
        L([0.3, -0.6, 0.9, 0], [-0.25, 0.6, 0.85, -0.55]);
        L([0.3, 0.6, 0.9, 0], [-0.25, 0.6, 0.85, -0.55]);
      } else {
        // Play triangle splits into two pause bars.
        const tri = [[-0.55, -0.9], [0.95, 0], [-0.55, 0.9]];
        const left = [[-0.7, -0.85], [-0.2, -0.85], [-0.2, 0.85], [-0.7, 0.85]];
        const right = [[0.2, -0.85], [0.7, -0.85], [0.7, 0.85], [0.2, 0.85]];
        const mid = [-0.55, 0, 0.95, 0];
        const poly = (pts: number[][]) => {
          ctx.beginPath();
          pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)));
          ctx.closePath();
          ctx.fill();
        };
        // Left half of triangle → left bar; right half → right bar.
        const triL = [tri[0], [lerp(tri[0][0], tri[1][0], 0.5), lerp(tri[0][1], tri[1][1], 0.5)], [lerp(tri[2][0], tri[1][0], 0.5), lerp(tri[2][1], tri[1][1], 0.5)], tri[2]];
        const triR = [[mid[0] + 0.75, -0.45], tri[1], tri[1], [mid[0] + 0.75, 0.45]];
        poly(triL.map((pt, i) => [lerp(pt[0], left[i][0], k), lerp(pt[1], left[i][1], k)]));
        poly(triR.map((pt, i) => [lerp(pt[0], right[i][0], k), lerp(pt[1], right[i][1], k)]));
      }
    },
  },
  {
    id: 'shape-repeat',
    name: 'Shape repetition',
    category: 'Morph & Shapes',
    description: 'Repeated rings or polygons rotate with offset timing to build hypnotic procedural patterns.',
    techniques: '#77 Shape repetition · #63 Procedural animation',
    kind: 'graphic',
    duration: 6,
    params: [
      {key: 'shape', label: 'Shape', type: 'select', default: 'square', options: SHAPES.slice(0, 5)},
      {key: 'count', label: 'Copies', type: 'number', default: 18, min: 1, max: 120, step: 1},
      {key: 'size', label: 'Outer size', type: 'number', default: 420, min: 4, max: 4000, step: 1},
      {key: 'twist', label: 'Twist', type: 'number', default: 0.6, min: -6, max: 6, step: 0.05},
      {key: 'speed', label: 'Speed', type: 'number', default: 0.5, min: -5, max: 5, step: 0.05},
      {key: 'c1', label: 'Colour outer', type: 'color', default: '#2997FF'},
      {key: 'c2', label: 'Colour inner', type: 'color', default: '#BF5AF2'},
      {key: 'stroke', label: 'Stroke width', type: 'number', default: 3, min: 0.5, max: 60, step: 0.5},
    ],
    bounds: p => ({w: num(p, 'size') * 2.2, h: num(p, 'size') * 2.2}),
    draw(ctx, p, f) {
      const n = num(p, 'count');
      const R = num(p, 'size');
      const intro = ease('expoOut', range(f.t, 0, 1.2));
      ctx.lineWidth = num(p, 'stroke');
      ctx.lineJoin = 'round';
      for (let i = 0; i < n; i++) {
        const t = i / Math.max(1, n - 1);
        const r = R * lerp(1, 0.08, t) * clamp01(intro * 1.2 - t * 0.2);
        if (r <= 0) continue;
        ctx.save();
        ctx.rotate(t * num(p, 'twist') * Math.PI + f.t * num(p, 'speed') * (1 + t));
        ctx.strokeStyle = mixHex(str(p, 'c1'), str(p, 'c2'), t);
        fillPoly(ctx, shapePoints(str(p, 'shape'), 120, r));
        ctx.stroke();
        ctx.restore();
      }
    },
  },
  {
    id: 'shape-blob',
    name: 'Morphing gradient blob',
    category: 'Morph & Shapes',
    description: 'An organic gradient blob that continuously reshapes itself — great behind product shots or titles.',
    techniques: '#75 Morphing gradients · #47 Gradient orbs',
    kind: 'graphic',
    duration: 8,
    params: [
      {key: 'size', label: 'Size', type: 'number', default: 360, min: 4, max: 4000, step: 1},
      {key: 'c1', label: 'Colour A', type: 'color', default: '#FF2D55'},
      {key: 'c2', label: 'Colour B', type: 'color', default: '#5856D6'},
      {key: 'wobble', label: 'Wobble', type: 'number', default: 0.22, min: 0, max: 1, step: 0.01},
      {key: 'speed', label: 'Speed', type: 'number', default: 0.6, min: 0, max: 5, step: 0.05},
      {key: 'softness', label: 'Edge softness', type: 'number', default: 0, min: 0, max: 200, step: 1},
    ],
    bounds: p => ({w: num(p, 'size') * 2.6, h: num(p, 'size') * 2.6}),
    draw(ctx, p, f) {
      const R = num(p, 'size');
      const n = 96;
      const pts: [number, number][] = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const w = noise1(Math.cos(a) * 1.5 + f.t * num(p, 'speed'), f.seed) + noise1(Math.sin(a) * 1.5 - f.t * num(p, 'speed') * 0.7, f.seed + 3);
        const r = R * (1 + w * num(p, 'wobble'));
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      if (num(p, 'softness') > 0) ctx.filter = `blur(${(num(p, 'softness') * f.rs * f.layerScale).toFixed(1)}px)`;
      ctx.beginPath();
      // Smooth closed curve through points (midpoint quadratic).
      for (let i = 0; i <= n; i++) {
        const a = pts[i % n], b = pts[(i + 1) % n];
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        if (i === 0) ctx.moveTo(mx, my);
        else ctx.quadraticCurveTo(a[0], a[1], mx, my);
      }
      ctx.closePath();
      const ang = f.t * 0.5;
      const g = ctx.createLinearGradient(Math.cos(ang) * -R, Math.sin(ang) * -R, Math.cos(ang) * R, Math.sin(ang) * R);
      g.addColorStop(0, str(p, 'c1'));
      g.addColorStop(1, str(p, 'c2'));
      ctx.fillStyle = g;
      ctx.fill();
    },
  },
  {
    id: 'shape-iso',
    name: 'Isometric blocks',
    category: 'Morph & Shapes',
    description: 'A grid of isometric cubes rises in a wave and settles — isometric infographic style.',
    techniques: '#71 Isometric animation · #74 Infographic animation',
    kind: 'graphic',
    duration: 5,
    params: [
      {key: 'grid', label: 'Grid size', type: 'number', default: 5, min: 1, max: 16, step: 1},
      {key: 'cube', label: 'Cube size', type: 'number', default: 60, min: 4, max: 600, step: 1},
      {key: 'top', label: 'Top colour', type: 'color', default: '#64D2FF'},
      {key: 'left', label: 'Left colour', type: 'color', default: '#0A84FF'},
      {key: 'right', label: 'Right colour', type: 'color', default: '#0040A8'},
      {key: 'height', label: 'Max height', type: 'number', default: 2.5, min: 0.1, max: 10, step: 0.1},
    ],
    bounds: p => ({w: num(p, 'grid') * num(p, 'cube') * 2, h: num(p, 'grid') * num(p, 'cube') * 1.4 + num(p, 'cube') * num(p, 'height') * 1.5}),
    draw(ctx, p, f) {
      const n = num(p, 'grid'), s = num(p, 'cube');
      const hx = s * 0.866, hy = s * 0.5;
      ctx.translate(0, -n * hy + num(p, 'cube') * num(p, 'height') * 0.6);
      for (let gy = 0; gy < n; gy++)
        for (let gx = 0; gx < n; gx++) {
          const d = gx + gy;
          const k = ease('backOut', range(f.t, d * 0.08, d * 0.08 + 0.8));
          const live = 0.5 + 0.5 * Math.sin(f.t * 1.5 + d * 0.6);
          const h = s * (0.3 + num(p, 'height') * live * 0.6) * k;
          const cx = (gx - gy) * hx, cy = (gx + gy) * hy;
          ctx.globalAlpha = clamp01(k * 2);
          // left face
          ctx.fillStyle = str(p, 'left');
          ctx.beginPath();
          ctx.moveTo(cx - hx, cy);
          ctx.lineTo(cx, cy + hy);
          ctx.lineTo(cx, cy + hy - h);
          ctx.lineTo(cx - hx, cy - h);
          ctx.fill();
          ctx.fillStyle = str(p, 'right');
          ctx.beginPath();
          ctx.moveTo(cx + hx, cy);
          ctx.lineTo(cx, cy + hy);
          ctx.lineTo(cx, cy + hy - h);
          ctx.lineTo(cx + hx, cy - h);
          ctx.fill();
          ctx.fillStyle = str(p, 'top');
          ctx.beginPath();
          ctx.moveTo(cx, cy - hy - h);
          ctx.lineTo(cx + hx, cy - h);
          ctx.lineTo(cx, cy + hy - h);
          ctx.lineTo(cx - hx, cy - h);
          ctx.fill();
        }
    },
  },
  {
    id: 'shape-wire',
    name: 'Wireframe 3D form',
    category: 'Morph & Shapes',
    description: 'A rotating wireframe sphere, torus or cube projected in 3D — abstract form / wireframe style.',
    techniques: '#73 Wireframe animation · #78 Abstract 3D forms · #62 Camera orbit · #69 Seamless loops',
    kind: 'graphic',
    duration: 8,
    params: [
      {key: 'form', label: 'Form', type: 'select', default: 'sphere', options: [
        {value: 'sphere', label: 'Sphere'},
        {value: 'torus', label: 'Torus'},
        {value: 'cube', label: 'Cube'},
      ]},
      {key: 'size', label: 'Size', type: 'number', default: 300, min: 4, max: 3000, step: 1},
      {key: 'color', label: 'Colour', type: 'color', default: '#64D2FF'},
      {key: 'stroke', label: 'Line width', type: 'number', default: 1.5, min: 0.25, max: 20, step: 0.25},
      {key: 'speed', label: 'Rotation speed', type: 'number', default: 0.4, min: -5, max: 5, step: 0.05},
      {key: 'tilt', label: 'Tilt', type: 'number', default: 0.4, min: -1.6, max: 1.6, step: 0.05},
      {key: 'dots', label: 'Vertex dots', type: 'bool', default: true},
    ],
    bounds: p => ({w: num(p, 'size') * 2.4, h: num(p, 'size') * 2.4}),
    draw(ctx, p, f) {
      const R = num(p, 'size');
      const ay = f.t * num(p, 'speed'), ax = num(p, 'tilt');
      const form = str(p, 'form');
      const rings: [number, number, number][][] = [];
      if (form === 'cube') {
        const v = [-1, 1];
        const c: [number, number, number][] = [];
        for (const x of v) for (const y of v) for (const z of v) c.push([x * 0.7, y * 0.7, z * 0.7]);
        const edges = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
        for (const [a, b] of edges) rings.push([c[a], c[b]]);
      } else {
        const U = 18, V = 12;
        for (let j = 0; j <= V; j++) {
          const ring: [number, number, number][] = [];
          for (let i = 0; i <= U * 2; i++) {
            const u = (i / (U * 2)) * Math.PI * 2, v = (j / V) * (form === 'torus' ? Math.PI * 2 : Math.PI);
            ring.push(form === 'torus'
              ? [(0.7 + 0.3 * Math.cos(v)) * Math.cos(u), 0.3 * Math.sin(v), (0.7 + 0.3 * Math.cos(v)) * Math.sin(u)]
              : [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)]);
          }
          rings.push(ring);
        }
        for (let i = 0; i < U; i++) {
          const ring: [number, number, number][] = [];
          for (let j = 0; j <= V * 2; j++) {
            const u = (i / U) * Math.PI * 2, v = (j / (V * 2)) * Math.PI * 2;
            ring.push(form === 'torus'
              ? [(0.7 + 0.3 * Math.cos(v)) * Math.cos(u), 0.3 * Math.sin(v), (0.7 + 0.3 * Math.cos(v)) * Math.sin(u)]
              : [Math.sin(v / 2) * Math.cos(u), Math.cos(v / 2), Math.sin(v / 2) * Math.sin(u)]);
          }
          rings.push(ring);
        }
      }
      const intro = ease('expoOut', range(f.t, 0, 1.5));
      ctx.strokeStyle = str(p, 'color');
      ctx.fillStyle = str(p, 'color');
      ctx.lineWidth = num(p, 'stroke');
      for (const ring of rings) {
        const pts = ring.map(q => proj(rot3(q[0], q[1], q[2], ax, ay)));
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          ctx.globalAlpha = clamp01((a[2] + b[2] - 1.3) * 1.4) * intro;
          ctx.beginPath();
          ctx.moveTo(a[0] * R * intro, a[1] * R * intro);
          ctx.lineTo(b[0] * R * intro, b[1] * R * intro);
          ctx.stroke();
        }
        if (bool(p, 'dots'))
          for (const a of pts) {
            ctx.globalAlpha = clamp01((a[2] - 0.65) * 3) * intro;
            ctx.beginPath();
            ctx.arc(a[0] * R * intro, a[1] * R * intro, num(p, 'stroke') * 1.4, 0, Math.PI * 2);
            ctx.fill();
          }
      }
    },
  },
  {
    id: 'shape-exploded',
    name: 'Exploded view',
    category: 'Morph & Shapes',
    description: 'Stacked component plates separate into an exploded view with leader-line labels, then reassemble (2.5D).',
    techniques: '#9 Exploded-view animations · #61 3D object assembly · #72 Technical labels',
    kind: 'graphic',
    duration: 6,
    params: [
      {key: 'labels', label: 'Layers, top → bottom (comma separated)', type: 'text', default: 'Display, Camera system, Logic board, Battery, Enclosure'},
      {key: 'w', label: 'Plate width', type: 'number', default: 420, min: 10, max: 3000, step: 1},
      {key: 'gap', label: 'Explode distance', type: 'number', default: 120, min: 0, max: 1000, step: 1},
      {key: 'c1', label: 'Top colour', type: 'color', default: '#8E8E93'},
      {key: 'c2', label: 'Bottom colour', type: 'color', default: '#2C2C2E'},
      {key: 'labelColor', label: 'Label colour', type: 'color', default: '#FFFFFF'},
      {key: 'reassemble', label: 'Reassemble at end', type: 'bool', default: true},
    ],
    bounds: p => {
      const n = str(p, 'labels').split(',').length;
      return {w: num(p, 'w') * 2.8, h: num(p, 'w') * 0.6 + n * num(p, 'gap')};
    },
    draw(ctx, p, f) {
      const labels = str(p, 'labels').split(',').map(s => s.trim()).filter(Boolean);
      const n = labels.length;
      const w = num(p, 'w');
      const ex = ease('expoInOut', range(f.t, 0.4, 1.8)) * (bool(p, 'reassemble') ? 1 - ease('expoInOut', range(f.t, f.dur - 1.6, f.dur - 0.3)) : 1);
      const hx = w * 0.5, hy = w * 0.28;
      for (let i = n - 1; i >= 0; i--) {
        const y = (i - (n - 1) / 2) * num(p, 'gap') * ex;
        const thick = 10;
        const col = mixHex(str(p, 'c1'), str(p, 'c2'), n > 1 ? i / (n - 1) : 0);
        ctx.save();
        ctx.translate(0, y);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.moveTo(-hx, thick);
        ctx.lineTo(0, hy + thick);
        ctx.lineTo(hx, thick);
        ctx.lineTo(hx, 0);
        ctx.lineTo(0, hy);
        ctx.lineTo(-hx, 0);
        ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, -hy);
        ctx.lineTo(hx, 0);
        ctx.lineTo(0, hy);
        ctx.lineTo(-hx, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        const lk = clamp01((ex - 0.6) * 2.5);
        if (lk > 0) {
          ctx.globalAlpha *= lk;
          ctx.strokeStyle = str(p, 'labelColor');
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(hx, 0);
          ctx.lineTo(hx + w * 0.3 * lk, 0);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(hx, 0, 4, 0, Math.PI * 2);
          ctx.fillStyle = str(p, 'labelColor');
          ctx.fill();
          ctx.font = font(Math.max(12, w * 0.07), 600);
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(labels[i], hx + w * 0.34, 0);
        }
        ctx.restore();
      }
    },
  },
];

/** Background helpers reused by other modules. */
export function starfield(ctx: Ctx, w: number, h: number, seed: number, t: number, count: number, color: string, depth: boolean) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const z = 0.3 + r() * 0.7;
    const x = ((r() * w + t * (depth ? 20 * z : 0)) % w) - w / 2;
    const y = r() * h - h / 2 - Math.sin(t * 0.3 + i) * 10 * z;
    ctx.fillStyle = rgba(color, (0.25 + 0.75 * z) * (0.6 + 0.4 * Math.sin(t * 2 + i)));
    ctx.beginPath();
    ctx.arc(x, y, z * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}
