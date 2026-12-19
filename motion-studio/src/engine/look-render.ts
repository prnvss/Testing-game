import {applyLook, lookKey} from './look';
import type {Look} from './types';

/**
 * Grades video frames for the preview and composite exports. Results are
 * cached per layer, so a paused preview does not re-grade on every redraw.
 */
interface Slot {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  key: string;
}
const slots = new Map<number, Slot>();
let grainTile: HTMLCanvasElement | null = null;

const mk = (w: number, h: number) => {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

/**
 * Returns `src` graded with `look`, at most `maxW`×`maxH` pixels (the size it
 * will be drawn at), or `src` itself when there is no look.
 */
export function gradedFrame(slotId: number, src: CanvasImageSource, srcW: number, srcH: number, look: Look | undefined, maxW: number, maxH: number, frameKey: string) {
  if (!look || look.amount <= 0 || !srcW || !srcH) return src;
  const s = Math.min(1, Math.max(maxW / srcW, maxH / srcH));
  const w = Math.max(2, Math.round(srcW * s)), h = Math.max(2, Math.round(srcH * s));
  const key = `${frameKey}|${w}x${h}|${lookKey(look)}`;
  let slot = slots.get(slotId);
  if (slot && slot.key === key) return slot.canvas;
  if (!slot || slot.canvas.width !== w || slot.canvas.height !== h) {
    slot = {canvas: mk(w, h), key: ''};
    slots.set(slotId, slot);
  }
  const ctx = slot.canvas.getContext('2d', {willReadFrequently: true}) as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(src, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  applyLook(img.data, look);
  ctx.putImageData(img, 0, 0);
  slot.key = key;
  return slot.canvas;
}

/** A 256×256 grey noise tile for film grain. */
export function grain() {
  if (!grainTile) {
    grainTile = document.createElement('canvas');
    grainTile.width = grainTile.height = 256;
    const c = grainTile.getContext('2d')!;
    const img = c.createImageData(256, 256);
    let s = 1234567;
    for (let i = 0; i < img.data.length; i += 4) {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      const v = 128 + (((s >>> 0) % 1000) / 1000 - 0.5) * 2 * 90;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  }
  return grainTile;
}
