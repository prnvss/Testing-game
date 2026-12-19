import {DEFAULT_COMP, createLayer} from '../engine/project';
import {editDuration, segmentStarts, sliceEdit} from '../engine/sequence';
import {NO_LOOK} from '../engine/look';
import {uid} from '../engine/random';
import type {AutoEditReport, EditDecision, EditSegment, Layer, MediaAsset, Params, Project, SoundtrackEvent} from '../engine/types';
import {phoneRect} from '../presets/studio';
import type {EditStyle} from './styles';
import {EMPHASIS, FILLERS, endsSentence, headline, norm, numberAt, ordinalAt} from './transcript';
import type {Analysis, Word} from './types';

/**
 * The Auto Edit director. It turns footage analysis into an ordinary,
 * editable project: one A-roll layer holding the cut list, graphics layers,
 * a look and a soundtrack. Each choice is recorded with the reason for it.
 *
 * Passes, in order (each mirrors a step a human editor takes):
 *   1. Tighten: drop pauses, filler words and restarted sentences.
 *   2. Pace: split long shots at natural breaks (faster in the hook).
 *   3. Reframe: alternate wide / punch-in on every cut so jump cuts read as
 *      intentional; extra punch on short emphatic lines; slow pushes.
 *   4. Explain: graphics from the transcript (title, lists, numbers, topic
 *      changes, calls to action, key lines), one at a time.
 *   5. Finish: colour look, vignette, sound effects, music, loudness.
 */

export interface AutoOptions {
  style: EditStyle;
  title: string;
  cutPauses: boolean;
  removeFillers: boolean;
  removeRetakes: boolean;
  reframe: boolean;
  graphics: boolean;
  captions: boolean;
  subtitles: boolean;
  look: boolean;
  sfx: boolean;
  music?: {assetId: string; volume: number};
}

type Range = [number, number];

function subtract(keep: Range[], cut: Range): Range[] {
  const out: Range[] = [];
  for (const [a, b] of keep) {
    if (cut[1] <= a || cut[0] >= b) out.push([a, b]);
    else {
      if (cut[0] > a) out.push([a, cut[0]]);
      if (cut[1] < b) out.push([cut[1], b]);
    }
  }
  return out;
}

interface Shot extends EditSegment {
  /** How this shot joins the previous one. */
  joint: 'start' | 'jump' | 'split' | 'scene';
}

const fmt = (s: number) => `${s.toFixed(2)} s`;

