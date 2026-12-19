import type {Look} from './types';

/**
 * Colour looks. A look is one pure function of RGB (display-referred, 0–1).
 * The preview and composite exports evaluate it per pixel (fast per-channel
 * tables + a little arithmetic, exact for 8-bit frames). For overlay exports
 * the same function is sampled into a 3D LUT (.cube) and applied by ffmpeg's
 * lut3d to the original footage at 16-bit, so the export matches the preview
 * without the footage ever passing through the browser.
 */

export const NO_LOOK: Look = {
  name: 'None', exposure: 0, contrast: 1, saturation: 1, temperature: 0, tint: 0, lift: 0, whitePoint: 1,
  shadowTint: [0, 0, 0], highlightTint: [0, 0, 0], grain: 0, amount: 0,
};

/** Herman Huang reference: low-key, near-monochrome, neutral-cool, lifted blacks (luma 57, sat 4.6, black 26/255). */
export const LOOK_STUDIO: Look = {
  name: 'Studio low-key', exposure: -0.45, contrast: 1.12, saturation: 0.42, temperature: -0.1, tint: 0, lift: 0.04, whitePoint: 0.9,
  shadowTint: [-0.012, 0.0, 0.018], highlightTint: [0, 0, 0.005], grain: 0.12, amount: 1,
};

/** Sleepy Charlie reference: warm amber highlights, teal-green shadows, lifted blacks, soft contrast, grain (sat 14, U 119 / V 133). */
export const LOOK_FILM: Look = {
  name: 'Warm film', exposure: -0.05, contrast: 0.92, saturation: 1.3, temperature: 0.55, tint: 0.02, lift: 0.06, whitePoint: 0.93,
  shadowTint: [-0.025, 0.012, 0.014], highlightTint: [0.1, 0.045, -0.075], grain: 0.35, amount: 1,
};

export const LOOKS: Look[] = [NO_LOOK, LOOK_STUDIO, LOOK_FILM];

const LR = 0.2126, LG = 0.7152, LB = 0.0722;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Contrast as an S-curve around mid-grey that never clips. */
function sCurve(x: number, c: number) {
  // Power curve around the pivot: slope c at mid-grey, 0 and 1 stay fixed,
  // identity at c = 1. Values above 1 (from exposure) pass through so the
  // highlight shoulder in postCurve can roll them off.
  const p = 0.45;
  if (x <= 0) return x;
  if (x >= 1) return 1 + (x - 1) * 0.5;
  return x < p ? p * Math.pow(x / p, c) : 1 - (1 - p) * Math.pow((1 - x) / (1 - p), c);
}

/** Per-channel pre-mix curve (exposure, white balance, contrast). */
function preCurve(look: Look, x: number, ch: 0 | 1 | 2) {
  const wb = ch === 0 ? 1 + look.temperature * 0.12 + look.tint * 0.03 : ch === 1 ? 1 - look.tint * 0.06 : 1 - look.temperature * 0.14 + look.tint * 0.03;
  return sCurve(x * Math.pow(2, look.exposure) * wb, look.contrast);
}

/** Post-mix curve: lifted blacks, rolled-off whites. */
function postCurve(look: Look, x: number) {
  x = Math.min(1, Math.max(0, x));
  // soft shoulder so highlights roll off rather than flatten
  const w = look.whitePoint;
  const shoulder = x > 0.75 ? 0.75 + (1 - Math.exp(-(x - 0.75) * 4)) * 0.25 : x;
  return look.lift + shoulder * (w - look.lift);
}

/** The look as one function: rgb 0–1 in, rgb 0–1 out. */
export function evalLook(look: Look, r: number, g: number, b: number): [number, number, number] {
  if (look.amount <= 0) return [r, g, b];
  let R = preCurve(look, r, 0), G = preCurve(look, g, 1), B = preCurve(look, b, 2);
  const l = LR * R + LG * G + LB * B;
  R = l + (R - l) * look.saturation;
  G = l + (G - l) * look.saturation;
  B = l + (B - l) * look.saturation;
  const sh = 1 - smooth(0.05, 0.55, l), hi = smooth(0.45, 0.95, l);
  R += look.shadowTint[0] * sh + look.highlightTint[0] * hi;
  G += look.shadowTint[1] * sh + look.highlightTint[1] * hi;
  B += look.shadowTint[2] * sh + look.highlightTint[2] * hi;
  R = postCurve(look, R);
  G = postCurve(look, G);
  B = postCurve(look, B);
  const a = look.amount;
  return [r + (R - r) * a, g + (G - g) * a, b + (B - b) * a];
}

export const lookKey = (look?: Look) => (look && look.amount > 0 ? JSON.stringify(look) : '');

/** Adobe/Resolve .cube text for ffmpeg lut3d (red changes fastest). */
export function cubeText(look: Look, size = 33) {
  const lines = [`TITLE "${look.name.replace(/"/g, '')}"`, `LUT_3D_SIZE ${size}`, 'DOMAIN_MIN 0 0 0', 'DOMAIN_MAX 1 1 1'];
  for (let b = 0; b < size; b++)
    for (let g = 0; g < size; g++)
      for (let r = 0; r < size; r++) {
        const o = evalLook(look, r / (size - 1), g / (size - 1), b / (size - 1));
        lines.push(o.map(v => Math.min(1, Math.max(0, v)).toFixed(6)).join(' '));
      }
  return lines.join('\n') + '\n';
}

interface Compiled {
  pre: [Float32Array, Float32Array, Float32Array];
  post: Float32Array;
}
const compiled = new Map<string, Compiled>();

function compile(look: Look): Compiled {
  const key = lookKey(look);
  let c = compiled.get(key);
  if (c) return c;
  const pre = [0, 1, 2].map(ch => {
    const t = new Float32Array(256);
    for (let i = 0; i < 256; i++) t[i] = preCurve(look, i / 255, ch as 0 | 1 | 2);
    return t;
  }) as Compiled['pre'];
  const post = new Float32Array(4097);
  for (let i = 0; i <= 4096; i++) post[i] = postCurve(look, i / 4096 * 1.5 - 0.25) * 255;
  c = {pre, post};
  if (compiled.size > 16) compiled.clear();
  compiled.set(key, c);
  return c;
}

/** Applies a look to RGBA pixels in place (same maths as evalLook). */
export function applyLook(data: Uint8ClampedArray, look: Look) {
  if (look.amount <= 0) return;
  const {pre, post} = compile(look);
  const [pr, pg, pb] = pre;
  const s = look.saturation, a = look.amount;
  const [str, stg, stb] = look.shadowTint, [htr, htg, htb] = look.highlightTint;
  const P = (v: number) => post[Math.max(0, Math.min(4096, ((v + 0.25) / 1.5) * 4096 + 0.5) | 0)];
  for (let i = 0; i < data.length; i += 4) {
    const r0 = data[i], g0 = data[i + 1], b0 = data[i + 2];
    let R = pr[r0], G = pg[g0], B = pb[b0];
    const l = LR * R + LG * G + LB * B;
    R = l + (R - l) * s;
    G = l + (G - l) * s;
    B = l + (B - l) * s;
    const sh = 1 - smooth(0.05, 0.55, l), hi = smooth(0.45, 0.95, l);
    R = P(R + str * sh + htr * hi);
    G = P(G + stg * sh + htg * hi);
    B = P(B + stb * sh + htb * hi);
    data[i] = r0 + (R - r0) * a;
    data[i + 1] = g0 + (G - g0) * a;
    data[i + 2] = b0 + (B - b0) * a;
  }
}
