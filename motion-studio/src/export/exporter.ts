import {ALL_FORMATS, AudioBufferSource, BlobSource, BufferTarget, CanvasSink, CanvasSource, Input, Mp4OutputFormat, Output, canEncodeAudio, canEncodeVideo, type WrappedCanvas} from 'mediabunny';
import {isActive} from '../engine/animate';
import {DEFAULT_STYLE} from '../engine/project';
import {MediaPool, originals} from '../engine/media';
import {Renderer} from '../engine/render';
import {cubeText} from '../engine/look';
import {playedSegments, sourceTime} from '../engine/sequence';
import type {Layer, MediaAsset, Project} from '../engine/types';
import {normalizeLoudness} from '../auto/loudness';
import {duckUnder, encodeWav, mixInto, renderMusic, renderSfx} from '../auto/soundtrack';
import {ensureFonts} from '../presets/fonts';
import {getPreset} from '../presets';
import {server} from './server';

export type ExportFormat = 'prores422hq' | 'prores4444xq' | 'dnxhrhqx' | 'h264' | 'hevc';

export interface FormatInfo {
  id: ExportFormat;
  label: string;
  ext: string;
  use: string;
  needsServer: boolean;
  bitrate: boolean;
}

export const EXPORT_FORMATS: FormatInfo[] = [
  {id: 'prores422hq', label: 'Apple ProRes 422 HQ (.mov)', ext: 'mov', use: 'Mastering & editing — 10-bit 4:2:2, visually lossless', needsServer: true, bitrate: false},
  {id: 'prores4444xq', label: 'Apple ProRes 4444 XQ (.mov)', ext: 'mov', use: 'Archival master — 10-bit 4:4:4, keeps transparency (alpha)', needsServer: true, bitrate: false},
  {id: 'dnxhrhqx', label: 'Avid DNxHR HQX (.mov)', ext: 'mov', use: 'Mastering for Avid / Resolve — 10-bit 4:2:2', needsServer: true, bitrate: false},
  {id: 'h264', label: 'H.264 MP4 — high bitrate', ext: 'mp4', use: 'Upload anywhere: YouTube, Instagram, TikTok, X', needsServer: false, bitrate: true},
  {id: 'hevc', label: 'H.265 / HEVC MP4 — 10-bit', ext: 'mp4', use: 'Best quality-per-MB for YouTube & Apple devices', needsServer: false, bitrate: true},
];

export interface ExportSettings {
  format: ExportFormat;
  width: number;
  height: number;
  fps: number;
  start: number;
  end: number;
  /** Mbps, MP4 only. */
  bitrate: number;
  name: string;
  engine: 'server' | 'browser';
  /** Keep transparency (ProRes 4444 XQ with a transparent comp). */
  alpha: boolean;
}

/** YouTube-recommended upload bitrates, with headroom (SDR). */
export function recommendedBitrate(w: number, h: number, fps: number, format: ExportFormat) {
  const px = w * h;
  const hi = fps > 31;
  let mbps = px >= 3840 * 2160 * 0.9 ? (hi ? 68 : 45) : px >= 2560 * 1440 * 0.9 ? (hi ? 30 : 20) : px >= 1920 * 1080 * 0.9 ? (hi ? 15 : 10) : hi ? 9 : 6;
  mbps = Math.round(mbps * 1.35); // headroom for graphics-heavy content
  return format === 'hevc' ? Math.round(mbps * 0.75) : mbps;
}

