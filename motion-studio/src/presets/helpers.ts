import {CODE, CONDENSED, EDITORIAL, EXTENDED} from './fonts';
import type {Ctx} from './types';

export const FONT_STACK =
  '"SF Pro Display", -apple-system, BlinkMacSystemFont, system-ui, "Inter", "Helvetica Neue", Helvetica, Arial, sans-serif';
export const MONO_STACK = '"SF Mono", ui-monospace, Menlo, Consolas, monospace';

export const FONT_OPTIONS = [
  {value: 'sans', label: 'SF Pro / System sans'},
  {value: 'serif', label: 'New York / Serif'},
  {value: 'mono', label: 'SF Mono / Mono'},
  {value: 'rounded', label: 'SF Pro Rounded'},
  {value: 'editorial', label: 'Editorial serif (Instrument Serif)'},
  {value: 'condensed', label: 'Condensed caps (Anton)'},
  {value: 'extended', label: 'Extended (Archivo Expanded)'},
  {value: 'code', label: 'Code mono (JetBrains Mono)'},
];

export function fontFamily(name: string) {
  switch (name) {
    case 'serif':
      return '"New York", "Iowan Old Style", Georgia, "Times New Roman", serif';
    case 'mono':
      return MONO_STACK;
    case 'rounded':
      return '"SF Pro Rounded", ui-rounded, "Nunito", ' + FONT_STACK;
    case 'editorial':
      return EDITORIAL;
    case 'condensed':
      return CONDENSED;
    case 'extended':
      return EXTENDED;
    case 'code':
      return CODE;
    default:
      return FONT_STACK;
  }
}

export const font = (size: number, weight: number | string = 600, family = 'sans') =>
  family === 'extended' ? `${weight} expanded ${size}px ${EXTENDED}` : `${weight} ${size}px ${fontFamily(family)}`;

let measureCtx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null = null;
function mctx() {
  if (!measureCtx) {
    measureCtx = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(4, 4).getContext('2d')! : document.createElement('canvas').getContext('2d')!;
  }
  return measureCtx;
}

/** Width of a string in the given font, including extra letter spacing (tracking, px). */
export function measure(text: string, f: string, tracking = 0) {
  const c = mctx();
  c.font = f;
  return c.measureText(text).width + Math.max(0, text.length - 1) * tracking;
}

export function setTracking(ctx: Ctx, px: number) {
  (ctx as unknown as {letterSpacing: string}).letterSpacing = `${px}px`;
}

/** Rounded-rectangle path centred on (cx, cy). */
export function rrect(ctx: Ctx, cx: number, cy: number, w: number, h: number, r: number) {
  const x = cx - w / 2, y = cy - h / 2;
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w), Math.max(0, h), rad);
}

export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return [255, 255, 255];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgba(hex: string, a: number) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a))})`;
}

export function mixHex(a: string, b: string, t: number) {
  const x = hexToRgb(a), y = hexToRgb(b);
  const c = x.map((v, i) => Math.round(v + (y[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Splits text into lines on explicit newlines. */
export const lines = (text: string) => text.split(/\\n|\n/);

/** Points evenly spaced around a shape's outline, for morphing between shapes. */
export function shapePoints(shape: string, n: number, r: number): [number, number][] {
  const pts: [number, number][] = [];
  const poly = (sides: number, rot = -Math.PI / 2, inner = 0) => {
    const verts: [number, number][] = [];
    const count = inner ? sides * 2 : sides;
    for (let i = 0; i < count; i++) {
      const a = rot + (i / count) * Math.PI * 2;
      const rr = inner && i % 2 ? r * inner : r;
      verts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    return sampleClosed(verts, n);
  };
  switch (shape) {
    case 'square':
      return sampleClosed([[-r, -r], [r, -r], [r, r], [-r, r]], n, 0.25);
    case 'triangle':
      return poly(3);
    case 'hexagon':
      return poly(6);
    case 'star':
      return poly(5, -Math.PI / 2, 0.45);
    case 'pill':
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(a), y = Math.sin(a);
        pts.push([Math.sign(x) * Math.min(Math.abs(x) * r * 2.2, r * 1.6) + x * r * 0.6, y * r * 0.55]);
      }
      return pts;
    case 'heart':
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const x = 16 * Math.sin(t) ** 3;
        const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        pts.push([(x / 17) * r, (y / 17) * r]);
      }
      return pts;
    default:
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      return pts;
  }
}

/** Resamples a closed polygon into n points spaced evenly by arc length. */
function sampleClosed(verts: [number, number][], n: number, startFrac = 0): [number, number][] {
  const seg: number[] = [];
  let total = 0;
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i], b = verts[(i + 1) % verts.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    seg.push(l);
    total += l;
  }
  const out: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    let d = ((k / n + startFrac) % 1) * total;
    let i = 0;
    while (d > seg[i] && i < seg.length - 1) {
      d -= seg[i];
      i++;
    }
    const a = verts[i], b = verts[(i + 1) % verts.length];
    const t = seg[i] ? d / seg[i] : 0;
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

/** Strokes a path partially, like After Effects' Trim Paths. */
export function trimStroke(ctx: Ctx, path: Path2D, length: number, start: number, end: number) {
  const a = Math.min(start, end), b = Math.max(start, end);
  if (b - a <= 0.0005) return;
  ctx.setLineDash([Math.max(0.01, (b - a) * length), length * 2]);
  ctx.lineDashOffset = -a * length;
  ctx.stroke(path);
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
}

const lengthCache = new Map<string, number>();
/** Total length of an SVG path string (uses an off-DOM SVG element). */
export function pathLength(d: string) {
  const hit = lengthCache.get(d);
  if (hit !== undefined) return hit;
  let len = 1000;
  try {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    el.setAttribute('d', d);
    len = el.getTotalLength() || 1000;
  } catch {
    /* keep estimate */
  }
  lengthCache.set(d, len);
  return len;
}

const bboxCache = new Map<string, {x: number; y: number; w: number; h: number}>();
/** Bounding box of an SVG path string. */
export function pathBBox(d: string) {
  const hit = bboxCache.get(d);
  if (hit) return hit;
  let box = {x: 0, y: 0, w: 100, h: 100};
  try {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    svg.style.visibility = 'hidden';
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    el.setAttribute('d', d);
    svg.appendChild(el);
    document.body.appendChild(svg);
    const b = el.getBBox();
    svg.remove();
    if (b.width || b.height) box = {x: b.x, y: b.y, w: b.width || 1, h: b.height || 1};
  } catch {
    /* keep default */
  }
  bboxCache.set(d, box);
  return box;
}

let ditherTile: HTMLCanvasElement | null = null;

/**
 * Breaks up 8-bit banding in large, smooth gradients by adding 0–2 code values
 * of static noise in device pixels (so it survives scaling and stays cheap to
 * encode). Call it at the end of a full-frame background's draw.
 */
export function dither(ctx: Ctx, x: number, y: number, w: number, h: number) {
  if (!ditherTile) {
    ditherTile = document.createElement('canvas');
    ditherTile.width = ditherTile.height = 128;
    const tctx = ditherTile.getContext('2d')!;
    const img = tctx.createImageData(128, 128);
    let s = 0x9e3779b9;
    for (let i = 0; i < img.data.length; i += 4) {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      const r = (s >>> 0) / 4294967296;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = r < 0.25 ? 0 : r < 0.75 ? 1 : 2;
    }
    tctx.putImageData(img, 0, 0);
  }
  const pattern = ctx.createPattern(ditherTile, 'repeat');
  if (!pattern) return;
  pattern.setTransform(ctx.getTransform().inverse());
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = pattern;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}
