/**
 * Footage analysis for Auto Edit. Uses ffmpeg (and whisper.cpp when it is
 * installed); Node built-ins only.
 *
 *   speech   – 20 ms loudness envelope, then speech regions by adaptive
 *              hysteresis (the gaps between them are the pauses to cut).
 *   scenes   – camera cuts already in the footage (frame-difference peaks).
 *   focus    – where the subject is (motion + skin tone, upper-frame bias),
 *              overall and per scene: punch-ins zoom towards this point.
 *   words    – word-level transcript from whisper.cpp, if available.
 */
import {spawn, spawnSync} from 'node:child_process';
import {createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync} from 'node:fs';
import path from 'node:path';

const RATE = 16000;
const HOP = 0.02; // envelope resolution, seconds

function run(cmd, args, onStderr) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, {stdio: ['ignore', 'pipe', 'pipe']});
    const out = [];
    let err = '';
    p.stdout.on('data', d => out.push(d));
    p.stderr.on('data', d => {
      err = (err + d).slice(-6000);
      onStderr?.(String(d));
    });
    p.on('error', reject);
    p.on('close', code => (code === 0 ? resolve(Buffer.concat(out)) : reject(new Error(`${path.basename(cmd)} exited ${code}: ${err.trim().split('\n').slice(-4).join(' ')}`))));
  });
}

const pct = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * (sorted.length - 1))))];

/** dB envelope (one value per 20 ms) of 16 kHz mono s16 PCM. */
function envelope(pcm) {
  const n = Math.floor(pcm.length / 2);
  const hop = Math.round(RATE * HOP);
  const env = new Float32Array(Math.ceil(n / hop));
  for (let f = 0; f < env.length; f++) {
    let s = 0;
    const a = f * hop, b = Math.min(n, a + hop);
    for (let i = a; i < b; i++) {
      const v = pcm.readInt16LE(i * 2) / 32768;
      s += v * v;
    }
    env[f] = 10 * Math.log10(s / Math.max(1, b - a) + 1e-10);
  }
  return env;
}

/** Speech regions [start, end] in seconds, by hysteresis between an adaptive noise floor and the speech level. */
export function speechRegions(env) {
  const sorted = Array.from(env).filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return {regions: [], floor: -90, level: -90};
  const floor = pct(sorted, 0.1), level = pct(sorted, 0.95);
  const span = Math.max(12, level - floor);
  const on = floor + span * 0.38, off = floor + span * 0.26;
  const regions = [];
  let start = -1, quiet = 0;
  const hang = Math.round(0.1 / HOP); // stay "speaking" through 100 ms dips
  for (let f = 0; f < env.length; f++) {
    const v = env[f];
    if (start < 0) {
      if (v > on) {
        // back up to where the word actually began
        let s = f;
        while (s > 0 && env[s - 1] > off) s--;
        start = s;
        quiet = 0;
      }
    } else if (v < off) {
      if (++quiet > hang) {
        regions.push([start * HOP, (f - quiet + 1) * HOP]);
        start = -1;
      }
    } else quiet = 0;
  }
  if (start >= 0) regions.push([start * HOP, env.length * HOP]);
  // merge tiny gaps, drop clicks
  const merged = [];
  for (const r of regions) {
    const last = merged[merged.length - 1];
    if (last && r[0] - last[1] < 0.08) last[1] = r[1];
    else merged.push(r);
  }
  return {regions: merged.filter(r => r[1] - r[0] >= 0.08).map(r => [+r[0].toFixed(3), +r[1].toFixed(3)]), floor: +floor.toFixed(1), level: +level.toFixed(1)};
}

