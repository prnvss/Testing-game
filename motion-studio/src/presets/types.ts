import type {Look, Layer, ParamValue, Params} from '../engine/types';

export type Category =
  | 'Studio Styles'
  | 'Kinetic Type'
  | 'UI & Glass'
  | 'Morph & Shapes'
  | 'Data'
  | 'Lines & Vectors'
  | 'Backgrounds & Light'
  | 'Transitions'
  | 'Effects'
  | 'Media';

export const CATEGORIES: Category[] = [
  'Studio Styles',
  'Kinetic Type',
  'UI & Glass',
  'Morph & Shapes',
  'Data',
  'Lines & Vectors',
  'Backgrounds & Light',
  'Transitions',
  'Effects',
  'Media',
];

export interface ParamSpec {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'color' | 'select' | 'bool';
  default: ParamValue;
  min?: number;
  max?: number;
  step?: number;
  options?: {value: string; label: string}[];
  /** Hide in the inspector unless this other bool/select param matches. */
  showIf?: {key: string; equals: ParamValue[]};
}

export type Ctx = CanvasRenderingContext2D;
export type Surface = HTMLCanvasElement | OffscreenCanvas;

export interface FrameInfo {
  /** Seconds since the layer started. */
  t: number;
  /** Layer duration in seconds. */
  dur: number;
  /** t / dur, 0–1. */
  p: number;
  /** Composition time. */
  time: number;
  comp: {w: number; h: number; fps: number};
  /** Device pixels per composition pixel (1 in preview at 100%, 2 when exporting 4K from a 1080p comp). */
  rs: number;
  seed: number;
  /** Media frame for media layers. */
  media: CanvasImageSource | null;
  mediaSize: {w: number; h: number};
  /** Video layers: punch-in zoom at this frame (1 = none) and the point it zooms towards (0–1). */
  mediaZoom: number;
  mediaFocus: {x: number; y: number};
  /** Video layers: colour look to apply to the footage. */
  look?: Look;
  /**
   * Draws everything beneath this layer, in composition space, ignoring the layer's own transform.
   * Call inside a clip to make glass, refraction or text-clipping effects.
   */
  drawBelow: (ctx: Ctx, filter?: string, zoom?: number) => void;
  /** Snapshot of everything beneath (adjustment layers), device pixels. */
  below: Surface | null;
  /** Total current scale of the layer (for keeping blur radii resolution-independent). */
  layerScale: number;
}

export interface PresetDef {
  id: string;
  name: string;
  category: Category;
  description: string;
  /** Which entries of the motion library this preset covers. */
  techniques: string;
  /**
   * graphic: drawn in the layer's local space (origin = anchor/centre).
   * adjust: processes the whole frame beneath it (transitions, grain, grade…).
   * media: an imported video, image or vector file.
   */
  kind: 'graphic' | 'adjust' | 'media';
  /** Graphic presets that fill the frame (backgrounds) start centred and sized to the comp. */
  fullFrame?: boolean;
  needsBelow?: boolean;
  /** Draws with erasing composite modes (e.g. destination-out), so it must render into its own buffer. */
  isolate?: boolean;
  duration: number;
  params: ParamSpec[];
  bounds: (p: Params, comp: {w: number; h: number}) => {w: number; h: number};
  draw?: (ctx: Ctx, p: Params, f: FrameInfo) => void;
  process?: (ctx: Ctx, src: Surface, p: Params, f: FrameInfo) => void;
  layerDefaults?: Partial<Pick<Layer, 'anim' | 'style'>>;
}

export const num = (p: Params, k: string) => Number(p[k]);
export const str = (p: Params, k: string) => String(p[k] ?? '');
export const bool = (p: Params, k: string) => Boolean(p[k]);
