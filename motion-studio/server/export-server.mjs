#!/usr/bin/env node
/**
 * Motion Studio local server.
 *
 * - Serves the built app (dist/).
 * - Keeps your ORIGINAL media files on disk so exports never re-use a browser-decoded copy.
 * - Encodes exports with native ffmpeg: Apple ProRes 422 HQ / 4444 XQ, Avid DNxHR HQX,
 *   H.264 and H.265/HEVC MP4.
 *
 * Two export modes:
 *   overlay   – the browser renders only the motion graphics (RGBA with transparency) and
 *               ffmpeg composites them over the untouched original video, decoded at full
 *               bit depth. Your footage pixels never pass through the browser.
 *   composite – the browser renders complete frames (needed when effects such as glass,
 *               blur or transitions process the footage itself) and ffmpeg encodes them.
 *
 * Run:  node server/export-server.mjs  [--port 5181] [--dev] [--open]
 */
import {spawn, spawnSync} from 'node:child_process';
import {createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {EventEmitter} from 'node:events';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {analysisStatus, downloadModel, downloadStatus, startAnalysis, whisperInfo} from './analyze.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const argVal = (name, d) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : d;
};
const PORT = Number(argVal('--port', process.env.PORT || 5181));
const DEV = args.includes('--dev');
const DATA = path.resolve(argVal('--data', process.env.MOTION_STUDIO_DATA || path.join(ROOT, '.studio-data')));
const MEDIA_DIR = path.join(DATA, 'media');
const LUT_DIR = path.join(DATA, 'luts');
const EXPORT_DIR = path.resolve(argVal('--exports', process.env.MOTION_STUDIO_EXPORTS || path.join(ROOT, 'exports')));
const DIST = path.join(ROOT, 'dist');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const FFPROBE = process.env.FFPROBE || 'ffprobe';

for (const d of [MEDIA_DIR, EXPORT_DIR]) mkdirSync(d, {recursive: true});

// ---------------------------------------------------------------------------
// ffmpeg capability check
// ---------------------------------------------------------------------------
function checkFfmpeg() {
  const v = spawnSync(FFMPEG, ['-hide_banner', '-version'], {encoding: 'utf8'});
  if (v.error) return {ok: false, version: null, encoders: {}};
  const enc = spawnSync(FFMPEG, ['-hide_banner', '-encoders'], {encoding: 'utf8'}).stdout || '';
  const has = name => new RegExp(`\\s${name}\\s`).test(enc);
  return {
    ok: true,
    version: (v.stdout.split('\n')[0] || '').replace('ffmpeg version ', ''),
    encoders: {prores_ks: has('prores_ks'), dnxhd: has('dnxhd'), libx264: has('libx264'), libx265: has('libx265'), aac: has('aac'), pcm_s24le: has('pcm_s24le')},
  };
}
const FF = checkFfmpeg();

// ---------------------------------------------------------------------------
// Media library (originals on disk)
// ---------------------------------------------------------------------------
const INDEX_FILE = path.join(DATA, 'media.json');
const media = new Map(existsSync(INDEX_FILE) ? Object.entries(JSON.parse(readFileSync(INDEX_FILE, 'utf8'))) : []);
const saveIndex = () => writeFileSync(INDEX_FILE, JSON.stringify(Object.fromEntries(media), null, 2));

function probe(file) {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', file], {encoding: 'utf8', maxBuffer: 16 << 20});
  if (r.status !== 0) throw new Error(`ffprobe failed: ${r.stderr}`);
  const j = JSON.parse(r.stdout);
  const v = j.streams.find(s => s.codec_type === 'video');
  const a = j.streams.find(s => s.codec_type === 'audio');
  const rate = s => {
    if (!s) return 0;
    const [n, d] = String(s).split('/').map(Number);
    return d ? n / d : n;
  };
  let width = v?.width ?? 0, height = v?.height ?? 0;
  const rot = Number(v?.tags?.rotate ?? v?.side_data_list?.find(x => x.rotation !== undefined)?.rotation ?? 0);
  if (Math.abs(rot) === 90 || Math.abs(rot) === 270) [width, height] = [height, width];
  return {
    width,
    height,
    fps: rate(v?.avg_frame_rate) || rate(v?.r_frame_rate) || 30,
    duration: Number(j.format?.duration ?? v?.duration ?? 0),
    codec: v?.codec_name ?? null,
    profile: v?.profile ?? null,
    pixFmt: v?.pix_fmt ?? null,
    bitDepth: Number(v?.bits_per_raw_sample) || (/(10|12)le/.test(v?.pix_fmt || '') ? Number(/(10|12)le/.exec(v.pix_fmt)[1]) : 8),
    hasAudio: Boolean(a),
    audioCodec: a?.codec_name ?? null,
    audioRate: Number(a?.sample_rate ?? 0),
    audioChannels: Number(a?.channels ?? 0),
    colorPrimaries: v?.color_primaries ?? null,
    colorTransfer: v?.color_transfer ?? null,
    colorSpace: v?.color_space ?? null,
  };
}