/** Scene cuts and subject position from 4 fps 64×36 thumbnails. */
function visual(raw, w, h, fps) {
  const px = w * h, fsz = px * 3;
  const n = Math.floor(raw.length / fsz);
  const luma = new Float32Array(n * px);
  const skin = new Float32Array(n * px);
  for (let f = 0; f < n; f++)
    for (let i = 0; i < px; i++) {
      const o = f * fsz + i * 3, r = raw[o], g = raw[o + 1], b = raw[o + 2];
      luma[f * px + i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      skin[f * px + i] = r > 80 && g > 35 && b > 20 && r > g && r > b && r - Math.min(g, b) > 12 && Math.abs(r - g) > 8 ? 1 : 0;
    }
  // Scene cuts: mean absolute luma difference, peak-picked against its local median.
  const diff = [0];
  for (let f = 1; f < n; f++) {
    let s = 0;
    for (let i = 0; i < px; i++) s += Math.abs(luma[f * px + i] - luma[(f - 1) * px + i]);
    diff.push(s / px);
  }
  const cuts = [];
  for (let f = 1; f < n; f++) {
    const win = diff.slice(Math.max(1, f - 6), Math.min(n, f + 7)).sort((a, b) => a - b);
    const med = win[Math.floor(win.length / 2)] || 0;
    if (diff[f] > 18 && diff[f] > med * 3 + 6 && (!cuts.length || f / fps - cuts[cuts.length - 1] > 0.5)) cuts.push(+(f / fps).toFixed(3));
  }
  const focusOf = (f0, f1) => {
    if (f1 - f0 < 1) return {x: 0.5, y: 0.42};
    const wgt = new Float32Array(px);
    for (let i = 0; i < px; i++) {
      let m = 0, m2 = 0, sk = 0;
      for (let f = f0; f < f1; f++) {
        const v = luma[f * px + i];
        m += v;
        m2 += v * v;
        sk += skin[f * px + i];
      }
      const k = f1 - f0;
      const sd = Math.sqrt(Math.max(0, m2 / k - (m / k) ** 2));
      const y = Math.floor(i / w) / h;
      const prior = y < 0.08 ? 0.3 : y > 0.85 ? 0.35 : 1 - Math.abs(y - 0.4) * 0.6;
      wgt[i] = (Math.min(1, sd / 20) * 0.55 + (sk / k) * 0.45) * prior;
    }
    const sorted = Array.from(wgt).sort((a, b) => b - a);
    const thr = Math.max(1e-3, sorted[Math.floor(px * 0.06)]);
    let sx = 0, sy = 0, sw = 0;
    for (let i = 0; i < px; i++)
      if (wgt[i] >= thr) {
        sx += ((i % w) + 0.5) * wgt[i];
        sy += (Math.floor(i / w) + 0.5) * wgt[i];
        sw += wgt[i];
      }
    if (!sw) return {x: 0.5, y: 0.42};
    // Faces sit above the centre of mass of a talking body: aim a little higher.
    return {x: +(sx / sw / w).toFixed(3), y: +Math.max(0.2, sy / sw / h - 0.06).toFixed(3)};
  };
  const bounds = [0, ...cuts.map(t => Math.round(t * fps)), n];
  const scenes = [];
  for (let i = 0; i + 1 < bounds.length; i++) scenes.push({start: +(bounds[i] / fps).toFixed(3), end: +(bounds[i + 1] / fps).toFixed(3), focus: focusOf(bounds[i], bounds[i + 1])});
  return {cuts, scenes, focus: focusOf(0, n), motion: diff.map(d => +d.toFixed(1))};
}

// ---------------------------------------------------------------------------
// whisper.cpp
// ---------------------------------------------------------------------------
export const MODELS = {
  'base.en': {file: 'ggml-base.en.bin', size: 147964211, label: 'Base (English) · 148 MB · fast'},
  'small.en': {file: 'ggml-small.en.bin', size: 487614201, label: 'Small (English) · 488 MB · more accurate'},
  base: {file: 'ggml-base.bin', size: 147951465, label: 'Base (multilingual) · 148 MB'},
};
const MODEL_URL = f => `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${f}`;

export function whisperInfo(dataDir) {
  const modelDir = path.join(dataDir, 'models');
  let bin = process.env.WHISPER_CLI || null;
  if (!bin) {
    const local = [path.join(dataDir, 'whisper', 'whisper-cli'), path.join(dataDir, 'whisper', 'whisper-cli.exe')].find(existsSync);
    bin = local || ['whisper-cli', 'whisper-cpp', 'whisper'].find(b => {
      const r = spawnSync(b, ['--help'], {encoding: 'utf8'});
      return !r.error && /whisper|--model/i.test((r.stdout || '') + (r.stderr || ''));
    }) || null;
  }
  const models = Object.entries(MODELS)
    .map(([id, m]) => ({id, ...m, path: path.join(modelDir, m.file)}))
    .map(m => ({...m, installed: existsSync(m.path) && statSync(m.path).size > m.size * 0.9}));
  const envModel = process.env.WHISPER_MODEL && existsSync(process.env.WHISPER_MODEL) ? process.env.WHISPER_MODEL : null;
  const model = envModel || models.find(m => m.installed)?.path || null;
  return {bin, model, modelDir, models: models.map(({id, label, installed, size}) => ({id, label, installed, size})), ready: Boolean(bin && model)};
}

const downloads = new Map();
export function downloadStatus(id) {
  return downloads.get(id) || null;
}
/** Downloads a ggml model from Hugging Face into .studio-data/models (one-time). */
export function downloadModel(dataDir, id) {
  const m = MODELS[id];
  if (!m) throw new Error('unknown model');
  const cur = downloads.get(id);
  if (cur && !cur.done) return cur;
  const dir = path.join(dataDir, 'models');
  mkdirSync(dir, {recursive: true});
  const st = {id, got: 0, total: m.size, done: false, error: null};
  downloads.set(id, st);
  (async () => {
    const tmp = path.join(dir, `${m.file}.part`);
    try {
      const r = await fetch(MODEL_URL(m.file), {redirect: 'follow'});
      if (!r.ok || !r.body) throw new Error(`download failed: HTTP ${r.status}`);
      st.total = Number(r.headers.get('content-length')) || m.size;
      const ws = createWriteStream(tmp);
      for await (const chunk of r.body) {
        st.got += chunk.length;
        if (!ws.write(chunk)) await new Promise(res => ws.once('drain', res));
      }
      await new Promise((res, rej) => ws.end(err => (err ? rej(err) : res())));
      renameSync(tmp, path.join(dir, m.file));
      st.done = true;
    } catch (e) {
      rmSync(tmp, {force: true});
      st.error = String(e.message || e);
      st.done = true;
    }
  })();
  return st;
}

/** Word-level transcript: whisper.cpp with one word per segment. */
async function transcribe(info, wav, outPrefix, onProgress) {
  const args = ['-m', info.model, '-f', wav, '-ml', '1', '-sow', '-oj', '-of', outPrefix, '-pp', '-t', String(Math.max(2, Math.min(8, (await import('node:os')).cpus().length)))];
  if (!/\.en\.bin$/.test(info.model)) args.push('-l', 'auto');
  await run(info.bin, args, s => {
    const m = /progress\s*=\s*(\d+)%/.exec(s);
    if (m) onProgress(Number(m[1]) / 100);
  });
  const j = JSON.parse(readFileSync(`${outPrefix}.json`, 'utf8'));
  const words = [];
  let depth = 0; // inside "(upbeat music)" / "[MUSIC]" sound tags, which whisper splits into words
  for (const seg of j.transcription || []) {
    const text = String(seg.text || '').trim();
    if (!text) continue;
    const opens = (text.match(/[([]/g) || []).length, closes = (text.match(/[)\]]/g) || []).length;
    const tagged = depth > 0 || opens > 0;
    depth = Math.max(0, depth + opens - closes);
    if (tagged || /^[♪♫*]+$/.test(text)) continue;
    const a = (seg.offsets?.from ?? 0) / 1000, b = (seg.offsets?.to ?? 0) / 1000;
    // whisper sometimes glues punctuation-only tokens: attach to previous word
    if (/^[.,!?;:'"…-]+$/.test(text) && words.length) {
      words[words.length - 1].w += text;
      words[words.length - 1].end = b;
      continue;
    }
    words.push({w: text, start: +a.toFixed(3), end: +Math.max(a + 0.05, b).toFixed(3)});
  }
  return words;
}

// ---------------------------------------------------------------------------
// Job
// ---------------------------------------------------------------------------
const jobs = new Map();
export const ANALYSIS_VERSION = 3;

export function analysisStatus(item) {
  return jobs.get(item.id) || null;
}

export function startAnalysis({item, dataDir, ffmpeg, transcribe: wantWords = true, force = false}) {
  const cache = path.join(path.dirname(item.path), `${item.id}.analysis.json`);
  const existing = jobs.get(item.id);
  if (existing && !existing.done) return existing;
  if (!force && existsSync(cache)) {
    const result = JSON.parse(readFileSync(cache, 'utf8'));
    const whisperNow = whisperInfo(dataDir).ready;
    if (result.version === ANALYSIS_VERSION && (result.transcript !== 'none' || !wantWords || !whisperNow)) {
      const j = {id: item.id, done: true, phase: 'cached', progress: 1, result, error: null};
      jobs.set(item.id, j);
      return j;
    }
  }
  const job = {id: item.id, done: false, phase: 'Reading audio', progress: 0, result: null, error: null};
  jobs.set(item.id, job);
  (async () => {
    const tmp = path.join(dataDir, 'tmp');
    mkdirSync(tmp, {recursive: true});
    const wav = path.join(tmp, `${item.id}.16k.wav`);
    try {
      const dur = item.probe?.duration || 0;
      const t0 = Date.now();
      let words = [];
      let env = new Float32Array(0);
      if (item.probe?.hasAudio) {
        await run(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', item.path, '-vn', '-ac', '1', '-ar', String(RATE), '-c:a', 'pcm_s16le', wav]);
        const pcm = readFileSync(wav).subarray(44);
        env = envelope(pcm);
      }
      job.progress = 0.1;
      job.phase = 'Finding speech and pauses';
      const speech = speechRegions(env);
      job.phase = 'Finding cuts and the subject';
      const W = 64, H = 36, VF = 4;
      const raw = await run(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-i', item.path, '-an', '-vf', `fps=${VF},scale=${W}:${H}:flags=area,format=rgb24`, '-f', 'rawvideo', 'pipe:1'], s => {
        const m = /time=(\d+):(\d+):([\d.]+)/.exec(s);
        if (m && dur) job.progress = 0.1 + 0.2 * Math.min(1, (+m[1] * 3600 + +m[2] * 60 + +m[3]) / dur);
      });
      const vis = visual(raw, W, H, VF);
      job.progress = 0.3;
      const wi = whisperInfo(dataDir);
      let transcript = 'none';
      if (wantWords && wi.ready && item.probe?.hasAudio) {
        job.phase = 'Transcribing (whisper.cpp)';
        words = await transcribe(wi, wav, path.join(tmp, `${item.id}.words`), p => (job.progress = 0.3 + 0.68 * p));
        transcript = 'whisper';
      }
      const result = {
        version: ANALYSIS_VERSION,
        duration: dur,
        fps: item.probe?.fps || 30,
        width: item.probe?.width || 0,
        height: item.probe?.height || 0,
        hop: HOP,
        envelope: Array.from(env, v => Math.round(Math.max(-90, v))),
        speech: speech.regions,
        noiseFloor: speech.floor,
        speechLevel: speech.level,
        cuts: vis.cuts,
        scenes: vis.scenes,
        focus: vis.focus,
        transcript,
        words,
        seconds: (Date.now() - t0) / 1000,
      };
      writeFileSync(cache, JSON.stringify(result));
      job.result = result;
      job.progress = 1;
      job.phase = 'done';
    } catch (e) {
      job.error = String(e.message || e);
    } finally {
      rmSync(wav, {force: true});
      job.done = true;
    }
  })();
  return job;
}