/** Bottom video layer that can be composited directly from the original file in ffmpeg. */
export function overlayCandidate(project: Project): {ok: boolean; base?: Layer; reason: string} {
  const layers = project.layers.filter(l => !l.hidden);
  if (!layers.length) return {ok: false, reason: 'No layers'};
  const base = layers[layers.length - 1];
  const asset = project.assets.find(a => a.id === base.assetId);
  const fail = (reason: string) => ({ok: false, base, reason});
  if (base.type !== 'media-video' || !asset) return fail('The bottom layer is not a video clip.');
  if (!asset.serverId) return fail('The original file is not on the export server.');
  if (project.comp.transparent) return fail('The comp background is transparent.');
  if (base.start > 0.0001) return fail('The base clip is moved on the timeline.');
  if (base.edit?.length && Math.abs(project.comp.fps - asset.fps) > 0.01) return fail('The comp frame rate differs from the footage, so cut points are rendered in the browser.');
  if (base.start + base.duration < project.comp.duration - 0.05) return fail('The base clip ends before the comp does.');
  if (Object.values(base.keyframes).some(k => k && k.length)) return fail('The base clip has keyframes.');
  if (base.anim.intro !== 'none' || base.anim.outro !== 'none' || base.anim.behaviour !== 'none') return fail('The base clip has intro/outro/behaviour animation.');
  const st = base.style;
  if (st.shadow || st.glow || st.reflection || st.motionBlur || st.blend !== DEFAULT_STYLE.blend) return fail('The base clip has layer styles.');
  const t = base.transform;
  const w = Number(base.params.w) * t.scale, h = Number(base.params.h) * t.scale;
  const covers = Math.abs(t.x - project.comp.width / 2) < 0.5 && Math.abs(t.y - project.comp.height / 2) < 0.5 && Math.abs(t.rotation) < 0.01 && t.opacity >= 0.999;
  const sameAspect = Math.abs(asset.width / asset.height - project.comp.width / project.comp.height) < 0.002;
  if (!covers || !sameAspect || Math.abs(w - project.comp.width) > 1 || Math.abs(h - project.comp.height) > 1) return fail('The base clip is repositioned, scaled or cropped.');
  if (Number(base.params.radius) > 0 || base.params.window) return fail('The base clip has rounded corners or a window frame.');
  const processing = layers.find(l => {
    const p = getPreset(l.type);
    return p.kind === 'adjust' || p.needsBelow;
  });
  if (processing) return fail(`“${processing.name}” processes the footage itself (glass/blur/transition), so full frames are rendered.`);
  return {ok: true, base, reason: 'Graphics are composited over your untouched original in ffmpeg.'};
}

/** The video layer whose audio is exported (bottom-most visible video with audio). */
function audioLayer(project: Project) {
  for (let i = project.layers.length - 1; i >= 0; i--) {
    const l = project.layers[i];
    const a = project.assets.find(x => x.id === l.assetId);
    if (!l.hidden && l.type === 'media-video' && a?.hasAudio && !l.params.mute) return {layer: l, asset: a};
  }
  return null;
}

/** Frame-accurate decoding of every video layer for export (WebCodecs via mediabunny). */
class ExportFrames {
  private items = new Map<string, {iter: AsyncGenerator<WrappedCanvas | null>; times: number[]; current: CanvasImageSource | null; layer: Layer}>();
  private fallback = new Set<string>();
  private pool = new MediaPool();
  private seeked = new Map<string, CanvasImageSource | null>();

  async prepare(project: Project, frameTimes: number[], skip: Set<string>) {
    for (const layer of project.layers) {
      const asset = project.assets.find(a => a.id === layer.assetId);
      if (!asset || asset.kind !== 'video' || layer.hidden || skip.has(layer.id)) continue;
      try {
        let blob: Blob | undefined = asset.proxied ? undefined : originals.get(asset.id);
        if (!blob) blob = await (await fetch(asset.url)).blob();
        const input = new Input({source: new BlobSource(blob), formats: ALL_FORMATS});
        const track = await input.getPrimaryVideoTrack();
        if (!track || !(await track.canDecode())) throw new Error('cannot decode');
        const first = await track.getFirstTimestamp();
        const dur = await track.computeDuration();
        const times = frameTimes.filter(t => isActive(layer, t)).map(t => Math.min(first + dur - 1e-4, first + Math.max(0, sourceTime(layer, t - layer.start))));
        const sink = new CanvasSink(track, {poolSize: 3});
        this.items.set(layer.id, {iter: sink.canvasesAtTimestamps(times), times, current: null, layer});
      } catch {
        this.fallback.add(layer.id);
      }
    }
  }

  async advance(project: Project, time: number) {
    for (const item of this.items.values()) {
      if (!isActive(item.layer, time)) continue;
      const r = await item.iter.next();
      item.current = r.done ? item.current : (r.value?.canvas as CanvasImageSource) ?? item.current;
    }
    for (const id of this.fallback) {
      const layer = project.layers.find(l => l.id === id)!;
      const asset = project.assets.find(a => a.id === layer.assetId)!;
      if (!isActive(layer, time)) continue;
      this.seeked.set(id, await this.pool.seekExact(layer, asset, sourceTime(layer, time - layer.start)));
    }
  }

  frame(layer: Layer, asset: MediaAsset): CanvasImageSource | null {
    if (asset.kind !== 'video') return this.pool.frame(layer, asset);
    return this.items.get(layer.id)?.current ?? this.seeked.get(layer.id) ?? null;
  }

  async dispose() {
    for (const item of this.items.values()) await item.iter.return(undefined);
    this.pool.pauseAll();
  }
}

export interface ExportProgress {
  frame: number;
  total: number;
  phase: string;
  fps: number;
}

export interface ExportResult {
  url: string;
  file: string;
  size: number;
  mode: string;
  path?: string;
}

