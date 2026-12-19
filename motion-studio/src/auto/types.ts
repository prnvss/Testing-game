/** Server analysis of one clip (see server/analyze.mjs). Times are source seconds. */
export interface Analysis {
  version: number;
  duration: number;
  fps: number;
  width: number;
  height: number;
  /** Envelope resolution (s). */
  hop: number;
  /** dBFS per hop. */
  envelope: number[];
  speech: [number, number][];
  noiseFloor: number;
  speechLevel: number;
  cuts: number[];
  scenes: {start: number; end: number; focus: {x: number; y: number}}[];
  focus: {x: number; y: number};
  transcript: 'whisper' | 'subtitles' | 'none';
  words: Word[];
}

export interface Word {
  w: string;
  start: number;
  end: number;
}
