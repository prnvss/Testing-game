import {originals} from '../engine/media';
import type {Project, SoundtrackEvent} from '../engine/types';

/**
 * Soundtrack stems for an auto edit: an optional music bed and synthesised
 * sound effects that land on the graphics (whoosh on a card, ticks while a
 * checklist types, a glitch hit). No samples are bundled; everything is
 * generated, so the offline build stays self-contained.
 */

const RATE = 48000;

async function decodeBlob(blob: Blob) {
  const ac = new OfflineAudioContext(2, RATE, RATE);
  return ac.decodeAudioData(await blob.arrayBuffer());
}

/** Music bed for comp time [start, end): looped, faded in and out. Not ducked (that needs the voice). */
export async function renderMusic(project: Project, start: number, end: number): Promise<AudioBuffer | null> {
  const m = project.soundtrack?.music;
  if (!m) return null;
  const asset = project.assets.find(a => a.id === m.assetId);
  if (!asset) return null;
  const blob = originals.get(asset.id) ?? (await (await fetch(asset.url)).blob());
  let src: AudioBuffer;
  try {
    src = await decodeBlob(blob);
  } catch {
    return null;
  }
  const len = Math.max(1, Math.round((end - start) * RATE));
  const out = new AudioBuffer({length: len, numberOfChannels: 2, sampleRate: RATE});
  const total = project.comp.duration;
  const sr = src.sampleRate;
  for (let c = 0; c < 2; c++) {
    const from = src.getChannelData(Math.min(c, src.numberOfChannels - 1)), to = out.getChannelData(c);
    for (let i = 0; i < len; i++) {
      const t = start + i / RATE;
      const si = Math.floor((t * sr) % from.length);
      const fade = Math.min(1, t / 1.0, Math.max(0, (total - t) / 2.5));
      to[i] = from[si] * m.volume * fade;
    }
  }
  return out;
}

/** Lowers `music` in place wherever `voice` is speaking (80 ms attack, 450 ms release). */
export function duckUnder(music: AudioBuffer, voice: AudioBuffer | null, duck: number) {
  if (!voice) return;
  const win = Math.round(RATE * 0.02);
  const v = voice.getChannelData(0);
  const env: number[] = [];
  for (let i = 0; i < v.length; i += win) {
    let s = 0;
    const e = Math.min(v.length, i + win);
    for (let k = i; k < e; k++) s += v[k] * v[k];
    env.push(Math.sqrt(s / Math.max(1, e - i)));
  }
  const thr = 0.012; // about -38 dBFS: anything above is the voice
  const atk = 1 - Math.exp(-0.02 / 0.08), rel = 1 - Math.exp(-0.02 / 0.45);
  let g = 1;
  const gains = env.map(e => {
    const target = e > thr ? duck : 1;
    g += (target - g) * (target < g ? atk : rel);
    return g;
  });
  for (let c = 0; c < music.numberOfChannels; c++) {
    const d = music.getChannelData(c);
    for (let i = 0; i < d.length; i++) {
      const f = i / win, k = Math.floor(f);
      const a = gains[Math.min(gains.length - 1, k)] ?? 1, b = gains[Math.min(gains.length - 1, k + 1)] ?? a;
      d[i] *= a + (b - a) * (f - k);
    }
  }
}

function noiseBuffer(ctx: BaseAudioContext, seconds: number) {
  const b = ctx.createBuffer(1, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate);
  const d = b.getChannelData(0);
  let s = 22222;
  for (let i = 0; i < d.length; i++) {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    d[i] = ((s >>> 0) / 4294967296) * 2 - 1;
  }
  return b;
}