/** The dialogue track for comp time [start, end), following the layer's edit with 4 ms fades at every cut (no clicks). */
async function decodeAudioRange(project: Project, start: number, end: number) {
  const src = audioLayer(project);
  if (!src) return null;
  const blob = originals.get(src.asset.id) ?? (await (await fetch(src.asset.url)).blob());
  const ac = new OfflineAudioContext(2, 48000, 48000);
  let decoded: AudioBuffer;
  try {
    decoded = await ac.decodeAudioData(await blob.arrayBuffer());
  } catch {
    return null;
  }
  const rate = decoded.sampleRate;
  const len = Math.max(1, Math.round((end - start) * rate));
  const out = new AudioBuffer({length: len, numberOfChannels: 2, sampleRate: rate});
  const vol = Number(src.layer.params.volume ?? 1);
  const L = src.layer;
  const a = Math.max(start, L.start), b = Math.min(end, L.start + L.duration);
  if (b <= a) return out;
  const fade = Math.round(0.004 * rate);
  let pos = Math.round((a - start) * rate);
  for (const seg of playedSegments(L, a - L.start, b - L.start)) {
    const n = Math.round((seg.out - seg.in) * rate);
    const s0 = Math.round(seg.in * rate);
    for (let c = 0; c < 2; c++) {
      const from = decoded.getChannelData(Math.min(c, decoded.numberOfChannels - 1)), to = out.getChannelData(c);
      for (let i = 0; i < n && pos + i < len; i++) {
        const si = s0 + i;
        if (si < 0 || si >= from.length) continue;
        const g = Math.min(1, (i + 1) / fade, (n - i) / fade);
        to[pos + i] = from[si] * vol * g;
      }
    }
    pos += n;
  }
  return out;
}

/** Full programme audio for the browser exporter: dialogue + ducked music + SFX, loudness-normalised. */
async function programAudio(project: Project, start: number, end: number) {
  const voice = await decodeAudioRange(project, start, end);
  const music = await renderMusic(project, start, end);
  const sfx = await renderSfx(project, start, end);
  if (!voice && !music && !sfx) return null;
  const len = Math.max(1, Math.round((end - start) * 48000));
  const out = voice ?? new AudioBuffer({length: len, numberOfChannels: 2, sampleRate: 48000});
  if (music) {
    if (project.soundtrack?.music?.duck) duckUnder(music, voice, 0.22);
    mixInto(out, music);
  }
  mixInto(out, sfx);
  const target = project.soundtrack?.loudness;
  if (target != null) normalizeLoudness(out, target);
  return out;
}

