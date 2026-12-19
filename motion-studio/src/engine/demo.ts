import {createLayer, newProject} from './project';
import type {Layer, Project} from './types';

/** A starter composition that shows off the library (used when there's no footage yet). */
export function buildDemo(): Project {
  const p = newProject();
  p.name = 'Motion Studio demo';
  p.comp = {...p.comp, width: 1920, height: 1080, fps: 30, duration: 10, background: '#000000'};
  const add = (id: string, start: number, dur: number | null, patch: Partial<Layer> = {}, params: Record<string, string | number | boolean> = {}) => {
    const l = createLayer(id, p, {time: start});
    if (dur) l.duration = dur;
    Object.assign(l, patch);
    l.params = {...l.params, ...params};
    p.layers.unshift(l);
    return l;
  };
  add('bg-mesh', 0, 10, {}, {base: '#05050A', c1: '#3A0CA3', c2: '#0A84FF', c3: '#FF375F', c4: '#111133', intensity: 0.55});
  add('bg-particles', 0, 10, {}, {count: 160, size: 1.6, speed: 12});
  add('type-char', 0.3, 3.6, {transform: {x: 960, y: 500, scale: 1, rotation: 0, opacity: 1}}, {text: 'Hello, motion.', size: 150, mode: 'rise'});
  add('line-shape', 0.6, 3.2, {transform: {x: 960, y: 610, scale: 1, rotation: 0, opacity: 1}}, {shape: 'underline', w: 700, h: 80, stroke: 5, color: '#0A84FF'});
  add('tr-light-sweep', 3.4, 1.2, {});
  add('ui-glass-card', 4.2, 5.4, {transform: {x: 620, y: 540, scale: 1, rotation: 0, opacity: 1}}, {title: 'Liquid Glass', body: 'Drag me anywhere —\nI blur what’s behind me.'});
  add('type-counter', 4.6, 5, {transform: {x: 1330, y: 470, scale: 1, rotation: 0, opacity: 1}}, {to: 22, prefix: 'Up to ', suffix: ' hrs', caption: 'battery life', size: 170});
  add('data-ring', 5, 4.6, {transform: {x: 1330, y: 780, scale: 0.55, rotation: 0, opacity: 1}}, {value: 87, label: 'efficiency'});
  add('fx-grain', 0, 10, {}, {amount: 0.08});
  return p;
}