// ---------------------------------------------------------------------------
// Export formats
// ---------------------------------------------------------------------------
const FORMATS = {
  prores422hq: {ext: 'mov', label: 'Apple ProRes 422 HQ', video: () => ['-c:v', 'prores_ks', '-profile:v', '3', '-vendor', 'apl0', '-bits_per_mb', '8000'], pix: () => 'yuv422p10le', ov: 'yuv422p10', audio: ['-c:a', 'pcm_s24le']},
  prores4444xq: {
    ext: 'mov',
    label: 'Apple ProRes 4444 XQ',
    video: alpha => ['-c:v', 'prores_ks', '-profile:v', '5', '-vendor', 'apl0', ...(alpha ? ['-alpha_bits', '16'] : [])],
    pix: alpha => (alpha ? 'yuva444p10le' : 'yuv444p10le'),
    ov: 'yuv444p10',
    audio: ['-c:a', 'pcm_s24le'],
  },
  dnxhrhqx: {ext: 'mov', label: 'Avid DNxHR HQX', video: () => ['-c:v', 'dnxhd', '-profile:v', 'dnxhr_hqx'], pix: () => 'yuv422p10le', ov: 'yuv422p10', audio: ['-c:a', 'pcm_s24le']},
  h264: {
    ext: 'mp4',
    label: 'H.264 MP4',
    video: (_a, mbps) => ['-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-b:v', `${mbps}M`, '-maxrate', `${Math.round(mbps * 1.5)}M`, '-bufsize', `${mbps * 2}M`, '-g', '60', '-bf', '2', '-movflags', '+faststart'],
    pix: () => 'yuv420p',
    ov: 'yuv420',
    audio: ['-c:a', 'aac', '-b:a', '320k', '-ar', '48000'],
  },
  hevc: {
    ext: 'mp4',
    label: 'H.265/HEVC MP4 (10-bit)',
    video: (_a, mbps) => ['-c:v', 'libx265', '-preset', 'slow', '-tag:v', 'hvc1', '-b:v', `${mbps}M`, '-x265-params', `vbv-maxrate=${Math.round(mbps * 1500)}:vbv-bufsize=${mbps * 2000}:keyint=60:log-level=error`, '-movflags', '+faststart'],
    pix: () => 'yuv420p10le',
    ov: 'yuv420p10',
    audio: ['-c:a', 'aac', '-b:a', '320k', '-ar', '48000'],
  },
};

function fpsArg(fps) {
  const known = {23.976: '24000/1001', 29.97: '30000/1001', 59.94: '60000/1001', 47.952: '48000/1001', 119.88: '120000/1001'};
  for (const [k, v] of Object.entries(known)) if (Math.abs(fps - Number(k)) < 0.01) return v;
  return String(Math.round(fps * 1000) / 1000);
}

const BT709 = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
const toYuv = pix => `scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=${pix}`;

const num = v => (Math.round(Number(v) * 1e6) / 1e6).toString();
/** Escapes a path for use inside a quoted filtergraph option. */
const fpath = f => `'${f.replace(/\\/g, '/').replace(/'/g, "'\\''").replace(/:/g, '\\:')}'`;

/**
 * Video chain for the base clip in overlay mode, applied to the untouched
 * original at 10/16-bit:
 *   select   – keep only the frames of each kept segment (jump cuts),
 *   setpts   – close the gaps,
 *   lut3d    – the colour look (same maths as the preview, baked to a .cube),
 *   zoompan  – per-frame punch-in zoom towards the subject (piecewise in output time),
 *   noise    – film grain (before the zoom; see below).
 */
