import {lines, measure} from './helpers';

export interface Glyph {
  ch: string;
  x: number; // centre x of glyph
  y: number; // baseline-middle y
  w: number;
  line: number;
  i: number; // index across all non-space glyphs
  word: number;
}

export interface TextLayout {
  glyphs: Glyph[];
  words: {text: string; x: number; y: number; w: number; line: number; i: number}[];
  w: number;
  h: number;
  lineH: number;
  lineCount: number;
  lineWidths: number[];
}

const cache = new Map<string, TextLayout>();

/** Lays out text centred on the origin, one entry per glyph and per word. */
export function layoutText(text: string, fontStr: string, size: number, tracking: number, lineHeight: number, align: string): TextLayout {
  const key = [text, fontStr, size, tracking, lineHeight, align].join('|');
  const hit = cache.get(key);
  if (hit) return hit;
  const ls = lines(text);
  const lineH = size * lineHeight;
  const lineWidths = ls.map(l => measure(l, fontStr, tracking));
  const w = Math.max(1, ...lineWidths);
  const h = lineH * ls.length;
  const glyphs: Glyph[] = [];
  const words: TextLayout['words'] = [];
  let gi = 0, wi = 0;
  ls.forEach((line, li) => {
    const lw = lineWidths[li];
    const x0 = align === 'left' ? -w / 2 : align === 'right' ? w / 2 - lw : -lw / 2;
    const y = -h / 2 + lineH * (li + 0.5);
    let cursor = x0;
    let wordStart = -1;
    let wordText = '';
    for (let k = 0; k < line.length; k++) {
      const ch = line[k];
      const cw = measure(ch, fontStr, 0);
      if (ch === ' ') {
        if (wordText) {
          words.push({text: wordText, x: (wordStart + cursor - tracking) / 2, y, w: cursor - tracking - wordStart, line: li, i: wi++});
          wordText = '';
        }
      } else {
        if (!wordText) wordStart = cursor;
        wordText += ch;
        glyphs.push({ch, x: cursor + cw / 2, y, w: cw, line: li, i: gi++, word: wi});
      }
      // Kerned advance: width of the prefix including this char minus the prefix without it.
      const adv = measure(line.slice(0, k + 1), fontStr, 0) - measure(line.slice(0, k), fontStr, 0);
      cursor += adv + tracking;
    }
    if (wordText) words.push({text: wordText, x: (wordStart + cursor - tracking) / 2, y, w: cursor - tracking - wordStart, line: li, i: wi++});
  });
  const out = {glyphs, words, w, h, lineH, lineCount: ls.length, lineWidths};
  if (cache.size > 400) cache.clear();
  cache.set(key, out);
  return out;
}
