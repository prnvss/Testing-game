import {evalProp} from './animate';
import type {EaseName, Keyframe, Layer, Project, TransformProp} from './types';

const EPS = 1 / 240;

export function mapLayer(p: Project, id: string, fn: (l: Layer) => Layer): Project {
  return {...p, layers: p.layers.map(l => (l.id === id ? fn(l) : l))};
}

/**
 * Sets a transform property "at the playhead": if the property is keyframed, the keyframe at
 * this time is created/updated (After Effects behaviour); otherwise the static value changes.
 */
export function setPropAt(layer: Layer, prop: TransformProp, value: number, localT: number): Layer {
  const kfs = layer.keyframes[prop];
  if (kfs && kfs.length) {
    const t = Math.max(0, Math.min(layer.duration, localT));
    const i = kfs.findIndex(k => Math.abs(k.t - t) < EPS);
    let next: Keyframe[];
    if (i >= 0) next = kfs.map((k, j) => (j === i ? {...k, v: value} : k));
    else {
      const before = [...kfs].reverse().find(k => k.t < t);
      next = [...kfs, {t, v: value, ease: before?.ease ?? 'apple'}].sort((a, b) => a.t - b.t);
    }
    return {...layer, keyframes: {...layer.keyframes, [prop]: next}};
  }
  return {...layer, transform: {...layer.transform, [prop]: value}};
}

export function keyframeAt(layer: Layer, prop: TransformProp, localT: number) {
  return layer.keyframes[prop]?.find(k => Math.abs(k.t - localT) < EPS) ?? null;
}

/** Toggle a keyframe for prop at time: add with the current value, or remove it. */
export function toggleKeyframe(layer: Layer, prop: TransformProp, localT: number): Layer {
  const kfs = layer.keyframes[prop] ?? [];
  const existing = kfs.findIndex(k => Math.abs(k.t - localT) < EPS);
  if (existing >= 0) {
    const next = kfs.filter((_, i) => i !== existing);
    const keyframes = {...layer.keyframes, [prop]: next};
    // Removing the last keyframe bakes its value back into the static transform.
    if (!next.length) return {...layer, keyframes, transform: {...layer.transform, [prop]: kfs[existing].v}};
    return {...layer, keyframes};
  }
  const v = evalProp(layer, prop, localT);
  const t = Math.max(0, Math.min(layer.duration, localT));
  return {...layer, keyframes: {...layer.keyframes, [prop]: [...kfs, {t, v, ease: 'apple' as EaseName}].sort((a, b) => a.t - b.t)}};
}

export function setKeyframeEase(layer: Layer, prop: TransformProp, localT: number, ease: EaseName): Layer {
  const kfs = layer.keyframes[prop];
  if (!kfs) return layer;
  return {...layer, keyframes: {...layer.keyframes, [prop]: kfs.map(k => (Math.abs(k.t - localT) < EPS ? {...k, ease} : k))}};
}

/** All distinct keyframe times of a layer (layer-local). */
export function keyframeTimes(layer: Layer) {
  const ts: number[] = [];
  for (const kfs of Object.values(layer.keyframes)) for (const k of kfs ?? []) if (!ts.some(t => Math.abs(t - k.t) < EPS)) ts.push(k.t);
  return ts.sort((a, b) => a - b);
}

/** Moves every keyframe at time `from` to `to`. */
export function moveKeyframes(layer: Layer, from: number, to: number): Layer {
  const keyframes: Layer['keyframes'] = {};
  for (const [prop, kfs] of Object.entries(layer.keyframes) as [TransformProp, Keyframe[]][]) {
    keyframes[prop] = kfs.map(k => (Math.abs(k.t - from) < EPS ? {...k, t: Math.max(0, Math.min(layer.duration, to))} : k)).sort((a, b) => a.t - b.t);
  }
  return {...layer, keyframes};
}