function baseChain(job, W, H) {
  const F = fpsArg(job.fps);
  const fps = job.fps;
  const h = 0.5 / fps;
  const b = job.base || {segments: [{in: job.rangeStart, out: job.rangeStart + job.duration, zoom: 1}]};
  const seek = job.baseSeek || 0;
  const segs = (b.segments.length ? b.segments : [{in: 0, out: job.duration, zoom: 1}]).map(s => ({...s, in: s.in - seek, out: s.out - seek}));
  const parts = [`[0:v]setpts=PTS-STARTPTS,fps=${F}`];
  const plain = segs.length === 1 && Math.abs(segs[0].in - 0) < 1e-6 && !segs[0].zoomEnd && segs[0].zoom === 1;
  if (!plain) {
    const sel = segs.map(s => `gte(t,${num(s.in - h)})*lt(t,${num(s.out - h)})`).join('+');
    parts.push(`select='${sel}'`, `setpts=N/(${F})/TB`);
  }
  parts.push(`scale=${W}:${H}:flags=lanczos+accurate_rnd+full_chroma_int,setsar=1`);
  if (b.cubeFile) {
    parts.push('scale=in_color_matrix=bt709:in_range=tv:flags=accurate_rnd+full_chroma_int,format=gbrp16le', `lut3d=file=${fpath(b.cubeFile)}:interp=tetrahedral`);
  }
  parts.push('scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv444p10le');
  // Grain before the zoom: ffmpeg 6.1's noise filter corrupts memory when its
  // input size changes every frame (as it does during a push-in).
  if (b.grain > 0.001) parts.push(`noise=alls=${Math.max(1, Math.round(b.grain * 9))}:allf=t`);
  // Zoom as a function of output time.
  let t = 0;
  const terms = [];
  for (const s of segs) {
    const d = s.out - s.in;
    const z0 = s.zoom ?? 1, z1 = s.zoomEnd ?? z0;
    if (Math.abs(z0 - 1) > 1e-4 || Math.abs(z1 - 1) > 1e-4) {
      const ramp = Math.abs(z1 - z0) > 1e-5 ? `${num(z0 - 1)}+${num(z1 - z0)}*(t-${num(t)})/${num(d)}` : num(z0 - 1);
      terms.push(`gte(t,${num(t - h)})*lt(t,${num(t + d - h)})*(${ramp})`);
    }
    t += d;
  }
  if (terms.length) {
    // zoompan keeps a fixed output size. (scale with eval=frame resized the
    // frame every frame of a push-in, which makes ffmpeg 6.1 rebuild the
    // graph per frame and intermittently corrupt memory.) Same crop maths as
    // the preview: window of iw/zoom centred on the subject, clamped.
    const Z = `(1+${terms.join('+').replace(/\bt\b/g, 'it')})`;
    const fx = num(b.focus?.x ?? 0.5), fy = num(b.focus?.y ?? 0.5);
    parts.push(`zoompan=z='${Z}':x='clip(${fx}*iw-iw/zoom/2,0,iw-iw/zoom)':y='clip(${fy}*ih-ih/zoom/2,0,ih-ih/zoom)':d=1:s=${W}x${H}:fps=${F}`);
  }
  return parts.join(',');
}

/** Dialogue: each kept segment trimmed with 4 ms fades, joined back to back. */
function audioChain(idx, au, seek = 0) {
  const segs = (au.segments?.length ? au.segments : [{in: au.trimIn ?? 0, out: (au.trimIn ?? 0) + au.duration}]).map(s => ({in: s.in - seek, out: s.out - seek}));
  const n = segs.length;
  const f = 0.004;
  let g = `[${idx}:a]aresample=48000,aformat=channel_layouts=stereo${n > 1 ? `,asplit=${n}${segs.map((_, i) => `[as${i}]`).join('')}` : '[as0]'};`;
  segs.forEach((s, i) => {
    const d = s.out - s.in;
    g += `[as${i}]atrim=start=${num(s.in)}:end=${num(s.out)},asetpts=PTS-STARTPTS,afade=t=in:d=${f},afade=t=out:st=${num(Math.max(0, d - f))}:d=${f}[ag${i}];`;
  });
  g += n > 1 ? `${segs.map((_, i) => `[ag${i}]`).join('')}concat=n=${n}:v=0:a=1[dlg0]` : `[ag0]anull[dlg0]`;
  const delayMs = Math.max(0, Math.round((au.offset || 0) * 1000));
  g += `;[dlg0]adelay=${delayMs}:all=1,volume=${au.volume ?? 1},apad[dlg]`;
  return g;
}

