import {ALL_FORMATS, BlobSource, Input} from 'mediabunny';
import {uid} from './random';
import {seqAt} from './sequence';
import type {Layer, MediaAsset} from './types';
import {server} from '../export/server';

/** Original files kept in memory for this session (never serialised into the project). */
export const originals = new Map<string, Blob>();
const images = new Map<string, HTMLImageElement>();

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image'));
    img.src = url;
  });
}

function probeVideoElement(url: string) {
  return new Promise<{w: number; h: number; d: number}>((resolve, reject) => {
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.muted = true;
    v.playsInline = true;
    const done = () => {
      if (v.videoWidth > 0) resolve({w: v.videoWidth, h: v.videoHeight, d: v.duration});
      else reject(new Error('no video track decodable'));
    };
    v.onloadeddata = done;
    v.onerror = () => reject(new Error('browser cannot decode this video'));
    v.src = url;
    setTimeout(() => reject(new Error('timed out reading video')), 15000);
  });
}

async function probeWithMediabunny(file: Blob) {
  try {
    const input = new Input({source: new BlobSource(file), formats: ALL_FORMATS});
    const v = await input.getPrimaryVideoTrack();
    const a = await input.getPrimaryAudioTrack();
    const duration = await input.computeDuration();
    if (!v) return {duration, hasAudio: Boolean(a)};
    const stats = await v.computePacketStats(120);
    return {
      width: v.displayWidth,
      height: v.displayHeight,
      fps: stats.averagePacketRate,
      codec: v.codec ?? undefined,
      canDecode: await v.canDecode(),
      duration,
      hasAudio: Boolean(a),
    };
  } catch {
    return null;
  }
}

function svgSize(svg: string) {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const el = doc.documentElement;
  const vb = el.getAttribute('viewBox')?.split(/[\s,]+/).map(Number);
  const w = parseFloat(el.getAttribute('width') || '') || (vb ? vb[2] : 512);
  const h = parseFloat(el.getAttribute('height') || '') || (vb ? vb[3] : 512);
  return {w, h};
}

/** Rounds common NTSC rates so ffmpeg gets exact rational frame rates. */
export function tidyFps(fps: number) {
  if (!fps || !Number.isFinite(fps)) return 30;
  for (const r of [23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60, 100, 119.88, 120]) if (Math.abs(fps - r) < 0.02) return r;
  return Math.round(fps * 1000) / 1000;
}

export interface ImportProgress {
  (msg: string): void;
}

/**
 * Imports a file as a media asset. When the local server is running the original is
 * uploaded to it (exports then read the untouched original), and a proxy is requested
 * if this browser cannot decode the codec (e.g. ProRes in Chrome).
 */
export async function importFile(file: File, onStatus: ImportProgress = () => {}): Promise<MediaAsset> {
  const id = uid();
  const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);
  const isImage = !isSvg && (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|heic)$/i.test(file.name));
  originals.set(id, file);
  if (isSvg) {
    const svg = await file.text();
    const {w, h} = svgSize(svg);
    const url = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml'}));
    images.set(id, await loadImage(url));
    return {id, kind: 'svg', name: file.name, url, width: w, height: h, duration: 0, fps: 0, hasAudio: false, svg};
  }
  if (isImage) {
    const url = URL.createObjectURL(file);
    const img = await loadImage(url);
    images.set(id, img);
    const asset: MediaAsset = {id, kind: 'image', name: file.name, url, width: img.naturalWidth, height: img.naturalHeight, duration: 0, fps: 0, hasAudio: false};
    if (server.connected) server.upload(file).then(r => (asset.serverId = r.id)).catch(() => {});
    return asset;
  }

  // Video
  let url = URL.createObjectURL(file);
  const mb = await probeWithMediabunny(file);
  let serverInfo: Awaited<ReturnType<typeof server.upload>> | null = null;
  if (server.connected) {
    onStatus(`Copying original “${file.name}” to the export server…`);
    try {
      serverInfo = await server.upload(file);
    } catch (e) {
      console.warn('upload failed', e);
    }
  }
  let el: {w: number; h: number; d: number} | null = null;
  try {
    el = await probeVideoElement(url);
  } catch {
    el = null;
  }
  let proxied = false;
  if (!el || mb?.canDecode === false) {
    if (serverInfo) {
      onStatus(`This browser can’t decode ${serverInfo.probe?.codec ?? 'this codec'} — building a full-res preview proxy…`);
      const proxyUrl = await server.proxy(serverInfo.id);
      URL.revokeObjectURL(url);
      url = proxyUrl;
      proxied = true;
      el = await probeVideoElement(url);
    } else if (!el) {
      throw new Error(`This browser can’t decode “${file.name}”. Start the Motion Studio server (npm start) to import ProRes/DNxHR and other pro codecs.`);
    }
  }
  const pr = serverInfo?.probe;
  return {
    id,
    kind: 'video',
    name: file.name,
    url,
    width: pr?.width || mb?.width || el!.w,
    height: pr?.height || mb?.height || el!.h,
    duration: pr?.duration || mb?.duration || el!.d,
    fps: tidyFps(pr?.fps || mb?.fps || 30),
    hasAudio: pr?.hasAudio ?? mb?.hasAudio ?? true,
    codec: pr?.codec ?? mb?.codec,
    serverId: serverInfo?.id,
    proxied,
  };
}

