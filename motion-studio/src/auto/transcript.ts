import type {Word} from './types';

/**
 * Transcript helpers: subtitle import, normalisation and number parsing. The
 * director reads the transcript to decide *what* to show (lists, numbers,
 * chapters, calls to action) and the word timings to decide *when*.
 */

const ts = (s: string) => {
  const m = /(?:(\d+):)?(\d+):(\d+)[.,](\d+)/.exec(s);
  if (!m) return NaN;
  return (Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(`0.${m[4]}`));
};

/** Parses SRT or WebVTT into words. Each cue's time is shared among its words by length, which is close enough for graphics timing. */
export function parseSubtitles(text: string): Word[] {
  const words: Word[] = [];
  const blocks = text.replace(/\r/g, '').split(/\n{2,}/);
  for (const b of blocks) {
    const lines = b.split('\n').filter(Boolean);
    const i = lines.findIndex(l => l.includes('-->'));
    if (i < 0) continue;
    const [a, z] = lines[i].split('-->').map(x => ts(x.trim()));
    if (!Number.isFinite(a) || !Number.isFinite(z) || z <= a) continue;
    const body = lines.slice(i + 1).join(' ').replace(/<[^>]+>/g, '').replace(/\{[^}]+\}/g, '').trim();
    const ws = body.split(/\s+/).filter(Boolean);
    if (!ws.length) continue;
    const weight = ws.map(w => w.replace(/[^\p{L}\p{N}]/gu, '').length + 2);
    const total = weight.reduce((x, y) => x + y, 0);
    let t = a;
    ws.forEach((w, k) => {
      const d = ((z - a) * weight[k]) / total;
      words.push({w, start: +t.toFixed(3), end: +(t + d).toFixed(3)});
      t += d;
    });
  }
  return words;
}

/** Lower-case word with punctuation stripped. */
export const norm = (w: string) => w.toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}'%$]/gu, '');

export const endsSentence = (w: string) => /[.!?…]["”’)]*$/.test(w);

export const FILLERS = new Set(['um', 'umm', 'uh', 'uhh', 'erm', 'er', 'uhm', 'hmm', 'mm', 'ah', 'eh']);

const UNITS: Record<string, number> = {zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19};
const TENS: Record<string, number> = {twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90};
const SCALES: Record<string, number> = {hundred: 100, thousand: 1e3, million: 1e6, billion: 1e9, k: 1e3, m: 1e6};

export interface NumberHit {
  /** Index of the first and last word of the number phrase (unit included). */
  i0: number;
  i1: number;
  value: number;
  decimals: number;
  prefix: string;
  suffix: string;
}

/**
 * Finds a number at word index i: digits ("91%", "$2,000", "3.5x") or words
 * ("ninety one percent", "two thousand dollars"). Small bare counts are
 * ignored, they are not worth a graphic.
 */
export function numberAt(words: string[], i: number): NumberHit | null {
  const raw = words[i];
  const n = norm(raw);
  let value = NaN, j = i, decimals = 0;
  let prefix = '', suffix = '';
  const digit = /^(\$|£|€)?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(%|x|k|m)?$/i.exec(raw.replace(/[.,!?;:]+$/, ''));
  if (digit) {
    prefix = digit[1] || '';
    value = Number(digit[2].replace(/,/g, '') + (digit[3] ? `.${digit[3]}` : ''));
    decimals = digit[3]?.length ?? 0;
    const u = (digit[4] || '').toLowerCase();
    if (u === '%') suffix = '%';
    else if (u === 'x') suffix = '×';
    else if (u === 'k') suffix = 'K';
    else if (u === 'm') suffix = 'M';
  } else if (n in UNITS || n in TENS) {
    let total = 0, cur = 0;
    for (; j < words.length; j++) {
      const w = norm(words[j]);
      if (w in UNITS) cur += UNITS[w];
      else if (w in TENS) cur += TENS[w];
      else if (w === 'hundred') cur *= 100;
      else if (w in SCALES && w !== 'k' && w !== 'm') {
        total += cur * SCALES[w];
        cur = 0;
      } else if (w === 'and' && j > i) continue;
      else break;
      if (endsSentence(words[j]) || /,$/.test(words[j])) {
        j++;
        break;
      }
    }
    j--;
    value = total + cur;
  } else return null;
  // Unit word after the number
  const next = norm(words[j + 1] ?? '');
  if (!suffix && !prefix) {
    if (next === 'percent' || next === '%') (suffix = '%'), j++;
    else if (next === 'dollars' || next === 'bucks') (prefix = '$'), j++;
    else if (next === 'times' || next === 'x') (suffix = '×'), j++;
    else if (next === 'thousand') (value *= 1e3), j++;
    else if (next === 'million') (suffix = 'M'), j++;
  }
  if (!Number.isFinite(value)) return null;
  const meaningful = suffix || prefix || value >= 20;
  if (!meaningful) return null;
  if (value >= 1900 && value <= 2100 && !suffix && !prefix) return null; // a year, not a stat
  return {i0: i, i1: j, value, decimals, prefix, suffix};
}

const ORD: Record<string, number> = {first: 1, firstly: 1, second: 2, secondly: 2, third: 3, thirdly: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, finally: 99, lastly: 99};
const COUNT: Record<string, number> = {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10};

/** "First, …" / "Step two …" / "Number three: …" at the start of a sentence → its position, and the index where the item text starts. */
export function ordinalAt(words: string[], i: number): {n: number; body: number} | null {
  const a = norm(words[i]), b = norm(words[i + 1] ?? '');
  if (a in ORD && (/,$/.test(words[i]) || ['step', 'thing', 'tip', 'rule', 'is', 'you'].includes(b) || ORD[a] === 99)) {
    let body = i + 1;
    if (['step', 'thing', 'tip', 'rule'].includes(b)) body++;
    if (norm(words[body] ?? '') === 'is') body++;
    return {n: ORD[a], body};
  }
  if ((a === 'step' || a === 'number' || a === 'tip' || a === 'rule') && b in COUNT) return {n: COUNT[b], body: i + 2};
  return null;
}

const CLAUSE = new Set(['that', 'which', 'because', 'so', 'to', 'when', 'while', 'if', 'until', 'where', 'who']);
const STOP = new Set(['the', 'a', 'an', 'to', 'and', 'of', 'that', 'this', 'it', 'is', 'are', 'you', 'your', 'i', 'my', 'we', 'so', 'just', 'really', 'every', 'single', 'basically', 'actually', 'then', 'which', 'what']);

/** A short headline from a phrase: drops filler words, keeps at most `max` words. */
export function headline(words: string[], max = 4) {
  const out: string[] = [];
  for (const w of words) {
    const n = norm(w);
    if (out.length >= 2 && CLAUSE.has(n)) break; // "add graphics that explain…" → "add graphics"
    if (!n || STOP.has(n) || FILLERS.has(n)) continue;
    out.push(w.replace(/[.,!?;:…"“”]+/g, ''));
    if (out.length >= max) break;
  }
  return out.join(' ');
}

/** Words that carry stress; a short sentence containing one is worth emphasising. */
export const EMPHASIS = new Set(['never', 'always', 'everything', 'nothing', 'best', 'worst', 'most', 'only', 'secret', 'free', 'mistake', 'insane', 'huge', 'massive', 'cinematic', 'changed', 'matters', 'important', 'biggest', 'simple', 'easy', 'fast', 'perfect', 'wrong', 'hate', 'love', 'stop', 'cheap', 'expensive', 'cost', 'costs']);