/** Build the ffmpeg command line for an export job. */
function buildArgs(job, outFile) {
  const fmt = FORMATS[job.format];
  const {width: W, height: H, fps} = job;
  const alpha = Boolean(job.alpha) && job.format === 'prores4444xq';
  const pix = fmt.pix(alpha);
  const a = ['-hide_banner', '-y', '-loglevel', 'error', '-stats_period', '1'];
  const rawIn = ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-framerate', fpsArg(fps), '-i', 'pipe:0'];
  let filter;
  let inputs = 0;
  if (job.mode === 'overlay') {
    const base = media.get(job.baseMediaId);
    if (!base) throw new Error('Base media not found on server');
    const first = job.base?.segments?.[0]?.in ?? 0;
    job.baseSeek = Math.max(0, Math.floor(first - 1));
    if (job.baseSeek > 0) a.push('-ss', String(job.baseSeek));
    a.push('-i', base.path);
    a.push(...rawIn);
    inputs = 2;
    filter =
      `${baseChain(job, W, H)}[base];` +
      `[1:v]scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuva444p10le[ov];` +
      `[base][ov]overlay=format=yuv444p10:eof_action=pass:shortest=0,format=${pix}[v]`;
  } else {
    a.push(...rawIn);
    inputs = 1;
    filter = `[0:v]${toYuv(pix)}[v]`;
  }
  const buses = [];
  if (job.audio) {
    const src = media.get(job.audio.mediaId);
    if (src && src.probe?.hasAudio) {
      const seek = Math.max(0, Math.floor((job.audio.segments?.[0]?.in ?? 0) - 1));
      if (seek > 0) a.push('-ss', String(seek));
      a.push('-i', src.path);
      filter += ';' + audioChain(inputs, job.audio, seek);
      buses.push('dlg');
      inputs++;
    }
  }
  for (const key of ['music', 'sfx']) {
    const st = job[key] && media.get(job[key].mediaId);
    if (!st) continue;
    a.push('-i', st.path);
    filter += `;[${inputs}:a]aresample=48000,aformat=channel_layouts=stereo,apad[${key}0]`;
    inputs++;
    if (key === 'music' && job.music.duck && buses.includes('dlg')) {
      // Duck the bed whenever the dialogue is speaking.
      filter += `;[dlg]asplit=2[dlg][dlgsc];[music0][dlgsc]sidechaincompress=threshold=0.02:ratio=8:attack=40:release=450:makeup=1[music]`;
    } else filter += `;[${key}0]anull[${key}]`;
    buses.push(key);
  }
  let audioMap = null;
  if (buses.length) {
    let mix = buses.length > 1 ? `;${buses.map(b => `[${b}]`).join('')}amix=inputs=${buses.length}:normalize=0:duration=longest[mix]` : `;[${buses[0]}]anull[mix]`;
    if (job.loudness != null) mix += `;[mix]loudnorm=I=${Number(job.loudness)}:TP=-1.5:LRA=11,aresample=48000[aout]`;
    else mix += ';[mix]anull[aout]';
    filter += mix;
    audioMap = '[aout]';
  }
  a.push('-filter_complex', filter, '-map', '[v]');
  if (audioMap) a.push('-map', audioMap, ...fmt.audio);
  a.push('-t', String(job.duration));
  a.push(...fmt.video(alpha, job.bitrate || 50), '-pix_fmt', pix, ...BT709, '-r', fpsArg(fps));
  a.push('-metadata', `comment=Exported by Motion Studio (${job.mode} mode)`);
  a.push(outFile);
  return a;
}

const jobs = new Map();

