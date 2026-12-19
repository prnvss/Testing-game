/**
 * ITU-R BS.1770 integrated loudness (LUFS), with the K-weighting filter and
 * the -70 LUFS absolute / -10 LU relative gates. Both reference channels
 * (Herman, Charlie) master to about -16 LUFS, which is also what YouTube and
 * Apple normalise speech towards.
 */

function biquad(x: Float32Array, b0: number, b1: number, b2: number, a1: number, a2: number) {
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v;
    y[i] = v;
  }
  return y;
}

/** K-weighting coefficients for any sample rate (bilinear transform of the BS.1770 analog prototypes). */
function kCoefs(fs: number) {
  // High shelf
  let f0 = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196;
  let K = Math.tan((Math.PI * f0) / fs);
  const Vh = Math.pow(10, G / 20), Vb = Math.pow(Vh, 0.4996667741545416);
  let a0 = 1 + K / Q + K * K;
  const shelf = [(Vh + (Vb * K) / Q + K * K) / a0, (2 * (K * K - Vh)) / a0, (Vh - (Vb * K) / Q + K * K) / a0, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0];
  // High pass
  f0 = 38.13547087602444; Q = 0.5003270373238773;
  K = Math.tan((Math.PI * f0) / fs);
  a0 = 1 + K / Q + K * K;
  const hp = [1, -2, 1, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0];
  return {shelf, hp};
}

export function integratedLoudness(channels: Float32Array[], fs: number) {
  const {shelf, hp} = kCoefs(fs);
  const w = channels.map(c => {
    const s = biquad(c, shelf[0], shelf[1], shelf[2], shelf[3], shelf[4]);
    return biquad(s, hp[0], hp[1], hp[2], hp[3], hp[4]);
  });
  const block = Math.round(0.4 * fs), hop = Math.round(0.1 * fs);
  const powers: number[] = [];
  const n = w[0]?.length ?? 0;
  for (let st = 0; st + block <= n; st += hop) {
    let z = 0;
    for (const c of w) {
      let s = 0;
      for (let i = st; i < st + block; i++) s += c[i] * c[i];
      z += s / block;
    }
    powers.push(z);
  }
  const lufs = (p: number) => -0.691 + 10 * Math.log10(p);
  const abs = powers.filter(p => lufs(p) > -70);
  if (!abs.length) return -Infinity;
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const rel = lufs(mean(abs)) - 10;
  const gated = abs.filter(p => lufs(p) > rel);
  return lufs(mean(gated.length ? gated : abs));
}

/** Scales a buffer in place to `target` LUFS with a -1 dBFS sample-peak ceiling (soft knee limiter). */
export function normalizeLoudness(buf: AudioBuffer, target: number) {
  const chans = Array.from({length: buf.numberOfChannels}, (_, c) => buf.getChannelData(c));
  const L = integratedLoudness(chans, buf.sampleRate);
  if (!Number.isFinite(L)) return;
  const gain = Math.pow(10, (target - L) / 20);
  const ceil = Math.pow(10, -1 / 20);
  for (const c of chans)
    for (let i = 0; i < c.length; i++) {
      let v = c[i] * gain;
      const a = Math.abs(v);
      if (a > ceil * 0.8) v = Math.sign(v) * (ceil * 0.8 + (ceil * 0.2) * Math.tanh((a - ceil * 0.8) / (ceil * 0.2)));
      c[i] = v;
    }
}