export async function runExport(project: Project, s: ExportSettings, onProgress: (p: ExportProgress) => void, signal: AbortSignal): Promise<ExportResult> {
  const total = Math.max(1, Math.round((s.end - s.start) * s.fps));
  const times = Array.from({length: total}, (_, i) => s.start + i / s.fps);
  const scale = s.width / project.comp.width;
  const renderer = new Renderer();
  const t0 = performance.now();

  const useServer = s.engine === 'server';
  const ov = overlayCandidate(project);
  const overlay = useServer && ov.ok ? ov : null;
  const skip = new Set<string>(overlay?.base ? [overlay.base.id] : []);
  const frames = new ExportFrames();
  await ensureFonts();
  onProgress({frame: 0, total, phase: 'Preparing decoders…', fps: 0});
  await frames.prepare(project, times, skip);

  const renderAt = async (time: number) => {
    await frames.advance(project, time);
    return renderer.render(project, time, {
      scale,
      final: true,
      skip,
      transparent: Boolean(overlay) || (s.alpha && project.comp.transparent),
      media: (layer, asset) => frames.frame(layer, asset),
    });
  };

  try {
    if (useServer) {
      const au = audioLayer(project);
      // Music and SFX are rendered here and sent as stems; ffmpeg ducks the
      // music under the original dialogue (sidechain) and normalises loudness.
      onProgress({frame: 0, total, phase: 'Rendering soundtrack stems…', fps: 0});
      const stem = async (b: AudioBuffer | null) => (b ? (await server.upload(Object.assign(encodeWav(b), {name: 'stem.wav'}))).id : undefined);
      const musicId = await stem(await renderMusic(project, s.start, s.end));
      const sfxId = await stem(await renderSfx(project, s.start, s.end));
      const base = overlay?.base;
      const baseAsset = base ? project.assets.find(a => a.id === base.assetId) : undefined;
      const job = await server.start({
        name: s.name,
        format: s.format,
        width: s.width,
        height: s.height,
        fps: s.fps,
        duration: s.end - s.start,
        rangeStart: s.start,
        bitrate: s.bitrate,
        alpha: s.alpha && project.comp.transparent,
        mode: overlay ? 'overlay' : 'composite',
        baseMediaId: baseAsset?.serverId,
        base:
          base && baseAsset
            ? {
                segments: playedSegments(base, s.start - base.start, s.end - base.start),
                focus: base.focus ?? {x: 0.5, y: 0.5},
                cube: base.look && base.look.amount > 0 ? cubeText(base.look, 33) : undefined,
                grain: base.look ? base.look.grain * base.look.amount : 0,
              }
            : undefined,
        audio:
          au && au.asset.serverId
            ? {
                mediaId: au.asset.serverId,
                offset: Math.max(0, au.layer.start - s.start),
                segments: playedSegments(au.layer, Math.max(0, s.start - au.layer.start), Math.min(au.layer.duration, s.end - au.layer.start)),
                volume: Number(au.layer.params.volume ?? 1),
              }
            : undefined,
        music: musicId ? {mediaId: musicId, duck: Boolean(project.soundtrack?.music?.duck)} : undefined,
        sfx: sfxId ? {mediaId: sfxId} : undefined,
        loudness: project.soundtrack?.loudness ?? null,
      });
      const abort = () => server.cancel(job.jobId);
      signal.addEventListener('abort', abort, {once: true});
      const ctx = renderer.canvas.getContext('2d')!;
      // Up to two uploads in flight while the next frame renders; the server
      // reorders them by index before they reach ffmpeg.
      const inflight: Promise<void>[] = [];
      for (let i = 0; i < total; i++) {
        if (signal.aborted) throw new DOMException('Export cancelled', 'AbortError');
        const canvas = await renderAt(times[i]);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        while (inflight.length >= 2) await inflight.shift();
        const up = server.frame(job.jobId, data, i);
        up.catch(() => {}); // surfaced when awaited below
        inflight.push(up);
        const el = (performance.now() - t0) / 1000;
        onProgress({frame: i + 1, total, phase: overlay ? 'Rendering graphics over original (overlay mode)' : 'Rendering full frames (composite mode)', fps: (i + 1) / el});
      }
      for (const up of inflight) await up;
      onProgress({frame: total, total, phase: 'Finalising file in ffmpeg…', fps: 0});
      const r = await server.finish(job.jobId);
      signal.removeEventListener('abort', abort);
      return {url: r.url, file: r.file, size: r.size, path: r.path, mode: overlay ? 'overlay' : 'composite'};
    }

    // In-browser MP4 (WebCodecs) — no server needed.
    const codec = s.format === 'hevc' ? 'hevc' : 'avc';
    if (!(await canEncodeVideo(codec, {width: s.width, height: s.height, bitrate: s.bitrate * 1e6}))) {
      throw new Error(`This browser can’t encode ${codec === 'hevc' ? 'HEVC' : 'H.264'} at ${s.width}×${s.height}. Try the other codec, a smaller size, or start the export server (npm start).`);
    }
    const target = new BufferTarget();
    const output = new Output({format: new Mp4OutputFormat({fastStart: 'in-memory'}), target});
    const vsrc = new CanvasSource(renderer.canvas, {codec, bitrate: s.bitrate * 1e6, keyFrameInterval: 2});
    output.addVideoTrack(vsrc, {frameRate: s.fps});
    onProgress({frame: 0, total, phase: 'Decoding audio…', fps: 0});
    const audio = await programAudio(project, s.start, s.end);
    let asrc: AudioBufferSource | null = null;
    if (audio) {
      const acodec = (await canEncodeAudio('aac', {sampleRate: audio.sampleRate, numberOfChannels: audio.numberOfChannels, bitrate: 320000})) ? 'aac' : (await canEncodeAudio('opus')) ? 'opus' : null;
      if (acodec) {
        asrc = new AudioBufferSource({codec: acodec, bitrate: 320000});
        output.addAudioTrack(asrc);
      }
    }
    await output.start();
    if (asrc && audio) await asrc.add(audio);
    for (let i = 0; i < total; i++) {
      if (signal.aborted) {
        await output.cancel();
        throw new DOMException('Export cancelled', 'AbortError');
      }
      await renderAt(times[i]);
      await vsrc.add(i / s.fps, 1 / s.fps);
      const el = (performance.now() - t0) / 1000;
      onProgress({frame: i + 1, total, phase: `Encoding ${codec === 'hevc' ? 'HEVC' : 'H.264'} in the browser`, fps: (i + 1) / el});
    }
    onProgress({frame: total, total, phase: 'Finalising MP4…', fps: 0});
    await output.finalize();
    const blob = new Blob([target.buffer!], {type: 'video/mp4'});
    const file = `${s.name.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'export'}_${s.format}_${s.width}x${s.height}.mp4`;
    return {url: URL.createObjectURL(blob), file, size: blob.size, mode: 'browser'};
  } finally {
    await frames.dispose();
  }
}
