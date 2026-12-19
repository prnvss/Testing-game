import type {EaseName} from './types';

/** Cubic-bezier solver (same maths browsers use for CSS timing functions). */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x;
      if (Math.abs(e) < 1e-6) break;
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    let lo = 0, hi = 1;
    for (let i = 0; i < 20 && Math.abs(sx(t) - x) > 1e-6; i++) {
      if (sx(t) < x) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return sy(t);
  };
}

/** Damped spring, normalised so it starts at 0 and settles at 1 by x = 1. */
function spring(damping: number, freq: number) {
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    return 1 - Math.exp(-damping * x) * Math.cos(freq * x);
  };
}

export const EASES: Record<EaseName, (x: number) => number> = {
  linear: x => x,
  // The "default" curve Apple uses across UIKit / SwiftUI transitions.
  apple: bezier(0.25, 0.1, 0.25, 1),
  easeIn: bezier(0.42, 0, 1, 1),
  easeOut: bezier(0, 0, 0.58, 1),
  easeInOut: bezier(0.42, 0, 0.58, 1),
  expoOut: bezier(0.16, 1, 0.3, 1),
  expoInOut: bezier(0.87, 0, 0.13, 1),
  backOut: bezier(0.34, 1.56, 0.64, 1),
  spring: spring(7, 14),
  springSoft: spring(5.5, 9),
  hold: x => (x >= 1 ? 1 : 0),
};

export const EASE_OPTIONS: {value: EaseName; label: string}[] = [
  {value: 'apple', label: 'Apple default'},
  {value: 'expoOut', label: 'Expo out (snappy)'},
  {value: 'expoInOut', label: 'Expo in-out'},
  {value: 'spring', label: 'Spring'},
  {value: 'springSoft', label: 'Spring (soft)'},
  {value: 'backOut', label: 'Back out (overshoot)'},
  {value: 'easeOut', label: 'Ease out'},
  {value: 'easeIn', label: 'Ease in'},
  {value: 'easeInOut', label: 'Ease in-out'},
  {value: 'linear', label: 'Linear'},
  {value: 'hold', label: 'Hold'},
];

export const ease = (name: EaseName, x: number) => EASES[name](clamp01(x));
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Progress of t through [a, b], clamped. */
export const range = (t: number, a: number, b: number) => (b <= a ? (t >= b ? 1 : 0) : clamp01((t - a) / (b - a)));