function startJob(body) {
  if (!FF.ok) throw new Error('ffmpeg is not installed or not on PATH');
  const fmt = FORMATS[body.format];
  if (!fmt) throw new Error(`Unknown format ${body.format}`);
  const W = Math.round(body.width), H = Math.round(body.height);
  if (!(W > 0 && H > 0)) throw new Error('Bad size');
  if (body.format === 'h264' && (W % 2 || H % 2)) throw new Error('H.264 needs even dimensions');
  const id = randomUUID();
  const safe = String(body.name || 'export').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'export';
  const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);
  const file = `${safe}_${body.format}_${W}x${H}_${stamp}.${fmt.ext}`;
  const out = path.join(EXPORT_DIR, file);
  const job = {...body, width: W, height: H, id, file, out, frames: 0, next: 0, turn: new EventEmitter(), done: false, error: null, log: ''};
  job.turn.setMaxListeners(0);
  if (job.base?.cube) {
    mkdirSync(LUT_DIR, {recursive: true});
    job.base.cubeFile = path.join(LUT_DIR, `${id}.cube`);
    writeFileSync(job.base.cubeFile, String(job.base.cube));
    delete job.base.cube;
  }
  if (job.mode === 'overlay' && !job.base) job.base = {segments: [{in: job.rangeStart, out: job.rangeStart + job.duration, zoom: 1}]};
  const argv = buildArgs(job, out);
  console.log(`[export ${id.slice(0, 8)}] ${FFMPEG} ${argv.join(' ')}`);
  const proc = spawn(FFMPEG, argv, {stdio: ['pipe', 'ignore', 'pipe']});
  job.proc = proc;
  proc.stderr.on('data', d => {
    job.log = (job.log + d.toString()).slice(-8000);
  });
  proc.stdin.on('error', e => {
    job.error = job.error || `ffmpeg input closed: ${e.message}`;
  });
  job.finished = new Promise(resolve => {
    proc.on('close', code => {
      job.done = true;
      // ffmpeg stops reading once it has encoded the requested duration, which
      // can be a frame or two before the browser finishes uploading: not an error.
      if (code === 0 && /input closed/.test(job.error || '')) job.error = null;
      if (!job.error && job.cancelled) job.error = 'export cancelled';
      if (code !== 0 && !job.cancelled) job.error = (job.error && !/input closed/.test(job.error) ? job.error : null) || `ffmpeg exited with code ${code}: ${job.log.trim().split('\n').slice(-6).join('\n')}`;
      job.turn.emit('advance'); // release any frame uploads still waiting their turn
      resolve();
    });
    proc.on('error', e => {
      job.done = true;
      job.error = String(e);
      resolve();
    });
  });
  jobs.set(id, job);
  return job;
}

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------
const MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon'};