export function autoEdit(asset: MediaAsset, an: Analysis, opt: AutoOptions): Project {
  const st = opt.style;
  const fps = asset.fps || an.fps || 30;
  const snap = (t: number) => Math.round(t * fps) / fps;
  const dur = asset.duration || an.duration;
  const decisions: EditDecision[] = [];
  const srcDecisions: {src: number; srcEnd?: number; kind: EditDecision['kind']; label: string; reason: string}[] = [];
  const words = an.words;

  // ---- 1. Tighten -------------------------------------------------------
  const speech = an.speech.filter(r => r[1] > r[0]);
  const speechTotal = speech.reduce((a, r) => a + r[1] - r[0], 0);
  const talking = speech.length > 0 && speechTotal / Math.max(1, dur) > 0.15;
  let keep: Range[];
  if (opt.cutPauses && talking) {
    const merged: Range[] = [];
    for (const r of speech) {
      const last = merged[merged.length - 1];
      if (last && r[0] - last[1] <= st.gapCut) last[1] = r[1];
      else {
        if (last) srcDecisions.push({src: last[1], srcEnd: r[0], kind: 'cut', label: `−${fmt(r[0] - last[1])} pause`, reason: st.why.pause});
        merged.push([r[0], r[1]]);
      }
    }
    keep = merged.map(([a, b], i) => {
      const prevEnd = i > 0 ? merged[i - 1][1] : 0;
      const nextStart = i + 1 < merged.length ? merged[i + 1][0] : dur;
      return [Math.max(0, a - Math.min(st.padPre, (a - prevEnd) / 2)), Math.min(dur, b + Math.min(st.padPost, (nextStart - b) / 2))] as Range;
    });
    if (merged.length && merged[0][0] > st.gapCut) srcDecisions.unshift({src: 0, srcEnd: merged[0][0], kind: 'cut', label: `−${fmt(merged[0][0])} lead-in`, reason: 'Dead air before the first word removed: start on the hook.'});
  } else keep = [[0, dur]];

  /** Spoken material deliberately removed (fillers, retakes): its words must not drive graphics. */
  const removedWords: Range[] = [];
  if (opt.removeFillers && words.length) {
    for (const w of words)
      if (FILLERS.has(norm(w.w))) {
        keep = subtract(keep, [w.start - 0.03, w.end + 0.05]);
        removedWords.push([w.start - 0.03, w.end + 0.05]);
        srcDecisions.push({src: w.start, kind: 'filler', label: `“${w.w.replace(/[.,!?]/g, '')}” removed`, reason: st.why.filler});
      }
  }

  if (opt.removeRetakes && words.length) {
    // Phrases = runs of words without a pause of 0.25 s.
    const phrases: Word[][] = [];
    for (const w of words) {
      if (FILLERS.has(norm(w.w))) continue;
      const cur = phrases[phrases.length - 1];
      // A new phrase at a pause or a full stop (whisper's word times often run across short pauses).
      if (cur && w.start - cur[cur.length - 1].end < 0.25 && !endsSentence(cur[cur.length - 1].w)) cur.push(w);
      else phrases.push([w]);
    }
    for (let i = 0; i + 1 < phrases.length; i++) {
      const a = phrases[i], b = phrases[i + 1];
      if (a.length < 3 || b.length < 3) continue;
      const k = Math.min(3, a.length);
      const same = a.slice(0, k).every((w, j) => norm(w.w) === norm(b[j]?.w ?? ''));
      const unfinished = !endsSentence(a[a.length - 1].w);
      const prefix = a.every((w, j) => norm(w.w) === norm(b[j]?.w ?? '')) || (same && unfinished);
      if (prefix && b[0].start - a[a.length - 1].end < 3) {
        keep = subtract(keep, [a[0].start - 0.04, b[0].start - st.padPre]);
        removedWords.push([a[0].start - 0.04, a[a.length - 1].end]);
        srcDecisions.push({src: a[0].start, srcEnd: b[0].start, kind: 'retake', label: `Retake: “${a.map(w => w.w).join(' ').slice(0, 48)}”`, reason: st.why.retake});
      }
    }
  }

  // Frame-align, drop slivers.
  // A fragment under 0.25 s left between removals is a stutter, not speech.
  keep = keep.map(([a, b]) => [snap(a), snap(b)] as Range).filter(([a, b]) => b - a >= Math.max(3 / fps, 0.25));

  // ---- 2. Pace ------------------------------------------------------------
  const keptTotal = keep.reduce((a, r) => a + r[1] - r[0], 0);
  const hookEnd = Math.min(40, keptTotal * 0.2);
  const wordGaps = words.slice(1).map((w, i) => ({t: (words[i].end + w.start) / 2, gap: w.start - words[i].end}));
  const env = an.envelope, hop = an.hop || 0.02;
  const quietest = (a: number, b: number) => {
    let best = (a + b) / 2, bv = Infinity;
    for (let f = Math.ceil(a / hop); f <= Math.floor(b / hop); f++) if (env[f] !== undefined && env[f] < bv) (bv = env[f]), (best = f * hop);
    return best;
  };
  const shots: Shot[] = [];
  let elapsed = 0;
  keep.forEach(([a, b], ki) => {
    const sceneCuts = an.cuts.filter(c => c > a + 0.3 && c < b - 0.3);
    let s = a;
    let joint: Shot['joint'] = ki === 0 ? 'start' : 'jump';
    while (b - s > 1e-6) {
      const limit = elapsed < hookEnd ? st.hookMaxShot : st.maxShot;
      let e = b;
      const scene = sceneCuts.find(c => c > s + 0.3);
      if (scene !== undefined && scene - s <= limit) e = snap(scene);
      else if (b - s > limit) {
        const target = s + limit * 0.62;
        const lo = s + st.minShot, hi = Math.min(b - st.minShot, s + limit);
        const cands = wordGaps.filter(g => g.t > lo && g.t < hi);
        if (cands.length) {
          cands.sort((x, y) => y.gap * 6 - Math.abs(y.t - target) * 0.4 - (x.gap * 6 - Math.abs(x.t - target) * 0.4));
          e = snap(cands[0].t);
        } else if (hi > lo) e = snap(quietest(lo, hi));
        else e = b;
        if (e <= s + 2 / fps || e >= b - 2 / fps) e = b;
        if (e < b) srcDecisions.push({src: e, kind: 'pace', label: 'Reframe on a long shot', reason: st.why.reframe});
      }
      shots.push({in: s, out: e, zoom: 1, joint});
      elapsed += e - s;
      joint = scene !== undefined && Math.abs(e - snap(scene)) < 1e-6 ? 'scene' : 'split';
      s = e;
    }
  });

  // ---- 3. Reframe ---------------------------------------------------------
  let tight = false, wides = 0, lastPunch = -Infinity, prevPunch = false, at = 0;
  const wordsIn = (s: Shot) => words.filter(w => w.start >= s.in && w.end <= s.out + 0.05);
  for (const s of shots) {
    if (!opt.reframe) break;
    if (s.joint === 'scene' || s.joint === 'start') tight = false;
    else tight = !tight;
    const ws = wordsIn(s);
    const emphatic = s.out - s.in < 2.4 && ws.length >= 2 && ws.length <= 7 && ws.some(w => EMPHASIS.has(norm(w.w)));
    const shotStart = at;
    at += s.out - s.in;
    // Punches lose their power if repeated: at most one every 8 s, never twice in a row.
    if (emphatic && st.zoomPunch > st.zoomTight && !prevPunch && shotStart - lastPunch > 8) {
      lastPunch = shotStart;
      prevPunch = true;
      s.zoom = st.zoomPunch;
      s.note = 'punch';
      srcDecisions.push({src: s.in, kind: 'punch', label: `Punch-in ×${st.zoomPunch}`, reason: `Short emphatic line (“${ws.map(w => w.w).join(' ')}”): an extra-tight punch adds weight.`});
      continue;
    }
    prevPunch = false;
    s.zoom = tight ? st.zoomTight : st.zoomWide;
    if (!tight) {
      wides++;
      if (st.pushEvery && wides % st.pushEvery === 0 && s.out - s.in > 2) {
        s.zoomEnd = s.zoom + st.pushAmount;
        srcDecisions.push({src: s.in, kind: 'push', label: 'Slow push-in', reason: st.why.push});
      }
    }
    if (s.joint === 'jump' && decisions.length < 1e6) srcDecisions.push({src: s.in, kind: 'punch', label: tight ? `Punch-in ×${st.zoomTight}` : 'Back to wide', reason: st.why.punch});
  }

  const edit: EditSegment[] = shots.map(({in: i, out: o, zoom, zoomEnd, note}) => ({in: i, out: o, zoom: Math.round(zoom * 1000) / 1000, ...(zoomEnd ? {zoomEnd: Math.round(zoomEnd * 1000) / 1000} : {}), ...(note ? {note} : {})}));
  const starts = segmentStarts(edit);
  const total = editDuration(edit);
  /** Source time → edited time, or null when that moment was cut. */
  const toEdit = (src: number) => {
    for (let i = 0; i < edit.length; i++) if (src >= edit[i].in - 1e-6 && src < edit[i].out) return starts[i] + (src - edit[i].in);
    return null;
  };
  const toEditNear = (src: number) => {
    for (let i = 0; i < edit.length; i++) if (src < edit[i].out) return starts[i] + Math.max(0, src - edit[i].in);
    return total;
  };
  for (const d of srcDecisions) decisions.push({t: Math.min(total, toEditNear(d.src)), kind: d.kind, label: d.label, reason: d.reason});

  // ---- Project skeleton ---------------------------------------------------
  const W = asset.width, H = asset.height;
  const project: Project = {
    version: 1,
    name: opt.title || asset.name.replace(/\.[^.]+$/, ''),
    comp: {...DEFAULT_COMP, width: W, height: H, fps, duration: Math.max(0.5, total), background: '#000000', transparent: false},
    layers: [],
    assets: [asset],
  };
  const aroll = createLayer('media-video', project, {time: 0, asset});
  aroll.name = `A-roll · ${edit.length} shots`;
  aroll.duration = total;
  aroll.edit = edit;
  aroll.focus = {...an.focus};
  aroll.look = opt.look ? {...st.look} : {...NO_LOOK};
  aroll.locked = false;

  const layers: Layer[] = []; // top first
  const sfx: SoundtrackEvent[] = [];
  const S = H / 1080;
  const side: 'left' | 'right' = an.focus.x > 0.5 ? 'left' : 'right';
  const freeX = side === 'left' ? W * 0.27 : W * 0.73;
  const busy: {t0: number; t1: number; full: boolean}[] = [];
  /** Graphics never overlap each other (one idea on screen at a time). */
  const free = (t0: number, t1: number, _full = false) => t0 >= 0 && t0 < total - 0.8 && !busy.some(b => t0 < b.t1 + 0.1 && Math.min(t1, total) > b.t0 - 0.1);
  const nextBusy = (t: number) => Math.min(Infinity, ...busy.filter(b => b.t0 > t).map(b => b.t0));
  const add = (type: string, t0: number, d: number, params: Params, extra: Partial<Layer> = {}) => {
    const l = createLayer(type, project, {time: t0});
    l.start = Math.max(0, t0);
    l.duration = Math.max(0.2, Math.min(d, total - l.start));
    Object.assign(l.params, params);
    Object.assign(l, extra);
    if (extra.transform) l.transform = {...l.transform, ...extra.transform};
    layers.push(l);
    return l;
  };
  const glitchAt = (t: number) => {
    if (!st.glitch) return;
    add('st-glitch', Math.max(0, t - 0.06), 0.25, {intensity: 1});
    if (opt.sfx) sfx.push({t, kind: 'glitch', gain: 0.5});
  };
  const fullCard = (type: string, t0: number, d: number, params: Params, kind: EditDecision['kind'], label: string, reason: string) => {
    if (!free(t0, t0 + d, true)) return false;
    busy.push({t0, t1: t0 + d, full: true});
    add(type, t0, d, params);
    glitchAt(t0);
    glitchAt(t0 + d - 0.04);
    if (opt.sfx) sfx.push({t: t0, kind: 'whoosh', gain: st.id === 'herman' ? 0.55 : 0.35});
    decisions.push({t: t0, end: t0 + d, kind, label, reason});
    return true;
  };

  // Kept words on the edited timeline.
  const ew = words
    // Word timings are approximate (whisper stretches words into the pauses
    // around them): keep every word that was not deliberately removed, and
    // snap one that falls in a trimmed pause to the nearest kept moment.
    .filter(w => !removedWords.some(r => (w.start + w.end) / 2 >= r[0] && (w.start + w.end) / 2 <= r[1]))
    .map(w => {
      const t = toEdit(w.start) ?? toEdit((w.start + w.end) / 2) ?? toEditNear(w.start);
      const e = toEdit(Math.max(w.start, w.end - 0.01)) ?? Math.min(total, t + Math.min(0.4, w.end - w.start));
      return {w: w.w, i: 0, t, e: Math.max(t + 0.05, e)};
    })
    .filter((x): x is {w: string; i: number; t: number; e: number} => x.t !== null)
    .map(x => ({...x, e: x.e ?? x.t + 0.2}));
  const plain = ew.map(x => x.w);
  const sentences: (typeof ew)[] = [];
  for (const x of ew) {
    const cur = sentences[sentences.length - 1];
    if (cur && !endsSentence(cur[cur.length - 1].w) && x.t - cur[cur.length - 1].e < 0.9 && cur.length < 24) cur.push(x);
    else sentences.push([x]);
  }
  const sentenceOf = (k: number) => sentences.find(s => s.some(x => x === ew[k]))!;

  if (opt.graphics) {
    // Title: after the hook sentence (or at the start).
    const title = opt.title.trim();
    if (title) {
      const first = sentences[0];
      let t = 0;
      if (first && first[first.length - 1].e < 12 && sentences.length > 2) t = first[first.length - 1].e + 0.05;
      const d = 1.6;
      if (st.graphics === 'hud') fullCard('st-hud-card', t, d, {title: title.toUpperCase(), look: 'chrome', kicker: '[ 01 ]', caption: '', size: title.length > 14 ? 11 : 17}, 'title', `Title: ${title}`, st.why.title);
      else if (free(t, t + d)) {
        busy.push({t0: t, t1: t + d, full: false});
        add('st-big-word', t, d, {text: title.toUpperCase(), size: Math.round((title.length > 16 ? 130 : 200) * S), stack: title.split(' ').length <= 3 && title.length > 10});
        if (opt.sfx) sfx.push({t, kind: 'whoosh', gain: 0.35});
        decisions.push({t, end: t + d, kind: 'title', label: `Title: ${title}`, reason: st.why.title});
      }
      if (opt.sfx && t > 1.2) sfx.push({t, kind: 'rise', gain: 0.4});
    }

    // Topic changes.
    const chapterRe = /^(let's|lets|now|next|moving|so)$/;
    for (let k = 0; k < ew.length - 3; k++) {
      const a = norm(plain[k]), b = norm(plain[k + 1]), c = norm(plain[k + 2]), d = norm(plain[k + 3] ?? '');
      let body = -1;
      if (chapterRe.test(a) && (b === "let's" || b === 'lets') && c === 'talk' && d === 'about') body = k + 4;
      else if ((a === "let's" || a === 'lets') && b === 'talk' && c === 'about') body = k + 3;
      else if (a === 'moving' && b === 'on' && c === 'to') body = k + 3;
      else if ((a === "let's" || a === 'lets') && (b === 'move' || b === 'get') && c === 'on' && d === 'to') body = k + 4;
      if (body < 0) continue;
      const sent = sentenceOf(k);
      const endIdx = ew.indexOf(sent[sent.length - 1]);
      const topic = headline(plain.slice(body, endIdx + 1), 3);
      if (!topic) continue;
      const t = ew[Math.min(endIdx, ew.length - 1)].e + 0.05;
      if (st.graphics === 'hud') fullCard('st-hud-card', t, 1.4, {title: topic.toUpperCase(), look: 'red', kicker: '[ NEXT ]', caption: '', size: topic.length > 12 ? 11 : 15}, 'chapter', `Chapter: ${topic}`, st.why.chapter);
      else if (free(t, t + 1.3)) {
        busy.push({t0: t, t1: t + 1.3, full: false});
        add('st-big-word', t, 1.3, {text: topic.toUpperCase(), size: Math.round((topic.length > 12 ? 140 : 190) * S)});
        if (opt.sfx) sfx.push({t, kind: 'whoosh', gain: 0.3});
        decisions.push({t, end: t + 1.3, kind: 'chapter', label: `Chapter: ${topic}`, reason: st.why.chapter});
      }
    }

    // Numbers.
    for (let k = 0; k < ew.length; k++) {
      const hit = numberAt(plain, k);
      if (!hit) continue;
      const sent = sentenceOf(k);
      const endIdx = ew.indexOf(sent[sent.length - 1]);
      const caption = headline(plain.slice(hit.i1 + 1, endIdx + 1), 6).toLowerCase();
      const t0 = ew[k].t - 0.05;
      const d = Math.max(2.2, Math.min(3.2, ew[endIdx].e - t0 + 0.6));
      k = hit.i1;
      if (!free(t0, t0 + d)) continue;
      busy.push({t0, t1: t0 + d, full: false});
      const hud = st.graphics === 'hud';
      add('st-counter', t0, d, {from: 0, to: hit.value, decimals: hit.decimals, prefix: hit.prefix, suffix: hit.suffix, caption, style: hud ? 'hud' : 'serif', size: Math.round((hud ? 230 : 260) * S), align: 'center'}, {transform: {x: freeX, y: H * 0.44, scale: 1, rotation: 0, opacity: 1}});
      if (opt.sfx) sfx.push({t: t0 + 0.05, kind: 'pop', gain: hud ? 0.45 : 0.25});
      decisions.push({t: t0, end: t0 + d, kind: 'number', label: `Counter: ${hit.prefix}${hit.value}${hit.suffix}`, reason: st.why.number});
    }

    // Lists.
    const items: {n: number; t: number; e: number; text: string; k: number}[] = [];
    for (let k = 0; k < ew.length; k++) {
      const atStart = k === 0 || endsSentence(ew[k - 1].w) || ew[k].t - ew[k - 1].e > 0.5;
      if (!atStart) continue;
      const o = ordinalAt(plain, k);
      if (!o) continue;
      const sent = sentenceOf(k);
      const end = sent[sent.length - 1];
      const bodyWords = plain.slice(o.body, ew.indexOf(end) + 1);
      const text = headline(bodyWords, 4);
      if (!text) continue;
      const n = o.n === 99 ? (items[items.length - 1]?.n ?? 0) + 1 : o.n;
      items.push({n, t: ew[k].t, e: end.e, text, k});
    }
    // Keep runs that count up 1, 2, 3…
    const runs: (typeof items)[] = [];
    for (const it of items) {
      const run = runs[runs.length - 1];
      if (run && it.n === run[run.length - 1].n + 1 && it.t - run[run.length - 1].e < 40) run.push(it);
      else if (it.n === 1) runs.push([it]);
    }
    for (const run of runs.filter(r => r.length >= 2)) {
      // Hold the recap until the speaker moves on (next sentence), at most 1.4 s.
      const lastItem = run[run.length - 1];
      const nextSentence = ew.find(x => x.t > lastItem.e + 0.05);
      const t0 = Math.max(0, run[0].t - 0.25);
      const t1 = Math.min(total, nextBusy(t0) - 0.12, Math.max(lastItem.e + 0.5, Math.min(lastItem.e + 1.4, (nextSentence?.t ?? total) - 0.15)));
      const label = `List: ${run.map(r => r.text).join(' / ')}`;
      if (st.graphics === 'hud' && t1 - t0 <= 22 && free(t0, t1, true)) {
        busy.push({t0, t1, full: true});
        const pr = phoneRect(W, H);
        add('st-checklist', t0, t1 - t0, {items: run.map(r => r.text.toUpperCase()).join('\n'), times: run.map(r => (r.t - t0).toFixed(2)).join(','), phone: true, size: 4.6});
        // The speaker, live, inside the 9:16 window.
        const phone = createLayer('media-video', project, {time: t0, asset});
        phone.name = 'Phone window · A-roll';
        phone.start = t0;
        phone.duration = t1 - t0;
        phone.edit = sliceEdit(edit, t0, t1);
        phone.focus = {...an.focus};
        phone.look = aroll.look ? {...aroll.look} : undefined;
        phone.params = {...phone.params, w: Math.round(pr.media.w), h: Math.round(pr.media.h), fit: 'cover', mute: true};
        phone.transform = {...phone.transform, x: pr.media.cx, y: pr.media.cy, scale: 1};
        layers.push(phone);
        add('st-hud-bg', t0, t1 - t0, {kicker: `[ ${run.length} STEPS ]`, caption: ''});
        glitchAt(t0);
        glitchAt(t1 - 0.04);
        if (opt.sfx) {
          sfx.push({t: t0, kind: 'whoosh', gain: 0.5});
          for (const r of run) for (let c = 0; c < r.text.length + 2; c += 2) sfx.push({t: r.t + c / 26, kind: 'tick', gain: 0.18});
        }
        decisions.push({t: t0, end: t1, kind: 'list', label, reason: st.why.list});
      } else if (st.graphics === 'hud') {
        for (const r of run) fullCard('st-level-select', r.t, 1.3, {count: Math.max(run.length, 2), active: r.n, word: 'STEP', label: '', headline: r.text.toUpperCase()}, 'list', `Step ${r.n}: ${r.text}`, st.why.list);
      } else {
        run.forEach((r, j) => {
          const end = Math.min(j + 1 < run.length ? run[j + 1].t - 0.1 : r.e + 1.6, r.t + 4, nextBusy(r.t) - 0.12);
          if (end - r.t < 1) return;
          if (!free(r.t, end)) return;
          busy.push({t0: r.t, t1: end, full: false});
          const text = `${r.n}. ${r.text.toLowerCase()}`;
          const wt = text.split(/\s+/).map((_, wi) => (wi * 0.18).toFixed(2)).join(',');
          add('st-serif-caption', r.t, end - r.t, {text, times: wt, accent: norm(r.text.split(' ')[0] ?? ''), size: Math.round(72 * S), width: Math.round(W * 0.36), align: 'center'}, {transform: {x: freeX, y: H * 0.42, scale: 1, rotation: 0, opacity: 1}});
          decisions.push({t: r.t, end, kind: 'list', label: `Step ${r.n}: ${r.text}`, reason: st.why.list});
        });
      }
    }

    // Calls to action.
    const joined = plain.map(norm);
    for (let k = 0; k < joined.length - 2; k++) {
      let text = '';
      if (joined[k] === 'link' && joined.slice(k, k + 6).includes('description')) text = 'LINK IN DESCRIPTION';
      else if (joined[k] === 'subscribe') text = 'SUBSCRIBE';
      else if (joined[k] === 'comment' && ['below', 'down'].includes(joined[k + 1])) text = 'COMMENT BELOW';
      if (!text) continue;
      const t0 = ew[k].t - 0.1, d = Math.min(2, total - t0);
      if (st.graphics === 'hud') {
        if (free(t0, t0 + d)) {
          busy.push({t0, t1: t0 + d, full: false});
          add('st-big-word', t0, d, {text: text.replace(/ (\S+)$/, '\n$1'), size: Math.round(118 * S), color: '#FFFFFF', tracking: 4}, {transform: {x: freeX, y: H * 0.5, scale: 1, rotation: 0, opacity: 1}});
          if (opt.sfx) sfx.push({t: t0, kind: 'pop', gain: 0.4});
          decisions.push({t: t0, end: t0 + d, kind: 'cta', label: text, reason: st.why.cta});
        }
      } else if (free(t0, t0 + d)) {
        busy.push({t0, t1: t0 + d, full: false});
        const txt = text.toLowerCase() + ' ↓';
        add('st-serif-caption', t0, d, {text: txt, times: '', accent: text.split(' ')[0].toLowerCase(), size: Math.round(66 * S), width: Math.round(W * 0.36), align: 'center'}, {transform: {x: freeX, y: H * 0.7, scale: 1, rotation: 0, opacity: 1}});
        decisions.push({t: t0, end: t0 + d, kind: 'cta', label: text, reason: st.why.cta});
      }
      k += 4;
    }

    // Key lines.
    if (opt.captions) {
      let last = -Infinity;
      for (const s of sentences) {
        const n = s.length;
        const t0 = s[0].t - 0.05, t1 = s[n - 1].e + 0.5;
        if (t0 - last < st.captionEvery || t0 < 2) continue;
        const stressed = s.filter(x => EMPHASIS.has(norm(x.w)));
        if (!stressed.length) continue;
        if (st.graphics === 'hud') {
          if (n > 6 || t1 - t0 > 2.6) continue;
          const text = s.map(x => x.w.replace(/[.,!?;:…]+$/g, '')).join(' ').toUpperCase();
          if (fullCard('st-hud-card', t0, Math.max(1.1, t1 - t0), {title: text, look: 'extended', kicker: '', caption: '', size: text.length > 18 ? 7 : 10}, 'emphasis', `Statement: ${text}`, st.why.emphasis)) last = t0;
        } else {
          if (n < 3 || n > 11 || t1 - t0 > 5) continue;
          if (!free(t0, t1)) continue;
          busy.push({t0, t1, full: false});
          const text = s.map(x => x.w).join(' ');
          add('st-serif-caption', t0, t1 - t0, {text, times: s.map(x => Math.max(0, x.t - t0).toFixed(2)).join(','), accent: stressed.map(x => norm(x.w)).join(','), size: Math.round(64 * S), width: Math.round(W * 0.34), align: 'center'}, {transform: {x: freeX, y: H * 0.42, scale: 1, rotation: 0, opacity: 1}});
          decisions.push({t: t0, end: t1, kind: 'emphasis', label: `Caption: ${text}`, reason: st.why.emphasis});
          last = t0;
        }
      }
    }
  }

  // Subtitles: short chunks, never under a full-screen card.
  if (opt.subtitles && ew.length) {
    let chunk: typeof ew = [];
    const flush = () => {
      if (!chunk.length) return;
      const t0 = chunk[0].t, t1 = chunk[chunk.length - 1].e + 0.05;
      if (!busy.some(b => b.full && t0 < b.t1 && t1 > b.t0)) add('st-subtitle', t0, t1 - t0, {text: chunk.map(x => x.w).join(' '), size: Math.round(34 * S)}, {transform: {x: W / 2, y: H * 0.92, scale: 1, rotation: 0, opacity: 1}});
      chunk = [];
    };
    for (const x of ew) {
      if (chunk.length && (chunk.length >= 6 || x.t - chunk[chunk.length - 1].e > 0.6 || x.e - chunk[0].t > 2.6)) flush();
      chunk.push(x);
      if (endsSentence(x.w)) flush();
    }
    flush();
    decisions.push({t: 0, kind: 'caption', label: 'Subtitles', reason: 'Small subtitles for viewers watching muted.'});
  }

  // ---- 5. Finish ----------------------------------------------------------
  if (opt.look) decisions.push({t: 0, kind: 'look', label: `Look: ${st.look.name}`, reason: st.why.look});
  if (opt.look && st.vignette > 0) {
    const v = createLayer('st-vignette', project, {time: 0});
    v.duration = total;
    v.params.amount = st.vignette;
    layers.push(v);
  }
  if (opt.sfx && sfx.length) decisions.push({t: 0, kind: 'sound', label: `${sfx.length} sound effects`, reason: st.why.sound});

  // Stacking: glitches on top, then text, then full cards / phone set, vignette, A-roll.
  const rank = (l: Layer) => (l.type === 'st-glitch' ? 0 : l.type === 'st-subtitle' ? 1 : ['st-counter', 'st-serif-caption', 'st-big-word'].includes(l.type) ? 2 : l.type === 'st-checklist' ? 3 : l.type === 'media-video' ? 4 : l.type === 'st-vignette' ? 9 : 5);
  layers.sort((a, b) => rank(a) - rank(b) || a.start - b.start);
  project.layers = [...layers, aroll];
  project.soundtrack = {loudness: -16, sfx: sfx.sort((a, b) => a.t - b.t), ...(opt.music ? {music: {assetId: opt.music.assetId, volume: opt.music.volume, duck: true}} : {})};

  const shotLens = edit.map(s => s.out - s.in).sort((a, b) => a - b);
  decisions.sort((a, b) => a.t - b.t);
  const report: AutoEditReport = {
    style: st.id,
    createdAt: new Date().toISOString(),
    sourceDuration: dur,
    editedDuration: total,
    cuts: Math.max(0, edit.length - 1),
    medianShot: shotLens[Math.floor(shotLens.length / 2)] ?? 0,
    transcript: an.transcript,
    decisions,
  };
  project.auto = report;
  void uid;
  return project;
}
