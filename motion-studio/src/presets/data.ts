import {clamp01, ease, lerp, range} from '../engine/easing';
import {FONT_OPTIONS, font, rgba, rrect, trimStroke} from './helpers';
import {bool, num, str, type PresetDef} from './types';

const csv = (s: string) => s.split(',').map(x => x.trim()).filter(x => x.length);
const nums = (s: string) => csv(s).map(Number).map(n => (Number.isFinite(n) ? n : 0));

export const data: PresetDef[] = [
  {
    id: 'data-ring',
    name: 'Percentage ring',
    category: 'Data',
    description: 'A ring draws itself to a percentage while the number counts up in the middle.',
    techniques: '#8 Animated percentage rings · #34 Number typography',
    kind: 'graphic',
    duration: 3,
    params: [
      {key: 'value', label: 'Percent', type: 'number', default: 87, min: 0, max: 100, step: 0.1},
      {key: 'size', label: 'Diameter', type: 'number', default: 360, min: 10, max: 4000, step: 1},
      {key: 'thickness', label: 'Thickness', type: 'number', default: 28, min: 1, max: 400, step: 1},
      {key: 'c1', label: 'Colour start', type: 'color', default: '#30D158'},
      {key: 'c2', label: 'Colour end', type: 'color', default: '#64D2FF'},
      {key: 'track', label: 'Track colour', type: 'color', default: '#FFFFFF'},
      {key: 'label', label: 'Caption', type: 'text', default: 'efficiency'},
      {key: 'textColor', label: 'Text colour', type: 'color', default: '#FFFFFF'},
      {key: 'font', label: 'Font', type: 'select', default: 'sans', options: FONT_OPTIONS},
    ],
    bounds: p => ({w: num(p, 'size') + num(p, 'thickness'), h: num(p, 'size') + num(p, 'thickness')}),
    draw(ctx, p, f) {
      const R = num(p, 'size') / 2;
      const k = ease('expoOut', range(f.t, 0.1, Math.min(f.dur - 0.2, 1.8)));
      const v = (num(p, 'value') / 100) * k;
      ctx.lineWidth = num(p, 'thickness');
      ctx.lineCap = 'round';
      ctx.strokeStyle = rgba(str(p, 'track'), 0.12);
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.stroke();
      if (v > 0.001) {
        const g = ctx.createConicGradient(-Math.PI / 2, 0, 0);
        g.addColorStop(0, str(p, 'c1'));
        g.addColorStop(Math.max(0.01, v), str(p, 'c2'));
        g.addColorStop(Math.min(1, v + 0.001), str(p, 'c2'));
        ctx.strokeStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + v * Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = str(p, 'textColor');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font(R * 0.55, 700, str(p, 'font'));
      ctx.fillText(`${Math.round(num(p, 'value') * k)}%`, 0, str(p, 'label') ? -R * 0.08 : 0);
      if (str(p, 'label')) {
        ctx.globalAlpha *= 0.6;
        ctx.font = font(R * 0.15, 500, str(p, 'font'));
        ctx.fillText(str(p, 'label'), 0, R * 0.32);
      }
    },
  },
  {
    id: 'data-bars',
    name: 'Bar chart',
    category: 'Data',
    description: 'Bars grow one after another with values and labels. Edit the comma-separated values and labels.',
    techniques: '#8 Bar charts · #79 Data-driven animation · #74 Infographics',
    kind: 'graphic',
    duration: 4,
    params: [
      {key: 'values', label: 'Values', type: 'text', default: '32, 48, 61, 79, 100'},
      {key: 'labels', label: 'Labels', type: 'text', default: 'M1, M2, M3, M4, M5'},
      {key: 'w', label: 'Width', type: 'number', default: 900, min: 40, max: 6000, step: 1},
      {key: 'h', label: 'Height', type: 'number', default: 480, min: 40, max: 4000, step: 1},
      {key: 'color', label: 'Bar colour', type: 'color', default: '#3A3A3C'},
      {key: 'highlight', label: 'Last bar colour', type: 'color', default: '#2997FF'},
      {key: 'textColor', label: 'Text colour', type: 'color', default: '#FFFFFF'},
      {key: 'horizontal', label: 'Horizontal', type: 'bool', default: false},
      {key: 'showValues', label: 'Show values', type: 'bool', default: true},
    ],
    bounds: p => ({w: num(p, 'w'), h: num(p, 'h')}),
    draw(ctx, p, f) {
      const vals = nums(str(p, 'values'));
      const labels = csv(str(p, 'labels'));
      const W = num(p, 'w'), H = num(p, 'h');
      const max = Math.max(1, ...vals);
      const n = vals.length;
      const horiz = bool(p, 'horizontal');
      const fs = Math.min(W, H) * 0.06;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      vals.forEach((v, i) => {
        const k = ease('expoOut', range(f.t, 0.15 + i * 0.12, 1.2 + i * 0.12));
        const out = ease('easeIn', range(f.t, f.dur - 0.5, f.dur));
        const frac = (v / max) * k * (1 - out);
        ctx.fillStyle = i === n - 1 ? str(p, 'highlight') : str(p, 'color');
        if (!horiz) {
          const slot = W / n, bw = slot * 0.6;
          const x = -W / 2 + slot * (i + 0.5);
          const plotH = H - fs * 3;
          const bh = plotH * frac;
          const base = H / 2 - fs * 1.5;
          rrect(ctx, x, base - bh / 2, bw, bh, Math.min(bw * 0.15, bh / 2));
          ctx.fill();
          ctx.fillStyle = str(p, 'textColor');
          ctx.font = font(fs, 500);
          ctx.globalAlpha = 0.6 * (1 - out);
          ctx.fillText(labels[i] ?? '', x, base + fs);
          if (bool(p, 'showValues')) {
            ctx.globalAlpha = clamp01(k * 2) * (1 - out);
            ctx.font = font(fs * 1.1, 700);
            ctx.fillText(String(Math.round(v * k)), x, base - bh - fs * 0.8);
          }
          ctx.globalAlpha = 1;
        } else {
          const slot = H / n, bh = slot * 0.6;
          const y = -H / 2 + slot * (i + 0.5);
          const labelW = W * 0.18;
          const plotW = W - labelW - fs * 3;
          const bw = plotW * frac;
          const x0 = -W / 2 + labelW;
          rrect(ctx, x0 + bw / 2, y, bw, bh, Math.min(bh * 0.2, bw / 2));
          ctx.fill();
          ctx.fillStyle = str(p, 'textColor');
          ctx.globalAlpha = 0.6 * (1 - out);
          ctx.textAlign = 'right';
          ctx.font = font(fs, 500);
          ctx.fillText(labels[i] ?? '', x0 - fs * 0.5, y);
          if (bool(p, 'showValues')) {
            ctx.globalAlpha = clamp01(k * 2) * (1 - out);
            ctx.textAlign = 'left';
            ctx.font = font(fs * 1.1, 700);
            ctx.fillText(String(Math.round(v * k)), x0 + bw + fs * 0.5, y);
          }
          ctx.globalAlpha = 1;
          ctx.textAlign = 'center';
        }
      });
    },
  },
  {
    id: 'data-line',
    name: 'Line chart',
    category: 'Data',
    description: 'A smooth line draws across the chart (trim-path style), with a glowing head and area fill.',
    techniques: '#8 Line charts · #10 Trim-path animation',
    kind: 'graphic',
    duration: 4,
    params: [
      {key: 'values', label: 'Values', type: 'text', default: '10, 18, 15, 30, 42, 38, 60, 72, 90'},
      {key: 'w', label: 'Width', type: 'number', default: 1000, min: 40, max: 6000, step: 1},
      {key: 'h', label: 'Height', type: 'number', default: 440, min: 40, max: 4000, step: 1},
      {key: 'color', label: 'Line colour', type: 'color', default: '#FF9F0A'},
      {key: 'stroke', label: 'Line width', type: 'number', default: 6, min: 0.5, max: 60, step: 0.5},
      {key: 'area', label: 'Area fill', type: 'bool', default: true},
      {key: 'grid', label: 'Grid lines', type: 'bool', default: true},
    ],
    bounds: p => ({w: num(p, 'w'), h: num(p, 'h')}),
    draw(ctx, p, f) {
      const vals = nums(str(p, 'values'));
      const W = num(p, 'w'), H = num(p, 'h');
      const max = Math.max(...vals), min = Math.min(...vals, 0);
      const pts = vals.map((v, i) => [-W / 2 + (i / Math.max(1, vals.length - 1)) * W, H / 2 - ((v - min) / Math.max(1e-6, max - min)) * H] as [number, number]);
      const k = ease('easeInOut', range(f.t, 0.2, Math.min(f.dur - 0.3, 2.4)));
      if (bool(p, 'grid')) {
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
          const y = -H / 2 + (i / 4) * H;
          ctx.beginPath();
          ctx.moveTo(-W / 2, y);
          ctx.lineTo(-W / 2 + W * ease('expoOut', range(f.t, i * 0.05, 0.8 + i * 0.05)), y);
          ctx.stroke();
        }
      }
      const path = new Path2D();
      pts.forEach(([x, y], i) => {
        if (!i) path.moveTo(x, y);
        else {
          const [px, py] = pts[i - 1];
          const cx = (px + x) / 2;
          path.bezierCurveTo(cx, py, cx, y, x, y);
        }
      });
      let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      len *= 1.08;
      if (bool(p, 'area')) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-W / 2, -H, W * k, H * 2);
        ctx.clip();
        const area = new Path2D(path);
        area.lineTo(W / 2, H / 2);
        area.lineTo(-W / 2, H / 2);
        area.closePath();
        const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
        g.addColorStop(0, rgba(str(p, 'color'), 0.35));
        g.addColorStop(1, rgba(str(p, 'color'), 0));
        ctx.fillStyle = g;
        ctx.fill(area);
        ctx.restore();
      }
      ctx.strokeStyle = str(p, 'color');
      ctx.lineWidth = num(p, 'stroke');
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      trimStroke(ctx, path, len, 0, k);
      // Glowing head
      const idx = k * (pts.length - 1);
      const i0 = Math.floor(idx), i1 = Math.min(pts.length - 1, i0 + 1);
      const hx = lerp(pts[i0][0], pts[i1][0], idx - i0), hy = lerp(pts[i0][1], pts[i1][1], idx - i0);
      if (k > 0 && k < 1) {
        ctx.fillStyle = '#fff';
        ctx.shadowColor = str(p, 'color');
        ctx.shadowBlur = 20 * f.rs * f.layerScale;
        ctx.beginPath();
        ctx.arc(hx, hy, num(p, 'stroke') * 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowColor = 'transparent';
      }
    },
  },
  {
    id: 'data-compare',
    name: 'Performance comparison',
    category: 'Data',
    description: '"Up to 2× faster" style comparison: two labelled bars race to their values with a big multiplier.',
    techniques: '#8 Performance comparisons · #34 Number typography',
    kind: 'graphic',
    duration: 4,
    params: [
      {key: 'headline', label: 'Headline', type: 'text', default: 'Up to 2.4× faster'},
      {key: 'aLabel', label: 'Old label', type: 'text', default: 'Previous generation'},
      {key: 'bLabel', label: 'New label', type: 'text', default: 'New chip'},
      {key: 'a', label: 'Old value', type: 'number', default: 1, min: 0, max: 1000, step: 0.1},
      {key: 'b', label: 'New value', type: 'number', default: 2.4, min: 0, max: 1000, step: 0.1},
      {key: 'w', label: 'Width', type: 'number', default: 1100, min: 40, max: 6000, step: 1},
      {key: 'accent', label: 'Accent', type: 'color', default: '#30D158'},
      {key: 'textColor', label: 'Text colour', type: 'color', default: '#FFFFFF'},
    ],
    bounds: p => ({w: num(p, 'w'), h: num(p, 'w') * 0.42}),
    draw(ctx, p, f) {
      const W = num(p, 'w'), H = W * 0.42;
      const max = Math.max(num(p, 'a'), num(p, 'b'), 1e-6);
      const fs = W * 0.065;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = str(p, 'textColor');
      ctx.font = font(fs, 700);
      ctx.globalAlpha = ease('apple', range(f.t, 0, 0.6));
      ctx.fillText(str(p, 'headline'), -W / 2, -H / 2 + fs);
      const rows = [
        {label: str(p, 'aLabel'), v: num(p, 'a'), c: '#636366', d: 0.4},
        {label: str(p, 'bLabel'), v: num(p, 'b'), c: str(p, 'accent'), d: 0.6},
      ];
      rows.forEach((r, i) => {
        const y = -H / 2 + fs * 2.2 + i * fs * 2.1;
        const k = ease('expoOut', range(f.t, r.d, r.d + 1.4));
        ctx.globalAlpha = clamp01(k * 3) * 0.7;
        ctx.font = font(fs * 0.4, 500);
        ctx.fillText(r.label, -W / 2, y);
        ctx.globalAlpha = 1;
        const bw = (W * 0.85 * r.v) / max * k;
        rrect(ctx, -W / 2 + bw / 2, y + fs * 0.55, bw, fs * 0.5, fs * 0.25);
        ctx.fillStyle = r.c;
        ctx.fill();
        ctx.fillStyle = str(p, 'textColor');
        ctx.font = font(fs * 0.4, 700);
        ctx.fillText(`${(r.v * k).toFixed(1)}×`, -W / 2 + bw + fs * 0.25, y + fs * 0.68);
      });
    },
  },
  {
    id: 'data-callout',
    name: 'Spec callout',
    category: 'Data',
    description: 'A dot pings, a leader line draws out and the spec label types on — point it at any detail in your shot.',
    techniques: '#8 Specification callouts · #10 Technical annotations · #72 HUD',
    kind: 'graphic',
    duration: 4,
    params: [
      {key: 'title', label: 'Title', type: 'text', default: '48MP Main'},
      {key: 'subtitle', label: 'Detail', type: 'text', default: 'ƒ/1.78 aperture'},
      {key: 'dx', label: 'Line length X', type: 'number', default: 260, min: -4000, max: 4000, step: 1},
      {key: 'dy', label: 'Line length Y', type: 'number', default: -140, min: -4000, max: 4000, step: 1},
      {key: 'size', label: 'Text size', type: 'number', default: 44, min: 4, max: 400, step: 1},
      {key: 'color', label: 'Colour', type: 'color', default: '#FFFFFF'},
      {key: 'accent', label: 'Dot colour', type: 'color', default: '#FF9F0A'},
    ],
    bounds: p => ({w: Math.abs(num(p, 'dx')) * 2 + num(p, 'size') * 10, h: Math.abs(num(p, 'dy')) * 2 + num(p, 'size') * 3}),
    draw(ctx, p, f) {
      const dx = num(p, 'dx'), dy = num(p, 'dy'), s = num(p, 'size');
      const out = 1 - ease('easeIn', range(f.t, f.dur - 0.4, f.dur));
      ctx.globalAlpha *= out;
      const ping = (f.t % 1.6) / 1.6;
      ctx.strokeStyle = str(p, 'accent');
      ctx.lineWidth = 2;
      ctx.globalAlpha = out * (1 - ping);
      ctx.beginPath();
      ctx.arc(0, 0, 8 + ping * s * 0.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = out;
      ctx.fillStyle = str(p, 'accent');
      ctx.beginPath();
      ctx.arc(0, 0, 8 * ease('backOut', range(f.t, 0, 0.4)), 0, Math.PI * 2);
      ctx.fill();
      const k = ease('expoOut', range(f.t, 0.2, 1));
      const elbow = [dx * 0.4, dy];
      const path = new Path2D(`M0 0 L${elbow[0]} ${elbow[1]} L${dx} ${dy}`);
      const len = Math.hypot(elbow[0], elbow[1]) + Math.abs(dx - elbow[0]);
      ctx.strokeStyle = str(p, 'color');
      ctx.lineWidth = 2;
      trimStroke(ctx, path, len, 0, k);
      const right = dx >= 0;
      const chars = Math.floor(str(p, 'title').length * range(f.t, 0.8, 1.5));
      ctx.fillStyle = str(p, 'color');
      ctx.textAlign = right ? 'left' : 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.font = font(s, 700);
      ctx.fillText(str(p, 'title').slice(0, chars), dx + (right ? 14 : -14), dy - s * 0.1);
      ctx.globalAlpha = out * 0.7 * range(f.t, 1.2, 1.8);
      ctx.font = font(s * 0.6, 500);
      ctx.fillText(str(p, 'subtitle'), dx + (right ? 14 : -14), dy + s * 0.75);
    },
  },
];