/** Re-creates in-memory resources for assets (after opening a saved project). */
export async function rehydrateAsset(asset: MediaAsset, file: Blob): Promise<MediaAsset> {
  originals.set(asset.id, file);
  if (asset.kind === 'svg') {
    const svg = await file.text();
    const url = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml'}));
    images.set(asset.id, await loadImage(url));
    return {...asset, url, svg};
  }
  const url = URL.createObjectURL(file);
  if (asset.kind === 'image') images.set(asset.id, await loadImage(url));
  return {...asset, url, proxied: false};
}

export async function rehydrateFromServer(asset: MediaAsset): Promise<MediaAsset | null> {
  if (!asset.serverId || !server.connected) return null;
  try {
    const info = await server.info(asset.serverId);
    if (!info) return null;
    const url = asset.proxied ? await server.proxy(asset.serverId) : server.originalUrl(asset.serverId);
    if (asset.kind !== 'video') {
      const blob = await (await fetch(url)).blob();
      return rehydrateAsset(asset, blob);
    }
    return {...asset, url};
  } catch {
    return null;
  }
}

/**
 * Preview media. Each video layer gets two <video> elements. A plain layer
 * uses one. A layer with an edit list (jump cuts) plays the current shot on
 * one element while the other is parked, already seeked, on the next shot, so
 * a cut is an instant swap instead of a visible seek.
 */
interface Slot {
  els: HTMLVideoElement[];
  /** Segment index each element is showing (-1 = none). */
  seg: number[];
  cur: number;
}

export class MediaPool {
  private slots = new Map<string, Slot>();
  onFrameReady: () => void = () => {};

  private makeEl(url: string) {
    const el = document.createElement('video');
    el.dataset.src = url;
    el.src = url;
    el.preload = 'auto';
    el.playsInline = true;
    el.crossOrigin = 'anonymous';
    el.addEventListener('seeked', () => {
      el.dataset.hasFrame = '1';
      this.onFrameReady();
    });
    el.addEventListener('loadeddata', () => {
      el.dataset.hasFrame = '1';
      this.onFrameReady();
    });
    return el;
  }

  private slotFor(layer: Layer, asset: MediaAsset) {
    let s = this.slots.get(layer.id);
    if (!s || s.els[0].dataset.src !== asset.url) {
      if (s) this.release(s);
      s = {els: [this.makeEl(asset.url)], seg: [-1, -1], cur: 0};
      this.slots.set(layer.id, s);
    }
    if (layer.edit?.length && s.els.length < 2) s.els.push(this.makeEl(asset.url));
    return s;
  }

  private videoFor(layer: Layer, asset: MediaAsset) {
    const s = this.slotFor(layer, asset);
    return s.els[s.cur];
  }

  private release(s: Slot) {
    for (const v of s.els) {
      v.pause();
      v.removeAttribute('src');
      v.load();
    }
  }

