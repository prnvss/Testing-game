import {getPreset} from '../presets';
import {uid} from './random';
import type {Composition, Layer, LayerAnimation, LayerStyle, MediaAsset, Params, Project} from './types';

export const DEFAULT_ANIM: LayerAnimation = {
  intro: 'none',
  introDur: 0.6,
  introEase: 'expoOut',
  outro: 'none',
  outroDur: 0.5,
  outroEase: 'apple',
  behaviour: 'none',
  behaviourAmount: 1,
  behaviourSpeed: 1,
};

export const DEFAULT_STYLE: LayerStyle = {
  shadow: false,
  shadowColor: '#000000',
  shadowBlur: 40,
  shadowY: 20,
  glow: false,
  glowColor: '#2997FF',
  glowSize: 30,
  reflection: false,
  reflectionOpacity: 0.3,
  motionBlur: false,
  blend: 'source-over',
};

export const DEFAULT_COMP: Composition = {width: 1920, height: 1080, fps: 30, duration: 10, background: '#000000', transparent: false};

export function newProject(): Project {
  return {version: 1, name: 'Untitled motion', comp: {...DEFAULT_COMP}, layers: [], assets: []};
}

export function defaultParams(presetId: string): Params {
  const preset = getPreset(presetId);
  return Object.fromEntries(preset.params.map(p => [p.key, p.default]));
}

export function createLayer(presetId: string, project: Project, opts: {time: number; asset?: MediaAsset; x?: number; y?: number}): Layer {
  const preset = getPreset(presetId);
  const {comp} = project;
  const params = defaultParams(presetId);
  let scale = 1;
  let duration = preset.duration;
  if (opts.asset) {
    const a = opts.asset;
    params.w = Math.round(a.width);
    params.h = Math.round(a.height);
    if (a.kind === 'video') {
      scale = Math.max(comp.width / a.width, comp.height / a.height);
      duration = a.duration || duration;
    } else {
      scale = Math.min(1, (comp.width * 0.6) / a.width, (comp.height * 0.6) / a.height);
    }
  }
  // Backgrounds and full-frame effects default to running until the end of the comp.
  const spansComp = preset.fullFrame || (preset.kind === 'adjust' && preset.category !== 'Transitions' && preset.id !== 'tr-push');
  if (spansComp) duration = Math.max(1, comp.duration - opts.time);
  const name = opts.asset ? opts.asset.name : preset.name;
  return {
    id: uid(),
    type: presetId,
    name,
    start: Math.max(0, opts.time),
    duration: Math.max(0.1, duration),
    trimIn: 0,
    hidden: false,
    locked: false,
    transform: {x: opts.x ?? comp.width / 2, y: opts.y ?? comp.height / 2, scale, rotation: 0, opacity: 1},
    keyframes: {},
    params,
    anim: {...DEFAULT_ANIM, ...(preset.layerDefaults?.anim ?? {})},
    style: {...DEFAULT_STYLE, ...(preset.layerDefaults?.style ?? {})},
    assetId: opts.asset?.id,
    seed: Math.floor(Math.random() * 1e6),
  };
}

/** Composition length needed to show every layer. */
export const contentEnd = (p: Project) => p.layers.reduce((m, l) => Math.max(m, l.start + l.duration), 0);
