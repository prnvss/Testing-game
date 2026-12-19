import {getPreset} from '../presets';
import {clamp01, ease, lerp} from './easing';
import type {Composition, IntroType, Keyframe, Layer, TransformProp} from './types';

export function evalKeyframes(kfs: Keyframe[] | undefined, t: number, fallback: number) {
  if (!kfs || kfs.length === 0) return fallback;
  if (t <= kfs[0].t) return kfs[0].v;
  const last = kfs[kfs.length - 1];
  if (t >= last.t) return last.v;
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i], b = kfs[i + 1];
    if (t >= a.t && t <= b.t) {
      const span = b.t - a.t;
      const k = span > 0 ? ease(a.ease, (t - a.t) / span) : 1;
      return lerp(a.v, b.v, k);
    }
  }
  return fallback;
}

export const evalProp = (layer: Layer, prop: TransformProp, t: number) => evalKeyframes(layer.keyframes[prop], t, layer.transform[prop]);

export interface LayerState {
  x: number;
  y: number;
  scale: number;
  sx: number;
  sy: number;
  rotation: number; // radians
  opacity: number;
  blur: number; // comp px
}

interface Delta {
  dx: number;
  dy: number;
  s: number;
  sx: number;
  sy: number;
  rot: number;
  a: number;
  blur: number;
}

function introDelta(type: IntroType, k: number, comp: Composition, dir: 1 | -1): Delta {
  // k: 0 = fully "away", 1 = settled. dir flips travel for outros so things keep moving forward.
  const d: Delta = {dx: 0, dy: 0, s: 1, sx: 1, sy: 1, rot: 0, a: 1, blur: 0};
  const u = 1 - k;
  const dist = Math.min(comp.width, comp.height) * 0.08;
  switch (type) {
    case 'fade':
      d.a = k;
      break;
    case 'rise':
      d.dy = u * dist * dir;
      d.a = k;
      break;
    case 'drop':
      d.dy = -u * dist * dir;
      d.a = k;
      break;
    case 'scaleUp':
      d.s = lerp(0.6, 1, k);
      d.a = k;
      break;
    case 'scaleDown':
      d.s = lerp(1.5, 1, k);
      d.a = k;
      break;
    case 'blur':
      d.blur = u * 30;
      d.s = lerp(1.08, 1, k);
      d.a = k;
      break;
    case 'slideLeft':
      d.dx = u * comp.width * 0.3 * dir;
      d.a = clamp01(k * 1.5);
      break;
    case 'slideRight':
      d.dx = -u * comp.width * 0.3 * dir;
      d.a = clamp01(k * 1.5);
      break;
    case 'pop':
      d.s = Math.max(0.0001, k);
      d.a = clamp01(k * 4);
      break;
    case 'spin':
      d.rot = -u * Math.PI * 0.5 * dir;
      d.s = lerp(0.7, 1, k);
      d.a = k;
      break;
    case 'flip':
      d.sy = Math.max(0.0001, Math.sin((Math.min(1, k) * Math.PI) / 2));
      d.a = clamp01(k * 2);
      break;
  }
  return d;
}

/** Full animated state of a layer at layer-local time t. */
export function evalLayerState(layer: Layer, t: number, comp: Composition): LayerState {
  const st: LayerState = {
    x: evalProp(layer, 'x', t),
    y: evalProp(layer, 'y', t),
    scale: evalProp(layer, 'scale', t),
    sx: 1,
    sy: 1,
    rotation: (evalProp(layer, 'rotation', t) * Math.PI) / 180,
    opacity: evalProp(layer, 'opacity', t),
    blur: 0,
  };
  const A = layer.anim;
  const dur = layer.duration;
  const inDur = Math.min(A.introDur, dur / 2);
  const outDur = Math.min(A.outroDur, dur / 2);
  const apply = (d: Delta) => {
    st.x += d.dx;
    st.y += d.dy;
    st.scale *= d.s;
    st.sx *= d.sx;
    st.sy *= d.sy;
    st.rotation += d.rot;
    st.opacity *= d.a;
    st.blur += d.blur;
  };
  if (A.intro !== 'none' && inDur > 0 && t < inDur) apply(introDelta(A.intro, ease(A.introEase, t / inDur), comp, 1));
  if (A.outro !== 'none' && outDur > 0 && t > dur - outDur) apply(introDelta(A.outro, 1 - ease(A.outroEase, (t - (dur - outDur)) / outDur), comp, -1));
  const amt = A.behaviourAmount, sp = A.behaviourSpeed;
  const w = t * sp * Math.PI * 0.5;
  const p = dur > 0 ? clamp01(t / dur) : 0;
  switch (A.behaviour) {
    case 'float':
      st.y += Math.sin(w) * 18 * amt;
      st.rotation += Math.sin(w * 0.7) * 0.012 * amt;
      break;
    case 'push':
      st.scale *= 1 + 0.12 * amt * ease('easeInOut', p);
      break;
    case 'pull':
      st.scale *= 1 + 0.12 * amt * (1 - ease('easeInOut', p));
      break;
    case 'sway':
      st.rotation += Math.sin(w) * 0.07 * amt;
      break;
    case 'spin':
      st.rotation += t * sp * amt * Math.PI * 0.5;
      break;
    case 'pulse':
      st.scale *= 1 + Math.sin(w * 2) * 0.04 * amt;
      break;
    case 'orbit':
      st.x += Math.cos(w) * 40 * amt;
      st.y += Math.sin(w) * 20 * amt;
      break;
    case 'drift':
      st.x += t * sp * amt * 20;
      break;
  }
  return st;
}

/** Composition-space matrix of a layer (anchor at its centre). */
export function layerMatrix(st: LayerState) {
  return new DOMMatrix().translate(st.x, st.y).rotate((st.rotation * 180) / Math.PI).scale(st.scale * st.sx, st.scale * st.sy);
}

export function layerBounds(layer: Layer, comp: Composition) {
  const preset = getPreset(layer.type);
  if (preset.kind === 'adjust') return {w: comp.width, h: comp.height};
  return preset.bounds(layer.params, {w: comp.width, h: comp.height});
}

export const isActive = (layer: Layer, time: number) => time >= layer.start && time < layer.start + layer.duration;