  frame(layer: Layer, asset: MediaAsset): CanvasImageSource | null {
    if (asset.kind === 'image' || asset.kind === 'svg') return images.get(asset.id) ?? null;
    const s = this.slots.get(layer.id);
    if (!s) return null;
    const v = s.els[s.cur];
    // While a paused video seeks, readyState can drop below HAVE_CURRENT_DATA;
    // keep drawing the last decoded frame instead of flashing empty.
    if (v.readyState >= 2 || (v.seeking && v.dataset.hasFrame)) return v;
    // A cut landed before the parked element was ready: hold the other one.
    const o = s.els[1 - s.cur];
    return o && o.dataset.hasFrame ? o : null;
  }

  /** Keeps every video element at the right time; plays them while the timeline plays. */
  sync(layers: Layer[], assets: MediaAsset[], time: number, playing: boolean) {
    const byId = new Map(assets.map(a => [a.id, a]));
    const live = new Set<string>();
    for (const layer of layers) {
      const asset = layer.assetId ? byId.get(layer.assetId) : undefined;
      if (!asset || asset.kind !== 'video') continue;
      live.add(layer.id);
      const s = this.slotFor(layer, asset);
      const active = !layer.hidden && time >= layer.start && time < layer.start + layer.duration;
      const lt = Math.min(Math.max(0, time - layer.start), Math.max(0, layer.duration - 1e-4));
      const seq = seqAt(layer, lt);
      const fps = asset.fps || 30;
      const clampT = (v: HTMLVideoElement, t: number) => Math.min(Math.max(0, t), Math.max(0, (v.duration || asset.duration) - 0.001));
      const vol = Math.max(0, Math.min(1, Number(layer.params.volume ?? 1)));

      if (layer.edit?.length) {
        // Which element shows the current shot? Reuse one already parked there.
        let k = s.seg.indexOf(seq.index);
        if (k < 0 || k >= s.els.length) {
          k = s.cur;
          s.seg[k] = seq.index;
        }
        s.cur = k;
        const v = s.els[k], o = s.els[1 - k];
        const target = clampT(v, seq.src);
        v.muted = !playing || !active || Boolean(layer.params.mute);
        v.volume = vol;
        if (active && playing) {
          if (Math.abs(v.currentTime - target) > 0.12 && !v.seeking) v.currentTime = target;
          if (v.paused) v.play().catch(() => {});
        } else {
          if (!v.paused) v.pause();
          if (Math.abs(v.currentTime - target) > 0.5 / fps && !v.seeking) v.currentTime = target;
        }
        // Park the other element on the next shot's first frame.
        const next = seq.index + 1;
        if (o) {
          o.muted = true;
          if (!o.paused) o.pause();
          if (next < layer.edit.length) {
            const nt = clampT(o, layer.edit[next].in);
            if (s.seg[1 - k] !== next || (Math.abs(o.currentTime - nt) > 0.5 / fps && !o.seeking)) {
              s.seg[1 - k] = next;
              o.currentTime = nt;
            }
          }
        }
        continue;
      }

      const v = s.els[0];
      s.cur = 0;
      const target = clampT(v, seq.src);
      v.muted = !playing || !active || Boolean(layer.params.mute);
      v.volume = vol;
      if (active && playing) {
        if (Math.abs(v.currentTime - target) > 0.2) v.currentTime = target;
        if (v.paused) v.play().catch(() => {});
      } else {
        if (!v.paused) v.pause();
        if (Math.abs(v.currentTime - target) > 0.5 / fps && !v.seeking) v.currentTime = target;
      }
    }
    for (const [id, s] of this.slots)
      if (!live.has(id)) {
        this.release(s);
        this.slots.delete(id);
      }
  }

  /** Seeks one layer's element exactly and waits for the frame (used by the fallback exporter). */
  async seekExact(layer: Layer, asset: MediaAsset, t: number) {
    const v = this.videoFor(layer, asset);
    v.muted = true;
    v.pause();
    if (v.readyState < 1) await new Promise(r => v.addEventListener('loadedmetadata', r, {once: true}));
    const target = Math.min(Math.max(0, t), Math.max(0, v.duration - 0.001));
    if (Math.abs(v.currentTime - target) < 1e-4 && v.readyState >= 2) return v;
    await new Promise<void>(resolve => {
      const done = () => resolve();
      v.addEventListener('seeked', done, {once: true});
      v.currentTime = target;
    });
    return v;
  }

  pauseAll() {
    for (const s of this.slots.values()) for (const v of s.els) v.pause();
  }
}

export const newAssetId = uid;
