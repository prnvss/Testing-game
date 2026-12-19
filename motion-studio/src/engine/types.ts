/** Core data model for a Motion Studio project. Everything here is plain JSON. */

export type ParamValue = string | number | boolean;
export type Params = Record<string, ParamValue>;

export type EaseName =
  | 'linear'
  | 'apple'
  | 'easeIn'
  | 'easeOut'
  | 'easeInOut'
  | 'expoOut'
  | 'expoInOut'
  | 'backOut'
  | 'spring'
  | 'springSoft'
  | 'hold';

export type TransformProp = 'x' | 'y' | 'scale' | 'rotation' | 'opacity';

export interface Keyframe {
  /** Seconds, relative to the layer's start. */
  t: number;
  v: number;
  /** Ease used from this keyframe to the next one. */
  ease: EaseName;
}

export interface Transform {
  /** Composition pixels, measured from the top-left corner to the layer's anchor (its centre). */
  x: number;
  y: number;
  scale: number;
  /** Degrees. */
  rotation: number;
  /** 0–1. */
  opacity: number;
}

export type IntroType = 'none' | 'fade' | 'rise' | 'drop' | 'scaleUp' | 'scaleDown' | 'blur' | 'slideLeft' | 'slideRight' | 'pop' | 'spin' | 'flip';
export type BehaviourType = 'none' | 'float' | 'push' | 'pull' | 'sway' | 'spin' | 'pulse' | 'orbit' | 'drift';

export interface LayerAnimation {
  intro: IntroType;
  introDur: number;
  introEase: EaseName;
  outro: IntroType;
  outroDur: number;
  outroEase: EaseName;
  behaviour: BehaviourType;
  behaviourAmount: number;
  behaviourSpeed: number;
}

export type BlendMode = 'source-over' | 'screen' | 'lighter' | 'multiply' | 'overlay' | 'soft-light' | 'difference';

export interface LayerStyle {
  shadow: boolean;
  shadowColor: string;
  shadowBlur: number;
  shadowY: number;
  glow: boolean;
  glowColor: string;
  glowSize: number;
  reflection: boolean;
  reflectionOpacity: number;
  motionBlur: boolean;
  blend: BlendMode;
}

export interface Layer {
  id: string;
  /** Preset id from the library. */
  type: string;
  name: string;
  /** Seconds on the composition timeline. */
  start: number;
  duration: number;
  /** For video layers: seconds into the source the layer begins at. */
  trimIn: number;
  hidden: boolean;
  locked: boolean;
  transform: Transform;
  keyframes: Partial<Record<TransformProp, Keyframe[]>>;
  params: Params;
  anim: LayerAnimation;
  style: LayerStyle;
  /** Media layers reference an imported asset. */
  assetId?: string;
  /** Random seed for procedural presets, so renders are deterministic. */
  seed: number;
  /**
   * Video layers: an edit decision list. The layer plays these source ranges
   * back to back from `start` (its duration is their total), so one layer holds
   * a whole jump-cut A-roll edit. Exported from the original file by ffmpeg.
   */
  edit?: EditSegment[];
  /** Video layers: point the punch-ins zoom towards (0–1 of the source frame). */
  focus?: {x: number; y: number};
  /** Video layers: colour look applied to the footage (not to graphics). */
  look?: Look;
}

export interface EditSegment {
  /** Source in/out, seconds (frame-aligned). */
  in: number;
  out: number;
  /** Framing: 1 = full frame, 1.25 = 25% punch-in towards the focus point. */
  zoom: number;
  /** Optional zoom at the end of the segment for a slow push-in. */
  zoomEnd?: number;
  /** Why the editor made this shot (shown in the edit report). */
  note?: string;
}

/** A colour look, compiled to a 3D LUT shared by the preview and ffmpeg. */
export interface Look {
  name: string;
  /** Stops. */
  exposure: number;
  /** 1 = unchanged. */
  contrast: number;
  /** 0 = monochrome, 1 = unchanged. */
  saturation: number;
  /** −1 cool … +1 warm. */
  temperature: number;
  /** −1 green … +1 magenta. */
  tint: number;
  /** Raises the black point (0–0.3): the "lifted blacks" film fade. */
  lift: number;
  /** Highest output white (0.7–1): soft, rolled-off highlights. */
  whitePoint: number;
  /** RGB offsets added to shadows / highlights (−0.2…0.2): split toning. */
  shadowTint: [number, number, number];
  highlightTint: [number, number, number];
  /** Film grain amount, 0–1. */
  grain: number;
  /** Strength 0–1. 0 disables the look. */
  amount: number;
}

export interface SoundtrackEvent {
  /** Composition time, seconds. */
  t: number;
  kind: 'whoosh' | 'glitch' | 'tick' | 'pop' | 'rise';
  gain: number;
}

export interface Soundtrack {
  /** Normalise the export to this integrated loudness (LUFS); null = off. */
  loudness: number | null;
  /** Background music asset, ducked under speech. */
  music?: {assetId: string; volume: number; duck: boolean};
  sfx: SoundtrackEvent[];
}

export interface EditDecision {
  /** Composition time (or source time for removed material). */
  t: number;
  end?: number;
  kind: 'cut' | 'filler' | 'retake' | 'pace' | 'punch' | 'push' | 'title' | 'chapter' | 'list' | 'number' | 'emphasis' | 'caption' | 'cta' | 'look' | 'sound' | 'info';
  label: string;
  reason: string;
}

export interface AutoEditReport {
  style: string;
  createdAt: string;
  sourceDuration: number;
  editedDuration: number;
  cuts: number;
  medianShot: number;
  transcript: 'whisper' | 'subtitles' | 'none';
  decisions: EditDecision[];
}

export interface MediaAsset {
  id: string;
  kind: 'video' | 'image' | 'svg' | 'audio';
  name: string;
  /** Object URL used for preview in this browser session. */
  url: string;
  width: number;
  height: number;
  duration: number;
  fps: number;
  hasAudio: boolean;
  codec?: string;
  /** Id of the original file held by the local export server, when connected. */
  serverId?: string;
  /** True when this browser cannot decode the original and preview uses a server-made proxy. */
  proxied?: boolean;
  /** Raw SVG markup for vector assets. */
  svg?: string;
}

export interface Composition {
  width: number;
  height: number;
  fps: number;
  duration: number;
  background: string;
  /** Transparent background (for alpha exports such as ProRes 4444 XQ). */
  transparent: boolean;
}

export interface Project {
  version: 1;
  name: string;
  comp: Composition;
  layers: Layer[];
  assets: MediaAsset[];
  soundtrack?: Soundtrack;
  /** Present when the project was made (or last remade) by Auto Edit. */
  auto?: AutoEditReport;
}
