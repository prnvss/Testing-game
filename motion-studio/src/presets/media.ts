import {gradedFrame, grain} from '../engine/look-render';
import {font, rrect} from './helpers';
import {bool, num, str, type PresetDef} from './types';

const mediaParams = [
  {key: 'w', label: 'Display width', type: 'number' as const, default: 1920, min: 1, max: 16000, step: 1},
  {key: 'h', label: 'Display height', type: 'number' as const, default: 1080, min: 1, max: 16000, step: 1},
  {key: 'fit', label: 'Fit', type: 'select' as const, default: 'cover', options: [
    {value: 'cover', label: 'Fill (crop)'},
    {value: 'contain', label: 'Fit (letterbox)'},
    {value: 'stretch', label: 'Stretch'},
  ]},
  {key: 'radius', label: 'Corner radius', type: 'number' as const, default: 0, min: 0, max: 2000, step: 1},
  {key: 'window', label: 'macOS window frame', type: 'bool' as const, default: false},
  {key: 'windowTitle', label: 'Window title', type: 'text' as const, default: '', showIf: {key: 'window', equals: [true]}},
];

const drawMedia: PresetDef['draw'] = (ctx, p, f) => {
  const w = num(p, 'w'), h = num(p, 'h');
  const bar = bool(p, 'window') ? Math.max(24, h * 0.045) : 0;
  const r = Math.max(num(p, 'radius'), bar ? bar * 0.5 : 0);
  if (bar) {
    rrect(ctx, 0, 0, w, h + bar, r);
    ctx.fillStyle = '#2A2A2E';
    ctx.fill();
    const cy = -(h + bar) / 2 + bar / 2;
    ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, i) => {
      ctx.beginPath();
      ctx.arc(-w / 2 + bar * (0.7 + i * 0.6), cy, bar * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
    });
    if (str(p, 'windowTitle')) {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = font(bar * 0.42, 600);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(str(p, 'windowTitle'), 0, cy);
    }
    ctx.translate(0, bar / 2);
  }
  const src = f.media;
  ctx.save();
  // Always clip to the box: cover-fit and punch-ins overflow it.
  ctx.beginPath();
  if (bar) ctx.roundRect(-w / 2, -h / 2, w, h, [0, 0, r, r]);
  else if (r > 0) ctx.roundRect(-w / 2, -h / 2, w, h, r);
  else ctx.rect(-w / 2, -h / 2, w, h);
  ctx.clip();
  if (!src) {
    ctx.fillStyle = '#1C1C1E';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
    return;
  }
  const sw = f.mediaSize.w || w, sh = f.mediaSize.h || h;
  const fit = str(p, 'fit');
  let dw = w, dh = h;
  if (fit !== 'stretch') {
    const s = fit === 'cover' ? Math.max(w / sw, h / sh) : Math.min(w / sw, h / sh);
    dw = sw * s;
    dh = sh * s;
  }
  // Punch-in: enlarge, then place the crop window centred on the focus point,
  // clamped so the frame stays covered (the export server does the same maths).
  const z = Math.max(1, f.mediaZoom || 1);
  dw *= z;
  dh *= z;
  const fx = f.mediaFocus?.x ?? 0.5, fy = f.mediaFocus?.y ?? 0.5;
  const ox = dw > w ? Math.min(Math.max(fx * dw - w / 2, 0), dw - w) : (dw - w) / 2;
  const oy = dh > h ? Math.min(Math.max(fy * dh - h / 2, 0), dh - h) : (dh - h) / 2;
  const scale = f.rs * f.layerScale;
  const img = gradedFrame(f.seed, src, sw, sh, f.look, dw * scale, dh * scale, `${f.time.toFixed(4)}`);
  ctx.drawImage(img, -w / 2 - ox, -h / 2 - oy, dw, dh);
  if (f.look && f.look.grain > 0 && f.look.amount > 0) {
    const pat = ctx.createPattern(grain(), 'repeat');
    if (pat) {
      const r = (f.seed * 7919 + Math.floor(f.time * f.comp.fps) * 104729) % 65536;
      pat.setTransform(new DOMMatrix().translateSelf(r % 256, (r >> 8) % 256).scaleSelf(1 / scale, 1 / scale));
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha *= Math.min(1, f.look.grain * f.look.amount * 0.32);
      ctx.fillStyle = pat;
      ctx.fillRect(-w / 2, -h / 2, w, h);
    }
  }
  ctx.restore();
};

export const media: PresetDef[] = [
  {
    id: 'media-video',
    name: 'Video clip',
    category: 'Media',
    description: 'Your uploaded footage. Move, scale, crop, round the corners, or put it in a window frame.',
    techniques: 'Base footage · #45 Animated screenshots and application windows',
    kind: 'media',
    duration: 10,
    params: [
      ...mediaParams,
      {key: 'volume', label: 'Audio volume', type: 'number', default: 1, min: 0, max: 2, step: 0.01},
      {key: 'mute', label: 'Mute audio', type: 'bool', default: false},
    ],
    bounds: p => ({w: num(p, 'w'), h: num(p, 'h') + (bool(p, 'window') ? Math.max(24, num(p, 'h') * 0.045) : 0)}),
    draw: drawMedia,
  },
  {
    id: 'media-image',
    name: 'Image',
    category: 'Media',
    description: 'A still image or product render (PNG transparency is kept). Combine with intro, float and reflection for product reveals.',
    techniques: '#3 Floating product shots · #52 Reflections · #45 Screenshots',
    kind: 'media',
    duration: 5,
    params: mediaParams,
    bounds: p => ({w: num(p, 'w'), h: num(p, 'h') + (bool(p, 'window') ? Math.max(24, num(p, 'h') * 0.045) : 0)}),
    draw: drawMedia,
  },
  {
    id: 'media-svg',
    name: 'Vector (SVG)',
    category: 'Media',
    description: 'An imported SVG, rendered as true vector at every size — crisp at 4K. Use "SVG path draw" to trace its outline.',
    techniques: 'Vectors · #80 Logo animation',
    kind: 'media',
    duration: 5,
    params: mediaParams.filter(p => p.key !== 'window' && p.key !== 'windowTitle').map(p => (p.key === 'fit' ? {...p, default: 'contain'} : p)),
    bounds: p => ({w: num(p, 'w'), h: num(p, 'h')}),
    draw: drawMedia,
  },
];
