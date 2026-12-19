import {backgrounds} from './backgrounds';
import {data} from './data';
import {effects} from './effects';
import {kineticType} from './kinetic-type';
import {lineArt} from './lines';
import {media} from './media';
import {shapes} from './shapes';
import {studio} from './studio';
import {transitions} from './transitions';
import type {PresetDef} from './types';
import {uiGlass} from './ui-glass';

export const PRESETS: PresetDef[] = [...studio, ...kineticType, ...uiGlass, ...shapes, ...data, ...lineArt, ...backgrounds, ...transitions, ...effects, ...media];

export const PRESET_MAP: Record<string, PresetDef> = Object.fromEntries(PRESETS.map(p => [p.id, p]));

export function getPreset(id: string): PresetDef {
  return PRESET_MAP[id] ?? PRESET_MAP['type-char'];
}