function send(res, status, body, headers = {}) {
  const isObj = body !== null && typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(status, {'Content-Type': isObj ? 'application/json' : 'text/plain', ...cors(), ...headers});
  res.end(isObj ? JSON.stringify(body) : body);
}
const cors = () => (DEV ? {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS'} : {});

function readJson(req) {
  return new Promise((resolve, reject) => {
    let s = '';
    req.on('data', d => (s += d));
    req.on('end', () => {
      try {
        resolve(s ? JSON.parse(s) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function serveFile(req, res, file, download) {
  const st = statSync(file);
  const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const range = req.headers.range;
  const extra = download ? {'Content-Disposition': `attachment; filename="${path.basename(file)}"`} : {};
  if (range) {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    const start = m[1] ? Number(m[1]) : 0;
    const end = m[2] ? Number(m[2]) : st.size - 1;
    res.writeHead(206, {'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, ...cors(), ...extra});
    createReadStream(file, {start, end}).pipe(res);
  } else {
    res.writeHead(200, {'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', ...cors(), ...extra});
    createReadStream(file).pipe(res);
  }
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
async function handle(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = url.pathname;
  if (req.method === 'OPTIONS') return send(res, 204, '');

  if (p === '/api/health') return send(res, 200, {ok: true, whisper: whisperInfo(DATA), ffmpeg: FF, exportDir: EXPORT_DIR, formats: Object.fromEntries(Object.entries(FORMATS).map(([k, v]) => [k, v.label]))});

  // Upload an original media file (raw body). Streams to disk, then probes it.
  if (p === '/api/media' && req.method === 'POST') {
    const name = path.basename(url.searchParams.get('name') || 'media.bin').replace(/[^\w.\- ]+/g, '_');
    const id = randomUUID();
    const file = path.join(MEDIA_DIR, `${id}_${name}`);
    await new Promise((resolve, reject) => {
      const ws = createWriteStream(file);
      req.pipe(ws);
      ws.on('finish', resolve);
      ws.on('error', reject);
      req.on('error', reject);
    });
    let info;
    try {
      info = probe(file);
    } catch (e) {
      info = null;
      console.warn(String(e));
    }
    media.set(id, {id, name, path: file, probe: info, proxy: null});
    saveIndex();
    return send(res, 200, {id, probe: info});
  }

  let m;
  if ((m = /^\/api\/media\/([\w-]+)\/proxy$/.exec(p)) && req.method === 'POST') {
    const item = media.get(m[1]);
    if (!item) return send(res, 404, {error: 'not found'});
    const out = path.join(MEDIA_DIR, `${item.id}_proxy.mp4`);
    if (!existsSync(out)) {
      // Near-transparent, full-resolution H.264 proxy so the browser can preview (and composite)
      // codecs it cannot decode itself, e.g. ProRes or DNxHR.
      const r = spawnSync(FFMPEG, ['-hide_banner', '-y', '-loglevel', 'error', '-i', item.path, '-map', '0:v:0', '-map', '0:a:0?', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '10', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out], {encoding: 'utf8'});
      if (r.status !== 0) return send(res, 500, {error: r.stderr || 'proxy failed'});
    }
    item.proxy = out;
    saveIndex();
    return send(res, 200, {url: `/api/media/${item.id}/proxy.mp4`});
  }
  if ((m = /^\/api\/media\/([\w-]+)\/proxy\.mp4$/.exec(p))) {
    const item = media.get(m[1]);
    if (!item?.proxy || !existsSync(item.proxy)) return send(res, 404, 'no proxy');
    return serveFile(req, res, item.proxy);
  }
  if ((m = /^\/api\/media\/([\w-]+)\/original$/.exec(p))) {
    const item = media.get(m[1]);
    if (!item || !existsSync(item.path)) return send(res, 404, 'not found');
    return serveFile(req, res, item.path);
  }
  if ((m = /^\/api\/media\/([\w-]+)$/.exec(p)) && req.method === 'GET') {
    const item = media.get(m[1]);
    return item && existsSync(item.path) ? send(res, 200, {id: item.id, name: item.name, probe: item.probe}) : send(res, 404, {error: 'not found'});
  }

  // Auto Edit: analyse footage (speech, pauses, cuts, subject, transcript).
  if ((m = /^\/api\/media\/([\w-]+)\/analyze$/.exec(p)) && req.method === 'POST') {
    const item = media.get(m[1]);
    if (!item) return send(res, 404, {error: 'not found'});
    const body = await readJson(req);
    const j = startAnalysis({item, dataDir: DATA, ffmpeg: FFMPEG, transcribe: body.transcribe !== false, force: Boolean(body.force)});
    return send(res, 200, {done: j.done, phase: j.phase, progress: j.progress, error: j.error, result: j.done ? j.result : undefined});
  }
  if ((m = /^\/api\/media\/([\w-]+)\/analysis$/.exec(p))) {
    const item = media.get(m[1]);
    const j = item && analysisStatus(item);
    if (!j) return send(res, 404, {error: 'no analysis'});
    return send(res, 200, {done: j.done, phase: j.phase, progress: j.progress, error: j.error, result: j.done ? j.result : undefined});
  }
  if (p === '/api/whisper/download' && req.method === 'POST') {
    try {
      const st = downloadModel(DATA, (await readJson(req)).model || 'base.en');
      return send(res, 200, st);
    } catch (e) {
      return send(res, 400, {error: String(e.message || e)});
    }
  }
  if ((m = /^\/api\/whisper\/download\/([\w.-]+)$/.exec(p))) return send(res, 200, downloadStatus(m[1]) || {error: 'none'});

  if (p === '/api/export/start' && req.method === 'POST') {
    try {
      const job = startJob(await readJson(req));
      return send(res, 200, {jobId: job.id, file: job.file, mode: job.mode});
    } catch (e) {
      return send(res, 400, {error: String(e.message || e)});
    }
  }
  if ((m = /^\/api\/export\/([\w-]+)\/frame$/.exec(p)) && req.method === 'POST') {
    const job = jobs.get(m[1]);
    if (!job) return send(res, 404, {error: 'no job'});
    if (job.error || job.done) {
      req.resume();
      if (job.done && !job.error) return send(res, 200, {frames: job.frames, ended: true});
      return send(res, 500, {error: job.error || 'job finished'});
    }
    const expected = job.width * job.height * 4;
    // Frames may arrive on parallel connections; buffer each one, then write
    // them to ffmpeg strictly in index order.
    const index = Number(url.searchParams.get('i') ?? job.frames);
    const chunks = [];
    let got = 0;
    for await (const chunk of req) {
      got += chunk.length;
      if (got > expected) break;
      chunks.push(chunk);
    }
    if (got !== expected) return send(res, 400, {error: `frame size ${got} != ${expected}`});
    while (job.next !== index && !job.error) await new Promise(r => job.turn.once('advance', r));
    if (job.error) return send(res, 500, {error: job.error});
    for (const chunk of chunks) {
      if (job.done || job.error) break;
      // Never wait on a pipe ffmpeg has closed: race 'drain' against its exit.
      if (!job.proc.stdin.write(chunk)) await Promise.race([new Promise(r => job.proc.stdin.once('drain', r)), job.finished]);
    }
    job.next++;
    job.turn.emit('advance');
    if (job.error && !(job.done && /input closed/.test(job.error))) return send(res, 500, {error: job.error});
    job.frames++;
    return send(res, 200, {frames: job.frames});
  }
  if ((m = /^\/api\/export\/([\w-]+)\/finish$/.exec(p)) && req.method === 'POST') {
    const job = jobs.get(m[1]);
    if (!job) return send(res, 404, {error: 'no job'});
    if (!job.done) job.proc.stdin.end();
    await job.finished;
    if (job.error) return send(res, 500, {error: job.error});
    const size = statSync(job.out).size;
    console.log(`[export ${job.id.slice(0, 8)}] done → ${job.out} (${(size / 1e6).toFixed(1)} MB, ${job.frames} frames)`);
    return send(res, 200, {file: job.file, path: job.out, size, url: `/api/exports/${encodeURIComponent(job.file)}`});
  }
  if ((m = /^\/api\/export\/([\w-]+)\/cancel$/.exec(p)) && req.method === 'POST') {
    const job = jobs.get(m[1]);
    if (job && !job.done) {
      job.cancelled = true;
      job.proc.kill('SIGKILL');
      await job.finished;
      rmSync(job.out, {force: true});
    }
    return send(res, 200, {ok: true});
  }
  if ((m = /^\/api\/exports\/(.+)$/.exec(p))) {
    const file = path.join(EXPORT_DIR, path.basename(decodeURIComponent(m[1])));
    if (!existsSync(file)) return send(res, 404, 'not found');
    return serveFile(req, res, file, true);
  }

  // Static app
  if (req.method === 'GET' && existsSync(DIST)) {
    let file = path.join(DIST, decodeURIComponent(p));
    if (!file.startsWith(DIST)) return send(res, 403, 'forbidden');
    if (!existsSync(file) || statSync(file).isDirectory()) file = path.join(DIST, 'index.html');
    return serveFile(req, res, file);
  }
  return send(res, 404, DEV ? 'API server (dev). Open the Vite URL instead.' : 'Not found. Run `npm run build` first.');
}

http
  .createServer((req, res) => {
    handle(req, res).catch(e => {
      console.error(e);
      if (!res.headersSent) send(res, 500, {error: String(e.message || e)});
    });
  })
  .listen(PORT, '127.0.0.1', () => {
    console.log(`\n  Motion Studio server  →  http://localhost:${PORT}${DEV ? '  (API only, dev mode)' : ''}`);
    console.log(`  ffmpeg: ${FF.ok ? FF.version : 'NOT FOUND — install ffmpeg to export ProRes/DNxHR'}`);
    console.log(`  exports are written to ${EXPORT_DIR}\n`);
    if (args.includes('--open')) openBrowser(`http://localhost:${PORT}`);
  })
  .on('error', e => {
    if (e.code === 'EADDRINUSE') {
      // Already running (e.g. the launcher was double-clicked twice): just open it.
      console.log(`  Motion Studio is already running on port ${PORT}.`);
      if (args.includes('--open')) openBrowser(`http://localhost:${PORT}`);
      setTimeout(() => process.exit(0), 500);
    } else throw e;
  });

function openBrowser(url) {
  const [cmd, argv] =
    process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  const fallback = () => console.log(`  Open ${url} in your browser.`);
  try {
    const child = spawn(cmd, argv, {stdio: 'ignore', detached: true});
    child.on('error', fallback);
    child.unref();
  } catch {
    fallback();
  }
}
