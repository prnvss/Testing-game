import {getPreset} from '../presets';
import type {FrameInfo, Surface} from '../presets/types';
import {evalLayerState, evalProp, isActive, layerBounds, type LayerState} from './animate';
import type {Layer, MediaAsset, Project} from './types';
import {seqAt} from './sequence';

export interface RenderOptions {
  /** Device pixels per composition pixel. */
  scale: number;
  /** Returns the decoded frame for a media layer at the given source time (seconds). */
  media: (layer: Layer, asset: MediaAsset, sourceTime: number) => CanvasImageSource | null;
  /** Layers to leave out (e.g. the base video when compositing in ffmpeg). */
  skip?: Set<string>;
  /** Force a transparent background. */
  transparent?: boolean;
  /** Higher sample counts for final renders. */
  final?: boolean;
}

type C2D = CanvasRenderingContext2D;

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: C2D;
  private below: HTMLCanvasElement;
  private belowCtx: C2D;
  private buf: HTMLCanvasElement;
  private bufCtx: C2D;
  private sample: HTMLCanvasElement;
  private sampleCtx: C2D;
  private refl: HTMLCanvasElement;
  private reflCtx: C2D;

  constructor(canvas?: HTMLCanvasElement) {
    this.canvas = canvas ?? makeCanvas(2, 2);
    this.ctx = this.canvas.getContext('2d', {alpha: true, willReadFrequently: false})!;
    this.below = makeCanvas(2, 2);
    this.belowCtx = this.below.getContext('2d')!;
    this.buf = makeCanvas(2, 2);
    this.bufCtx = this.buf.getContext('2d')!;
    this.sample = makeCanvas(2, 2);
    this.sampleCtx = this.sample.getContext('2d')!;
    this.refl = makeCanvas(2, 2);
    this.reflCtx = this.refl.getContext('2d')!;
  }

  private size(w: number, h: number) {
    for (const c of [this.canvas, this.below, this.buf, this.sample, this.refl]) {
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
    }
  }

  private snapshot() {
    const b = this.belowCtx;
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalAlpha = 1;
    b.globalCompositeOperation = 'copy';
    b.filter = 'none';
    b.drawImage(this.canvas, 0, 0);
    b.globalCompositeOperation = 'source-over';
    return this.below;
  }

  render(project: Project, time: number, opts: RenderOptions) {
    const {comp} = project;
    const s = opts.scale;
    const W = Math.max(1, Math.round(comp.width * s)), H = Math.max(1, Math.round(comp.height * s));
    this.size(W, H);
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none';
    ctx.clearRect(0, 0, W, H);
    if (!(opts.transparent || comp.transparent)) {
      ctx.fillStyle = comp.background;
      ctx.fillRect(0, 0, W, H);
    }
    const assets = new Map(project.assets.map(a => [a.id, a]));
    // layers[0] is the top of the stack: draw bottom-up.
    for (let i = project.layers.length - 1; i >= 0; i--) {
      const layer = project.layers[i];
      if (layer.hidden || opts.skip?.has(layer.id) || !isActive(layer, time)) continue;
      this.drawLayer(project, layer, time, opts, assets);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none';
    ctx.shadowColor = 'transparent';
    return this.canvas;
  }

  private frameInfo(project: Project, layer: Layer, time: number, opts: RenderOptions, assets: Map<string, MediaAsset>, st: LayerState | null, below: Surface | null): FrameInfo {
    const {comp} = project;
    const s = opts.scale;
    const t = time - layer.start;
    const asset = layer.assetId ? assets.get(layer.assetId) : undefined;
    const seq = layer.type === 'media-video' ? seqAt(layer, t) : null;
    const media = asset ? opts.media(layer, asset, seq ? seq.src : t + layer.trimIn) : null;
    return {
      t,
      dur: layer.duration,
      p: layer.duration > 0 ? Math.min(1, Math.max(0, t / layer.duration)) : 0,
      time,
      comp: {w: comp.width, h: comp.height, fps: comp.fps},
      rs: s,
      seed: layer.seed,
      media,
      mediaSize: {w: asset?.width ?? 0, h: asset?.height ?? 0},
      mediaZoom: seq?.zoom ?? 1,
      mediaFocus: layer.focus ?? {x: 0.5, y: 0.5},
      look: layer.look,
      below,
      layerScale: st ? Math.abs(st.scale) : 1,
      drawBelow: (c, filter, zoom) => {
        if (!below) return;
        c.save();
        c.setTransform(s, 0, 0, s, 0, 0);
        if (zoom && st) {
          c.translate(st.x, st.y);
          c.scale(zoom, zoom);
          c.translate(-st.x, -st.y);
        }
        c.filter = filter ?? 'none';
        c.globalCompositeOperation = 'source-over';
        c.drawImage(below, 0, 0, comp.width, comp.height);
        c.restore();
      },
    };
  }

  private drawLayer(project: Project, layer: Layer, time: number, opts: RenderOptions, assets: Map<string, MediaAsset>) {
    const preset = getPreset(layer.type);
    const ctx = this.ctx;
    const s = opts.scale;
    const lt = time - layer.start;

    if (preset.kind === 'adjust') {
      const opacity = evalProp(layer, 'opacity', lt);
      if (opacity <= 0 || !preset.process) return;
      const below = this.snapshot();
      ctx.save();
      ctx.setTransform(s, 0, 0, s, 0, 0);
      ctx.globalAlpha = opacity;
      ctx.globalCompositeOperation = layer.style.blend;
      preset.process.call(preset, ctx, below, layer.params, this.frameInfo(project, layer, time, opts, assets, null, below));
      ctx.restore();
      return;
    }

    const st = evalLayerState(layer, lt, project.comp);
    if (st.opacity <= 0.0005 || st.scale === 0) return;
    const below = preset.needsBelow ? this.snapshot() : null;
    const style = layer.style;
    const buffered = preset.isolate || style.shadow || style.glow || style.reflection || style.motionBlur || st.blur > 0.05;

    const drawInto = (c: C2D, state: LayerState, t: number) => {
      c.save();
      c.setTransform(s, 0, 0, s, 0, 0);
      c.translate(state.x, state.y);
      c.rotate(state.rotation);
      c.scale(state.scale * state.sx, state.scale * state.sy);
      const info = this.frameInfo(project, layer, layer.start + t, opts, assets, state, below);
      preset.draw?.call(preset, c, layer.params, info);
      c.restore();
    };

    if (!buffered) {
      ctx.save();
      ctx.globalAlpha = st.opacity;
      ctx.globalCompositeOperation = style.blend;
      drawInto(ctx, st, lt);
      ctx.restore();
      return;
    }

    const b = this.bufCtx;
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalAlpha = 1;
    b.globalCompositeOperation = 'source-over';
    b.filter = 'none';
    b.clearRect(0, 0, this.buf.width, this.buf.height);
    if (style.motionBlur) {
      const n = opts.final ? 10 : 5;
      const shutter = 0.5 / project.comp.fps; // 180° shutter
      for (let i = 0; i < n; i++) {
        const ti = lt - shutter * (i / (n - 1) - 0.5);
        const sti = evalLayerState(layer, ti, project.comp);
        const sc = this.sampleCtx;
        sc.setTransform(1, 0, 0, 1, 0, 0);
        sc.clearRect(0, 0, this.sample.width, this.sample.height);
        sc.globalAlpha = sti.opacity / Math.max(0.0001, st.opacity);
        drawInto(sc, sti, ti);
        b.globalCompositeOperation = 'lighter';
        b.globalAlpha = 1 / n;
        b.drawImage(this.sample, 0, 0);
      }
      b.globalCompositeOperation = 'source-over';
      b.globalAlpha = 1;
    } else drawInto(b, st, lt);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = style.blend;
    const scaleNow = Math.abs(st.scale) * s;
    if (st.blur > 0.05) ctx.filter = `blur(${(st.blur * scaleNow).toFixed(2)}px)`;

    if (style.reflection) this.drawReflection(layer, st, project, s, style.reflectionOpacity * st.opacity);

    const FAR = 100000;
    if (style.glow) {
      ctx.globalAlpha = st.opacity;
      ctx.shadowColor = style.glowColor;
      ctx.shadowBlur = style.glowSize * scaleNow;
      ctx.shadowOffsetX = FAR;
      ctx.shadowOffsetY = 0;
      ctx.drawImage(this.buf, -FAR, 0);
      ctx.drawImage(this.buf, -FAR, 0);
    }
    if (style.shadow) {
      ctx.globalAlpha = st.opacity;
      ctx.shadowColor = style.shadowColor;
      ctx.shadowBlur = style.shadowBlur * scaleNow;
      ctx.shadowOffsetX = FAR;
      ctx.shadowOffsetY = style.shadowY * scaleNow;
      ctx.drawImage(this.buf, -FAR, 0);
    }
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.globalAlpha = st.opacity;
    ctx.drawImage(this.buf, 0, 0);
    ctx.restore();
  }

  private drawReflection(layer: Layer, st: LayerState, project: Project, s: number, alpha: number) {
    const {w, h} = layerBounds(layer, project.comp);
    // Lowest point of the layer's (rotated) box, in device pixels.
    const cos = Math.cos(st.rotation), sin = Math.sin(st.rotation);
    let maxY = -Infinity;
    for (const [cx, cy] of [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]) {
      const x = cx * st.scale * st.sx, y = cy * st.scale * st.sy;
      maxY = Math.max(maxY, st.y + x * sin + y * cos);
    }
    const yb = maxY * s;
    const fadeLen = h * Math.abs(st.scale) * s * 0.45;
    const r = this.reflCtx;
    r.setTransform(1, 0, 0, 1, 0, 0);
    r.globalAlpha = 1;
    r.globalCompositeOperation = 'source-over';
    r.clearRect(0, 0, this.refl.width, this.refl.height);
    r.save();
    r.translate(0, yb * 2);
    r.scale(1, -1);
    r.drawImage(this.buf, 0, 0);
    r.restore();
    r.globalCompositeOperation = 'destination-in';
    const g = r.createLinearGradient(0, yb, 0, yb + fadeLen);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    r.fillStyle = g;
    r.fillRect(0, 0, this.refl.width, this.refl.height);
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(this.refl, 0, 0);
  }
}
