import type {EditSegment, Layer} from './types';

/**
 * Edit-decision-list helpers. A video layer with `edit` plays its segments
 * back to back from `layer.start`; everything here maps between layer time
 * (seconds since the layer started) and source time.
 */

export const segDur = (s: EditSegment) => Math.max(0, s.out - s.in);

export function editDuration(edit: EditSegment[]) {
  return edit.reduce((a, s) => a + segDur(s), 0);
}

/** Layer-time start of every segment (plus the total at the end). */
export function segmentStarts(edit: EditSegment[]) {
  const starts = [0];
  for (const s of edit) starts.push(starts[starts.length - 1] + segDur(s));
  return starts;
}

const startsCache = new WeakMap<EditSegment[], number[]>();
function starts(edit: EditSegment[]) {
  let s = startsCache.get(edit);
  if (!s) startsCache.set(edit, (s = segmentStarts(edit)));
  return s;
}

/** Index of the segment playing at layer time `lt` (binary search). */
export function segmentIndexAt(edit: EditSegment[], lt: number) {
  const st = starts(edit);
  let lo = 0, hi = edit.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (st[mid] <= lt + 1e-9) lo = mid;
    else hi = mid - 1;
  }
  return Math.max(0, lo);
}

export interface SeqState {
  index: number;
  /** Source time to show. */
  src: number;
  zoom: number;
  /** Layer time the segment started at. */
  segStart: number;
  segEnd: number;
}

/** What a video layer shows at layer time `lt`. */
export function seqAt(layer: Layer, lt: number): SeqState {
  const edit = layer.edit;
  if (!edit || !edit.length) return {index: 0, src: layer.trimIn + lt, zoom: 1, segStart: 0, segEnd: layer.duration};
  const st = starts(edit);
  const i = segmentIndexAt(edit, lt);
  const s = edit[i];
  const local = Math.min(Math.max(0, lt - st[i]), segDur(s));
  const k = segDur(s) > 0 ? local / segDur(s) : 0;
  const zoom = s.zoomEnd != null ? s.zoom + (s.zoomEnd - s.zoom) * k : s.zoom;
  return {index: i, src: s.in + local, zoom, segStart: st[i], segEnd: st[i + 1]};
}

/** Source time shown by a layer at layer time `lt`. */
export function sourceTime(layer: Layer, lt: number) {
  return seqAt(layer, lt).src;
}

/** The part of an edit that plays between layer times t0 and t1, as its own edit. */
export function sliceEdit(edit: EditSegment[], t0: number, t1: number): EditSegment[] {
  const st = segmentStarts(edit);
  const out: EditSegment[] = [];
  edit.forEach((s, i) => {
    const a = Math.max(t0, st[i]), b = Math.min(t1, st[i + 1]);
    if (b - a > 1e-6) out.push({in: s.in + (a - st[i]), out: s.in + (b - st[i]), zoom: 1});
  });
  return out;
}

/** Maps a source time to layer time (removed material snaps to the next kept segment). */
export function sourceToLayer(edit: EditSegment[], src: number) {
  const st = starts(edit);
  for (let i = 0; i < edit.length; i++) {
    const s = edit[i];
    if (src < s.in) return st[i];
    if (src < s.out) return st[i] + (src - s.in);
  }
  return st[edit.length];
}

/** Timeline cut points of a layer (composition time), for drawing markers. */
export function cutTimes(layer: Layer) {
  if (!layer.edit || layer.edit.length < 2) return [];
  return starts(layer.edit).slice(1, -1).map(t => layer.start + t);
}

/** Segment list a layer plays between layer times t0 and t1, keeping punch-in zoom (ramps are split exactly). Plain layers give one segment. */
export function playedSegments(layer: Layer, t0: number, t1: number): EditSegment[] {
  const edit = layer.edit?.length ? layer.edit : [{in: layer.trimIn, out: layer.trimIn + layer.duration, zoom: 1}];
  const st = starts(edit);
  const out: EditSegment[] = [];
  edit.forEach((s, i) => {
    const a = Math.max(t0, st[i]), b = Math.min(t1, st[i + 1]);
    if (b - a <= 1e-6) return;
    const d = segDur(s) || 1;
    const zAt = (lt: number) => (s.zoomEnd != null ? s.zoom + (s.zoomEnd - s.zoom) * ((lt - st[i]) / d) : s.zoom);
    const seg: EditSegment = {in: s.in + (a - st[i]), out: s.in + (b - st[i]), zoom: zAt(a)};
    if (s.zoomEnd != null) seg.zoomEnd = zAt(b);
    out.push(seg);
  });
  return out;
}
