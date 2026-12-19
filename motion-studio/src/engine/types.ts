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
}