function schedule(ctx: OfflineAudioContext, ev: SoundtrackEvent, at: number, noise: AudioBuffer) {
  const out = ctx.createGain();
  out.gain.value = ev.gain;
  out.connect(ctx.destination);
  const env = (node: AudioNode, a: number, peak: number, d: number, startT = at) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, Math.max(0, startT));
    g.gain.exponentialRampToValueAtTime(peak, Math.max(0.001, startT + a));
    g.gain.exponentialRampToValueAtTime(0.0001, Math.max(0.002, startT + a + d));
    node.connect(g);
    return g;
  };
  switch (ev.kind) {
    case 'whoosh': {
      const n = ctx.createBufferSource();
      n.buffer = noise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.4;
      bp.frequency.setValueAtTime(350, Math.max(0, at - 0.2));
      bp.frequency.exponentialRampToValueAtTime(4200, at + 0.05);
      bp.frequency.exponentialRampToValueAtTime(900, at + 0.3);
      n.connect(bp);
      const pan = ctx.createStereoPanner();
      pan.pan.setValueAtTime(-0.6, Math.max(0, at - 0.2));
      pan.pan.linearRampToValueAtTime(0.6, at + 0.3);
      env(bp, 0.2, 0.5, 0.18, at - 0.2).connect(pan);
      pan.connect(out);
      n.start(Math.max(0, at - 0.2), 0, 0.6);
      break;
    }
    case 'glitch': {
      for (let k = 0; k < 4; k++) {
        const t = at + k * 0.035;
        const o = ctx.createOscillator();
        o.type = 'square';
        o.frequency.value = [180, 1220, 90, 640][k];
        const n = ctx.createBufferSource();
        n.buffer = noise;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 2500;
        n.connect(hp);
        env(o, 0.002, 0.18, 0.025, t).connect(out);
        env(hp, 0.002, 0.25, 0.02, t).connect(out);
        o.start(t);
        o.stop(t + 0.04);
        n.start(t, k * 0.1, 0.04);
      }
      break;
    }
    case 'tick': {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = 2400;
      env(o, 0.001, 0.25, 0.018).connect(out);
      o.start(at);
      o.stop(at + 0.03);
      break;
    }
    case 'pop': {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(720, at);
      o.frequency.exponentialRampToValueAtTime(180, at + 0.09);
      env(o, 0.003, 0.5, 0.09).connect(out);
      o.start(at);
      o.stop(at + 0.12);
      break;
    }
    case 'rise': {
      const t0 = Math.max(0, at - 1.1);
      const n = ctx.createBufferSource();
      n.buffer = noise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 3;
      bp.frequency.setValueAtTime(400, t0);
      bp.frequency.exponentialRampToValueAtTime(6000, at);
      n.connect(bp);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.35, at - 0.02);
      g.gain.linearRampToValueAtTime(0, at);
      bp.connect(g);
      g.connect(out);
      n.start(t0, 0, at - t0 + 0.01);
      break;
    }
  }
}

/** Sound effects for comp time [start, end), or null when there are none. */
export async function renderSfx(project: Project, start: number, end: number): Promise<AudioBuffer | null> {
  const events = (project.soundtrack?.sfx ?? []).filter(e => e.t >= start - 0.1 && e.t < end + 1.2);
  if (!events.length) return null;
  const len = Math.max(1, Math.round((end - start) * RATE));
  const ctx = new OfflineAudioContext(2, len, RATE);
  const noise = noiseBuffer(ctx, 2);
  for (const ev of events) schedule(ctx, ev, ev.t - start, noise);
  return ctx.startRendering();
}

/** Adds `b` into `a` (same rate), in place. */
export function mixInto(a: AudioBuffer, b: AudioBuffer | null) {
  if (!b) return;
  for (let c = 0; c < a.numberOfChannels; c++) {
    const x = a.getChannelData(c), y = b.getChannelData(Math.min(c, b.numberOfChannels - 1));
    const n = Math.min(x.length, y.length);
    for (let i = 0; i < n; i++) x[i] += y[i];
  }
}

/** 32-bit float WAV, which ffmpeg reads natively. */
export function encodeWav(buf: AudioBuffer) {
  const ch = buf.numberOfChannels, n = buf.length;
  const bytes = 44 + n * ch * 4;
  const dv = new DataView(new ArrayBuffer(bytes));
  const str = (o: number, s: string) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); dv.setUint32(4, bytes - 8, true); str(8, 'WAVE'); str(12, 'fmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 3, true); dv.setUint16(22, ch, true);
  dv.setUint32(24, buf.sampleRate, true); dv.setUint32(28, buf.sampleRate * ch * 4, true);
  dv.setUint16(32, ch * 4, true); dv.setUint16(34, 32, true); str(36, 'data'); dv.setUint32(40, n * ch * 4, true);
  const data = Array.from({length: ch}, (_, c) => buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++, o += 4) dv.setFloat32(o, data[c][i], true);
  return new Blob([dv.buffer], {type: 'audio/wav'});
}
