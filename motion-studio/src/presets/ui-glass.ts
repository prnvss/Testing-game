import {clamp01, ease, lerp, range} from '../engine/easing';
import type {Params} from '../engine/types';
import {FONT_OPTIONS, font, rgba, rrect} from './helpers';
import {bool, num, str, type Ctx, type FrameInfo, type PresetDef} from './types';

/**
 * Liquid-glass panel: blurred, saturated copy of what's beneath, a tint, an inner
 * specular rim and a soft top highlight. Path must already be set.
 */
export function glassFill(ctx: Ctx, f: FrameInfo, w: number, h: number, r: number, blur: number, tint: string, tintAlpha: number, refract = 0) {
  ctx.save();
  rrect(ctx, 0, 0, w, h, r);
  ctx.clip();
  const px = blur * f.rs;
  f.drawBelow(ctx, `blur(${px.toFixed(1)}px) saturate(1.8) brightness(1.08)`);
  if (refract > 0) {
    // Edge refraction: a slightly magnified ring of the background near the rim.
    ctx.save();
    ctx.lineWidth = Math.min(w, h) * 0.12;
    rrect(ctx, 0, 0, w, h, r);
    ctx.globalAlpha *= refract;
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = rgba(tint, tintAlpha);
  ctx.fillRect(-w / 2, -h / 2, w, h);
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.22)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.04)');
  g.addColorStop(1, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.restore();
  // Specular rim: bright on top-left, fading round the edge.
  ctx.save();
  rrect(ctx, 0, 0, w - 1, h - 1, r);
  const rim = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  rim.addColorStop(0, 'rgba(255,255,255,0.75)');
  rim.addColorStop(0.4, 'rgba(255,255,255,0.12)');
  rim.addColorStop(0.7, 'rgba(255,255,255,0.06)');
  rim.addColorStop(1, 'rgba(255,255,255,0.45)');
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

const glassParams = [
  {key: 'blur', label: 'Background blur', type: 'number' as const, default: 28, min: 0, max: 120, step: 1},
  {key: 'tint', label: 'Tint', type: 'color' as const, default: '#FFFFFF'},
  {key: 'tintAlpha', label: 'Tint amount', type: 'number' as const, default: 0.12, min: 0, max: 1, step: 0.01},
];

function cardText(ctx: Ctx, p: Params, w: number, h: number, k: number) {
  const pad = Math.min(w, h) * 0.12;
  const ts = num(p, 'titleSize');
  ctx.save();
  ctx.globalAlpha *= clamp01(k);
  ctx.translate(0, (1 - k) * 12);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = str(p, 'textColor');
  ctx.font = font(ts, 700, str(p, 'font'));
  ctx.fillText(str(p, 'title'), -w / 2 + pad, -h / 2 + pad);
  ctx.font = font(ts * 0.55, 500, str(p, 'font'));
  ctx.globalAlpha *= 0.75;
  const body = str(p, 'body').split(/\\n|\n/);
  body.forEach((l, i) => ctx.fillText(l, -w / 2 + pad, -h / 2 + pad + ts * 1.35 + i * ts * 0.75));
  ctx.restore();
}

const textOpts = (title: string, body: string, ts = 44) => [
  {key: 'title', label: 'Title', type: 'text' as const, default: title},
  {key: 'body', label: 'Body', type: 'textarea' as const, default: body},
  {key: 'titleSize', label: 'Title size', type: 'number' as const, default: ts, min: 6, max: 300, step: 1},
  {key: 'font', label: 'Font', type: 'select' as const, default: 'sans', options: FONT_OPTIONS},
  {key: 'textColor', label: 'Text colour', type: 'color' as const, default: '#FFFFFF'},
];

export const uiGlass: PresetDef[] = [
  {
    id: 'ui-glass-card',
    name: 'Liquid Glass card',
    category: 'UI & Glass',
    description: 'Frosted, refractive glass panel that blurs whatever is behind it — footage, gradients, other layers. Drag it anywhere and it re-samples live.',
    techniques: '#4 Glassmorphism / Liquid Glass · #44 Liquid Glass interfaces · #57 Glass refraction',
    kind: 'graphic',
    needsBelow: true,
    duration: 5,
    params: [
      {key: 'w', label: 'Width', type: 'number', default: 640, min: 20, max: 4000, step: 1},
      {key: 'h', label: 'Height', type: 'number', default: 360, min: 20, max: 4000, step: 1},
      {key: 'radius', label: 'Corner radius', type: 'number', default: 44, min: 0, max: 1000, step: 1},
      ...glassParams,
      {key: 'refract', label: 'Edge refraction', type: 'number', default: 0.6, min: 0, max: 1, step: 0.05},
      {key: 'showText', label: 'Show text', type: 'bool', default: true},
      ...textOpts('Liquid Glass', 'Translucent. Dynamic.\nResponds to everything behind it.'),
    ],
    bounds: p => ({w: num(p, 'w'), h: num(p, 'h')}),
    draw(ctx, p, f) {
      const w = num(p, 'w'), h = num(p, 'h');
      glassFill(ctx, f, w, h, num(p, 'radius'), num(p, 'blur'), str(p, 'tint'), num(p, 'tintAlpha'), num(p, 'refract'));
      if (bool(p, 'showText')) cardText(ctx, p, w, h, ease('expoOut', range(f.t, 0.2, 1)));
    },
    layerDefaults: {anim: {intro: 'scaleUp', introDur: 0.8, introEase: 'spring', outro: 'fade', outroDur: 0.4, outroEase: 'apple', behaviour: 'float', behaviourAmount: 0.4, behaviourSpeed: 1}},
  },
  {
    id: 'ui-glass-button',
    name: 'Glass button',
    category: 'UI & Glass',
    description: 'A glass pill button that gets tapped: it squishes, brightens and springs back at the tap time.',
    techniques: '#37 Animated buttons · #4 Glass buttons · #44 Liquid Glass',
    kind: 'graphic',
    needsBelow: true,
    duration: 3,
    params: [
      {key: 'label', label: 'Label', type: 'text', default: 'Get started'},
      {key: 'size', label: 'Text size', type: 'number', default: 44, min: 6, max: 300, step: 1},
      {key: 'font', label: 'Font', type: 'select', default: 'sans', options: FONT_OPTIONS},
      {key: 'textColor', label: 'Text colour', type: 'color', default: '#FFFFFF'},
      ...glassParams,
      {key: 'tapAt', label: 'Tap at (s)', type: 'number', default: 1.2, min: 0, max: 60, step: 0.05},
      {key: 'solid', label: 'Solid accent instead of glass', type: 'bool', default: false},
      {key: 'accent', label: 'Accent', type: 'color', default: '#0A84FF', showIf: {key: 'solid', equals: [true]}},
    ],
    bounds: p => {
      const s = num(p, 'size');
      ctxFree.font = font(s, 600, str(p, 'font'));
      return {w: ctxFree.measureText(str(p, 'label')).width + s * 2.2, h: s * 2.1};
    },
    draw(ctx, p, f) {
      const s = num(p, 'size');
      ctxFree.font = font(s, 600, str(p, 'font'));
      const w = ctxFree.measureText(str(p, 'label')).width + s * 2.2, h = s * 2.1;
      const tap = f.t - num(p, 'tapAt');
      let squish = 1, glow = 0;
      if (tap >= 0 && tap < 0.15) squish = lerp(1, 0.9, ease('easeOut', tap / 0.15));
      else if (tap >= 0.15) squish = lerp(0.9, 1, ease('spring', (tap - 0.15) / 0.7));
      if (tap >= 0) glow = Math.max(0, 1 - tap / 0.6);
      ctx.scale(squish * (1 + (1 - squish) * 0.4), squish);
      if (bool(p, 'solid')) {
        rrect(ctx, 0, 0, w, h, h / 2);
        ctx.fillStyle = str(p, 'accent');
        ctx.fill();
      } else glassFill(ctx, f, w, h, h / 2, num(p, 'blur'), str(p, 'tint'), num(p, 'tintAlpha') + glow * 0.25, 0.5);
      if (glow > 0) {
        ctx.save();
        rrect(ctx, 0, 0, w, h, h / 2);
        ctx.clip();
        const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.6 * (1 - glow * 0.5) + 1);
        rg.addColorStop(0, `rgba(255,255,255,${0.35 * glow})`);
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.restore();
      }
      ctx.font = font(s, 600, str(p, 'font'));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = str(p, 'textColor');
      ctx.fillText(str(p, 'label'), 0, s * 0.04);
    },
    layerDefaults: {anim: {intro: 'pop', introDur: 0.7, introEase: 'spring', outro: 'fade', outroDur: 0.3, outroEase: 'apple', behaviour: 'none', behaviourAmount: 1, behaviourSpeed: 1}},
  },
  {
    id: 'ui-floating-card',
    name: 'Floating UI card',
    category: 'UI & Glass',
    description: 'An app-style card with icon, title, subtitle and a progress bar that fills. Floats over your footage with a soft shadow.',
    techniques: '#35 Floating UI cards · #51 Soft shadows · #45 App walkthrough',
    kind: 'graphic',
    duration: 5,
    params: [
      {key: 'w', label: 'Width', type: 'number', default: 560, min: 40, max: 4000, step: 1},
      {key: 'h', label: 'Height', type: 'number', default: 200, min: 40, max: 4000, step: 1},
      {key: 'radius', label: 'Corner radius', type: 'number', default: 36, min: 0, max: 500, step: 1},
      {key: 'bg', label: 'Card colour', type: 'color', default: '#1C1C1E'},
      {key: 'icon', label: 'Icon colour', type: 'color', default: '#30D158'},
      {key: 'glyph', label: 'Icon glyph', type: 'text', default: '♪'},
      ...textOpts('Now Playing', 'Midnight City — M83', 40),
      {key: 'progress', label: 'Show progress bar', type: 'bool', default: true},
      {key: 'progressTo', label: 'Progress fills to', type: 'number', default: 0.72, min: 0, max: 1, step: 0.01, showIf: {key: 'progress', equals: [true]}},
    ],
    bounds: p => ({w: num(p, 'w'), h: num(p, 'h')}),
    draw(ctx, p, f) {
      const w = num(p, 'w'), h = num(p, 'h');
      rrect(ctx, 0, 0, w, h, num(p, 'radius'));
      ctx.fillStyle = str(p, 'bg');
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const pad = h * 0.18;
      const isz = h - pad * 2 - (bool(p, 'progress') ? h * 0.18 : 0);
      rrect(ctx, -w / 2 + pad + isz / 2, -h / 2 + pad + isz / 2, isz, isz, isz * 0.24);
      ctx.fillStyle = str(p, 'icon');
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = font(isz * 0.55, 700);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(str(p, 'glyph'), -w / 2 + pad + isz / 2, -h / 2 + pad + isz / 2);
      const k = ease('expoOut', range(f.t, 0.25, 1.1));
      ctx.save();
      ctx.globalAlpha *= k;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const tx = -w / 2 + pad * 1.6 + isz;
      const ts = num(p, 'titleSize');
      ctx.fillStyle = str(p, 'textColor');
      ctx.font = font(ts, 700, str(p, 'font'));
      ctx.fillText(str(p, 'title'), tx + (1 - k) * 20, -h / 2 + pad + isz * 0.3);
      ctx.globalAlpha *= 0.65;
      ctx.font = font(ts * 0.7, 500, str(p, 'font'));
      ctx.fillText(str(p, 'body').split(/\\n|\n/)[0], tx + (1 - k) * 30, -h / 2 + pad + isz * 0.72);
      ctx.restore();
      if (bool(p, 'progress')) {
        const by = h / 2 - pad * 0.9;
        const bw = w - pad * 2;
        rrect(ctx, 0, by, bw, h * 0.045, h);
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fill();
        const pk = ease('apple', range(f.t, 0.6, f.dur - 0.5)) * num(p, 'progressTo');
        rrect(ctx, -bw / 2 + (bw * pk) / 2, by, bw * pk, h * 0.045, h);
        ctx.fillStyle = '#fff';
        ctx.fill();
      }
    },
    layerDefaults: {
      anim: {intro: 'rise', introDur: 0.8, introEase: 'expoOut', outro: 'fade', outroDur: 0.4, outroEase: 'apple', behaviour: 'float', behaviourAmount: 0.5, behaviourSpeed: 1},
      style: {shadow: true, shadowColor: '#000000', shadowBlur: 60, shadowY: 24, glow: false, glowColor: '#2997FF', glowSize: 30, reflection: false, reflectionOpacity: 0.3, motionBlur: false, blend: 'source-over'},
    },
  },
  {
    id: 'ui-notification',
    name: 'Notification',
    category: 'UI & Glass',
    description: 'An iOS-style notification slides down, settles with a spring, then slides away.',
    techniques: '#41 Notification animations',
    kind: 'graphic',
    needsBelow: true,
    duration: 4,
    params: [
      {key: 'app', label: 'App name', type: 'text', default: 'MESSAGES'},
      {key: 'title', label: 'Title', type: 'text', default: 'Tim'},
      {key: 'message', label: 'Message', type: 'text', default: 'The keynote looks incredible 🔥'},
      {key: 'time', label: 'Time label', type: 'text', default: 'now'},
      {key: 'icon', label: 'Icon colour', type: 'color', default: '#30D158'},
      {key: 'w', label: 'Width', type: 'number', default: 760, min: 100, max: 3000, step: 1},
      {key: 'glass', label: 'Glass material', type: 'bool', default: true},
      {key: 'bg', label: 'Solid colour', type: 'color', default: '#2C2C2E', showIf: {key: 'glass', equals: [false]}},
      {key: 'slide', label: 'Slide distance', type: 'number', default: 260, min: 0, max: 2000, step: 1},
    ],
    bounds: p => ({w: num(p, 'w'), h: num(p, 'w') * 0.2}),
    draw(ctx, p, f) {
      const w = num(p, 'w'), h = w * 0.2;
      const kin = ease('spring', range(f.t, 0, 0.9));
      const kout = ease('expoInOut', range(f.t, f.dur - 0.6, f.dur));
      ctx.translate(0, -(1 - kin) * num(p, 'slide') - kout * num(p, 'slide'));
      ctx.globalAlpha *= clamp01(range(f.t, 0, 0.25)) * (1 - kout);
      const r = h * 0.3;
      if (bool(p, 'glass')) glassFill(ctx, f, w, h, r, 30, '#3A3A3C', 0.45);
      else {
        rrect(ctx, 0, 0, w, h, r);
        ctx.fillStyle = str(p, 'bg');
        ctx.fill();
      }
      const isz = h * 0.48;
      const pad = h * 0.26;
      rrect(ctx, -w / 2 + pad + isz / 2, 0, isz, isz, isz * 0.24);
      ctx.fillStyle = str(p, 'icon');
      ctx.fill();
      const tx = -w / 2 + pad * 1.6 + isz;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fff';
      ctx.font = font(h * 0.2, 700);
      ctx.fillText(str(p, 'title'), tx, -h * 0.14);
      ctx.font = font(h * 0.19, 400);
      ctx.globalAlpha *= 0.9;
      ctx.fillText(str(p, 'message'), tx, h * 0.15);
      ctx.textAlign = 'right';
      ctx.globalAlpha *= 0.6;
      ctx.font = font(h * 0.15, 500);
      ctx.fillText(str(p, 'time'), w / 2 - pad, -h * 0.14);
    },
  },
  {
    id: 'ui-island',
    name: 'Dynamic Island',
    category: 'UI & Glass',
    description: 'A compact black pill expands into a live activity with a title, subtitle and animated waveform, then collapses back.',
    techniques: '#39 Dynamic Island-style interactions · #5 Morphing · #38 Expanding cards',
    kind: 'graphic',
    duration: 5,
    params: [
      {key: 'title', label: 'Title', type: 'text', default: 'Timer'},
      {key: 'subtitle', label: 'Subtitle', type: 'text', default: '04:59'},
      {key: 'accent', label: 'Accent', type: 'color', default: '#FF9F0A'},
      {key: 'compactW', label: 'Compact width', type: 'number', default: 250, min: 40, max: 2000, step: 1},
      {key: 'expandedW', label: 'Expanded width', type: 'number', default: 760, min: 40, max: 4000, step: 1},
      {key: 'expandedH', label: 'Expanded height', type: 'number', default: 220, min: 20, max: 2000, step: 1},
      {key: 'expandAt', label: 'Expand at (s)', type: 'number', default: 0.8, min: 0, max: 60, step: 0.05},
      {key: 'collapseAt', label: 'Collapse at (s)', type: 'number', default: 3.6, min: 0, max: 60, step: 0.05},
    ],
    bounds: p => ({w: num(p, 'expandedW'), h: num(p, 'expandedH')}),
    draw(ctx, p, f) {
      const cw = num(p, 'compactW'), ch = cw * 0.3;
      const ew = num(p, 'expandedW'), eh = num(p, 'expandedH');
      const ke = ease('spring', range(f.t, num(p, 'expandAt'), num(p, 'expandAt') + 0.9));
      const kc = ease('springSoft', range(f.t, num(p, 'collapseAt'), num(p, 'collapseAt') + 0.8));
      const k = ke * (1 - kc);
      const w = lerp(cw, ew, k), h = lerp(ch, eh, k);
      rrect(ctx, 0, -eh / 2 + h / 2, w, h, Math.min(h / 2, lerp(ch / 2, 64, k)));
      ctx.fillStyle = '#000';
      ctx.fill();
      const cy = -eh / 2 + h / 2;
      // Compact: small accent dot + mini waveform. Expanded: full content.
      const ck = clamp01(1 - k * 3);
      if (ck > 0) {
        ctx.save();
        ctx.globalAlpha *= ck;
        ctx.fillStyle = str(p, 'accent');
        ctx.beginPath();
        ctx.arc(-w / 2 + ch * 0.5, cy, ch * 0.22, 0, Math.PI * 2);
        ctx.fill();
        wave(ctx, w / 2 - ch * 0.9, cy, ch * 0.7, ch * 0.4, f.t, str(p, 'accent'));
        ctx.restore();
      }
      const xk = clamp01((k - 0.5) * 2);
      if (xk > 0) {
        ctx.save();
        ctx.globalAlpha *= xk;
        const pad = eh * 0.22;
        const isz = eh * 0.42;
        ctx.fillStyle = str(p, 'accent');
        ctx.beginPath();
        ctx.arc(-w / 2 + pad + isz / 2, cy, isz / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = font(eh * 0.13, 600);
        ctx.fillText(str(p, 'title'), -w / 2 + pad * 1.5 + isz, cy - eh * 0.1);
        ctx.fillStyle = str(p, 'accent');
        ctx.font = font(eh * 0.24, 600);
        ctx.fillText(str(p, 'subtitle'), -w / 2 + pad * 1.5 + isz, cy + eh * 0.1);
        wave(ctx, w / 2 - pad - eh * 0.6, cy, eh * 1.0, eh * 0.35, f.t, str(p, 'accent'));
        ctx.restore();
      }
    },
  },
  {
    id: 'ui-toggle',
    name: 'Animated toggle',
    category: 'UI & Glass',
    description: 'An iOS-style switch that flips on (thumb stretches as it travels) at the time you set.',
    techniques: '#40 Animated toggles',
    kind: 'graphic',
    duration: 3,
    params: [
      {key: 'size', label: 'Height', type: 'number', default: 90, min: 8, max: 800, step: 1},
      {key: 'onColor', label: 'On colour', type: 'color', default: '#30D158'},
      {key: 'offColor', label: 'Off colour', type: 'color', default: '#3A3A3C'},
      {key: 'flipAt', label: 'Flip at (s)', type: 'number', default: 1, min: 0, max: 60, step: 0.05},
      {key: 'label', label: 'Label', type: 'text', default: 'Focus'},
      {key: 'textColor', label: 'Label colour', type: 'color', default: '#FFFFFF'},
    ],
    bounds: p => {
      const s = num(p, 'size');
      ctxFree.font = font(s * 0.45, 600);
      const lw = str(p, 'label') ? ctxFree.measureText(str(p, 'label')).width + s * 0.5 : 0;
      return {w: s * 1.65 + lw, h: s};
    },
    draw(ctx, p, f) {
      const s = num(p, 'size');
      const b = (this as PresetDef).bounds(p, f.comp);
      const tw = s * 1.65;
      const x0 = b.w / 2 - tw / 2;
      const k = ease('spring', range(f.t, num(p, 'flipAt'), num(p, 'flipAt') + 0.6));
      const travel = range(f.t, num(p, 'flipAt'), num(p, 'flipAt') + 0.25);
      const stretch = Math.sin(travel * Math.PI) * s * 0.25;
      rrect(ctx, x0, 0, tw, s, s / 2);
      ctx.fillStyle = mix(str(p, 'offColor'), str(p, 'onColor'), clamp01(k));
      ctx.fill();
      const th = s * 0.86;
      const tx = lerp(x0 - tw / 2 + s / 2, x0 + tw / 2 - s / 2, k);
      rrect(ctx, tx, 0, th + stretch, th, th / 2);
      ctx.fillStyle = '#fff';
      ctx.shadowColor = 'rgba(0,0,0,0.3)';
      ctx.shadowBlur = s * 0.1 * f.rs * f.layerScale;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      if (str(p, 'label')) {
        ctx.font = font(s * 0.45, 600);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = str(p, 'textColor');
        ctx.fillText(str(p, 'label'), -b.w / 2, 0);
      }
    },
  },
  {
    id: 'ui-expand-card',
    name: 'Expanding card',
    category: 'UI & Glass',
    description: 'A small tile grows into a full-size panel (App Store "Today" style), content fading in once it lands.',
    techniques: '#38 Expanding cards · #36 UI screen transitions · #5 Card expanding into full-screen panel',
    kind: 'graphic',
    duration: 5,
    params: [
      {key: 'smallW', label: 'Small width', type: 'number', default: 320, min: 20, max: 4000, step: 1},
      {key: 'smallH', label: 'Small height', type: 'number', default: 320, min: 20, max: 4000, step: 1},
      {key: 'bigW', label: 'Large width', type: 'number', default: 1400, min: 20, max: 8000, step: 1},
      {key: 'bigH', label: 'Large height', type: 'number', default: 800, min: 20, max: 8000, step: 1},
      {key: 'expandAt', label: 'Expand at (s)', type: 'number', default: 1, min: 0, max: 60, step: 0.05},
      {key: 'c1', label: 'Gradient top', type: 'color', default: '#5E5CE6'},
      {key: 'c2', label: 'Gradient bottom', type: 'color', default: '#BF5AF2'},
      ...textOpts('Featured', 'Discover what’s new this week.', 72),
    ],
    bounds: p => ({w: num(p, 'bigW'), h: num(p, 'bigH')}),
    draw(ctx, p, f) {
      const k = ease('spring', range(f.t, num(p, 'expandAt'), num(p, 'expandAt') + 1));
      const w = lerp(num(p, 'smallW'), num(p, 'bigW'), k), h = lerp(num(p, 'smallH'), num(p, 'bigH'), k);
      rrect(ctx, 0, 0, w, h, lerp(48, 36, k));
      const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
      g.addColorStop(0, str(p, 'c1'));
      g.addColorStop(1, str(p, 'c2'));
      ctx.fillStyle = g;
      ctx.fill();
      cardText(ctx, p, w, h, clamp01((k - 0.6) * 2.5));
    },
    layerDefaults: {style: {shadow: true, shadowColor: '#000000', shadowBlur: 80, shadowY: 30, glow: false, glowColor: '#2997FF', glowSize: 30, reflection: false, reflectionOpacity: 0.3, motionBlur: false, blend: 'source-over'}},
  },
  {
    id: 'ui-cursor',
    name: 'Cursor / tap walkthrough',
    category: 'UI & Glass',
    description: 'A pointer (or finger-tap dot) glides between two points with easing and taps with a ripple — for app walkthroughs.',
    techniques: '#45 App walkthrough animation · #37 Animated buttons',
    kind: 'graphic',
    duration: 3,
    params: [
      {key: 'style', label: 'Style', type: 'select', default: 'touch', options: [
        {value: 'touch', label: 'Touch dot'},
        {value: 'pointer', label: 'Mac pointer'},
      ]},
      {key: 'dx', label: 'Travel X', type: 'number', default: 400, min: -8000, max: 8000, step: 1},
      {key: 'dy', label: 'Travel Y', type: 'number', default: -150, min: -8000, max: 8000, step: 1},
      {key: 'size', label: 'Size', type: 'number', default: 70, min: 4, max: 600, step: 1},
      {key: 'tapAt', label: 'Tap at (s)', type: 'number', default: 1.6, min: 0, max: 60, step: 0.05},
    ],
    bounds: p => ({w: Math.abs(num(p, 'dx')) + num(p, 'size') * 2, h: Math.abs(num(p, 'dy')) + num(p, 'size') * 2}),
    draw(ctx, p, f) {
      const s = num(p, 'size');
      const dx = num(p, 'dx'), dy = num(p, 'dy');
      const tap = num(p, 'tapAt');
      const k = ease('expoInOut', range(f.t, 0.2, Math.max(0.3, tap - 0.1)));
      const x = -dx / 2 + dx * k, y = -dy / 2 + dy * k;
      const press = f.t >= tap ? Math.max(0, 1 - (f.t - tap) / 0.4) : 0;
      ctx.globalAlpha *= range(f.t, 0, 0.2) * (1 - range(f.t, f.dur - 0.3, f.dur));
      if (f.t >= tap) {
        const rk = range(f.t, tap, tap + 0.6);
        ctx.save();
        ctx.globalAlpha *= 1 - rk;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = s * 0.06;
        ctx.beginPath();
        ctx.arc(x, y, s * (0.5 + rk * 1.2), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (str(p, 'style') === 'touch') {
        ctx.fillStyle = `rgba(255,255,255,${0.55 + press * 0.3})`;
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.lineWidth = s * 0.04;
        ctx.beginPath();
        ctx.arc(x, y, (s / 2) * (1 - press * 0.15), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale((s / 40) * (1 - press * 0.1), (s / 40) * (1 - press * 0.1));
        const arrow = new Path2D('M0 0 L0 28 L7 21 L12 33 L17 31 L12 19 L22 19 Z');
        ctx.fillStyle = '#000';
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke(arrow);
        ctx.fill(arrow);
        ctx.restore();
      }
    },
  },
  {
    id: 'ui-spatial',
    name: 'Spatial panels',
    category: 'UI & Glass',
    description: 'Three glass windows at different depths drift with parallax — a visionOS-style spatial layout.',
    techniques: '#42 Spatial UI · #6 Parallax · #4 Layered translucent panels',
    kind: 'graphic',
    needsBelow: true,
    duration: 6,
    params: [
      {key: 'w', label: 'Panel width', type: 'number', default: 520, min: 40, max: 3000, step: 1},
      {key: 'h', label: 'Panel height', type: 'number', default: 360, min: 40, max: 3000, step: 1},
      {key: 'spread', label: 'Spread', type: 'number', default: 560, min: 0, max: 4000, step: 1},
      {key: 'depth', label: 'Parallax depth', type: 'number', default: 1, min: 0, max: 4, step: 0.05},
      ...glassParams,
      {key: 'labels', label: 'Window titles (comma separated)', type: 'text', default: 'Photos, Music, Safari'},
    ],
    bounds: p => ({w: num(p, 'w') + num(p, 'spread') * 2, h: num(p, 'h') * 1.3}),
    draw(ctx, p, f) {
      const w = num(p, 'w'), h = num(p, 'h');
      const labels = str(p, 'labels').split(',').map(s => s.trim());
      const cam = Math.sin(f.t * 0.6) * 60 * num(p, 'depth');
      const panels = [
        {x: -num(p, 'spread'), z: 0.75, i: 0},
        {x: num(p, 'spread'), z: 0.75, i: 2},
        {x: 0, z: 1, i: 1},
      ];
      for (const pn of panels) {
        const k = ease('expoOut', range(f.t, 0.15 * pn.i, 0.15 * pn.i + 1));
        ctx.save();
        ctx.translate(pn.x * lerp(0.6, 1, k) + cam * pn.z, (1 - k) * 80);
        ctx.scale(pn.z * lerp(0.9, 1, k), pn.z * lerp(0.9, 1, k));
        ctx.globalAlpha *= k;
        glassFill(ctx, f, w, h, 40, num(p, 'blur'), str(p, 'tint'), num(p, 'tintAlpha') + (1 - pn.z) * 0.2, 0.5);
        ctx.fillStyle = '#fff';
        ctx.font = font(h * 0.08, 600);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(labels[pn.i] ?? '', -w / 2 + h * 0.08, -h / 2 + h * 0.08);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        for (let r = 0; r < 3; r++) {
          rrect(ctx, 0, -h * 0.05 + r * h * 0.17, w - h * 0.16, h * 0.11, h * 0.03);
          ctx.fill();
        }
        ctx.restore();
      }
    },
  },
];

const ctxFree = (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(2, 2).getContext('2d') : document.createElement('canvas').getContext('2d')) as CanvasRenderingContext2D;

function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = [16, 8, 0].map(s => Math.round((((pa >> s) & 255) * (1 - t)) + (((pb >> s) & 255) * t)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function wave(ctx: Ctx, cx: number, cy: number, w: number, h: number, t: number, color: string) {
  const bars = 7;
  const bw = w / (bars * 1.8);
  ctx.fillStyle = color;
  for (let i = 0; i < bars; i++) {
    const a = 0.3 + 0.7 * Math.abs(Math.sin(t * 5 + i * 1.3) * Math.cos(t * 3.1 + i * 0.7));
    rrect(ctx, cx - w / 2 + i * bw * 1.8 + bw / 2, cy, bw, h * a, bw / 2);
    ctx.fill();
  }
}
