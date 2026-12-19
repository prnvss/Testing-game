import {useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent, type WheelEvent} from 'react';
import {Pause, Play, SkipBack, SkipForward, ChevronLeft, ChevronRight, ZoomIn} from 'lucide-react';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {StackItem, VStack} from '@astryxdesign/core/Layout';
import {ScrollableArea} from '@astryxdesign/core/ScrollableArea';
import {Slider} from '@astryxdesign/core/Slider';
import {Text} from '@astryxdesign/core/Text';
import {Toolbar} from '@astryxdesign/core/Toolbar';
import {clock, formatTime, useClock} from '../engine/clock';
import {keyframeTimes, mapLayer, moveKeyframes} from '../engine/edit';
import type {Layer, Project} from '../engine/types';
import {cutTimes} from '../engine/sequence';
import {getPreset} from '../presets';

const NAME_W = 230;
const ROW_H = 30;
const RULER_H = 26;

interface Props {
  project: Project;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  update: (fn: (p: Project) => Project, opts?: {coalesce?: string}) => void;
  endGesture: () => void;
  togglePlay: () => void;
}

const clipColor = (l: Layer) => {
  const p = getPreset(l.type);
  if (p.kind === 'media') return 'var(--ms-clip-media)';
  if (p.kind === 'adjust') return 'var(--ms-clip-adjust)';
  if (p.fullFrame) return 'var(--ms-clip-bg)';
  return 'var(--ms-clip-graphic)';
};

type Drag =
  | {kind: 'scrub'}
  | {kind: 'move'; id: string; x0: number; start0: number}
  | {kind: 'trimL'; id: string; x0: number; start0: number; dur0: number; trim0: number}
  | {kind: 'trimR'; id: string; x0: number; dur0: number}
  | {kind: 'kf'; id: string; x0: number; t0: number; last: number}
  | {kind: 'reorder'; id: string; y0: number; idx0: number};

export function Timeline({project, selectedId, onSelect, update, endGesture, togglePlay}: Props) {
  const {time, playing} = useClock();
  const wrapRef = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(900);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState(0);
  const drag = useRef<Drag | null>(null);
  const {comp} = project;
  const fps = comp.fps;

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const TW = Math.max(100, width - NAME_W - 12);
  const span = Math.max(0.5, (comp.duration * 1.04) / zoom);
  const v0 = Math.max(0, Math.min(offset, comp.duration * 1.04 - span));
  const px = (t: number) => NAME_W + ((t - v0) / span) * TW;
  const tAt = (x: number) => v0 + ((x - NAME_W) / TW) * span;
  const snapFrame = (t: number) => Math.round(t * fps) / fps;
  const secPerPx = span / TW;

  const steps = [1 / fps, 0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300];
  const step = steps.find(s => s / secPerPx >= 70) ?? 600;
  const ticks: number[] = [];
  for (let t = Math.ceil(v0 / step) * step; t <= v0 + span + 1e-9; t += step) ticks.push(t);

  const svgX = (e: {clientX: number; currentTarget: Element}) => e.clientX - (e.currentTarget as Element).getBoundingClientRect().left;

  const edges = (exclude: string) => {
    const xs = [0, time, comp.duration];
    for (const l of project.layers) if (l.id !== exclude) xs.push(l.start, l.start + l.duration);
    return xs;
  };
  const snapTo = (t: number, exclude: string, alt: boolean) => {
    if (alt) return snapFrame(t);
    const th = 6 * secPerPx;
    for (const e of edges(exclude)) if (Math.abs(e - t) < th) return e;
    return snapFrame(t);
  };

  const onDown = (e: RPointerEvent<SVGSVGElement>, ruler: boolean) => {
    const x = svgX(e);
    const el = e.target as SVGElement;
    const id = el.dataset.layer;
    const part = el.dataset.part;
    if (ruler || (!id && x > NAME_W)) {
      drag.current = {kind: 'scrub'};
      clock.set(Math.max(0, Math.min(comp.duration, snapFrame(tAt(x)))), false);
      if (!ruler) onSelect(null);
    } else if (id) {
      const layer = project.layers.find(l => l.id === id)!;
      if (part === 'eye') {
        update(p => mapLayer(p, id, l => ({...l, hidden: !l.hidden})));
        return;
      }
      if (part === 'lock') {
        update(p => mapLayer(p, id, l => ({...l, locked: !l.locked})));
        return;
      }
      onSelect(id);
      if (layer.locked && part !== 'name') return;
      if ((part === 'left' || part === 'right') && layer.edit?.length) return; // an edit list sets its own length
      if (part === 'left') drag.current = {kind: 'trimL', id, x0: x, start0: layer.start, dur0: layer.duration, trim0: layer.trimIn};
      else if (part === 'right') drag.current = {kind: 'trimR', id, x0: x, dur0: layer.duration};
      else if (part === 'kf') {
        const t0 = Number(el.dataset.kt);
        drag.current = {kind: 'kf', id, x0: x, t0, last: t0};
        clock.set(layer.start + t0, false);
      } else if (part === 'name') drag.current = {kind: 'reorder', id, y0: e.clientY, idx0: project.layers.findIndex(l => l.id === id)};
      else drag.current = {kind: 'move', id, x0: x, start0: layer.start};
    }
    if (drag.current) (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };

  const onMove = (e: RPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const x = svgX(e);
    if (d.kind === 'scrub') {
      clock.set(Math.max(0, Math.min(comp.duration, snapFrame(tAt(x)))), false);
      return;
    }
    const dt = (x - (d as {x0: number}).x0) * secPerPx;
    if (d.kind === 'move') {
      const layer = project.layers.find(l => l.id === d.id)!;
      let start = Math.max(0, snapTo(d.start0 + dt, d.id, e.altKey));
      // Also allow the clip's end to snap.
      const endSnap = snapTo(d.start0 + dt + layer.duration, d.id, e.altKey);
      if (!e.altKey && Math.abs(endSnap - (d.start0 + dt + layer.duration)) < 6 * secPerPx && Math.abs(start - (d.start0 + dt)) >= 6 * secPerPx) start = Math.max(0, endSnap - layer.duration);
      update(p => mapLayer(p, d.id, l => ({...l, start})), {coalesce: `tmove-${d.id}`});
    } else if (d.kind === 'trimL') {
      const layer = project.layers.find(l => l.id === d.id)!;
      const isMedia = layer.type === 'media-video';
      let start = snapTo(d.start0 + dt, d.id, e.altKey);
      start = Math.max(isMedia ? d.start0 - d.trim0 : 0, Math.min(d.start0 + d.dur0 - 1 / fps, start));
      const delta = start - d.start0;
      update(p => mapLayer(p, d.id, l => ({...l, start, duration: d.dur0 - delta, trimIn: isMedia ? d.trim0 + delta : l.trimIn})), {coalesce: `trimL-${d.id}`});
    } else if (d.kind === 'trimR') {
      const layer = project.layers.find(l => l.id === d.id)!;
      const asset = project.assets.find(a => a.id === layer.assetId);
      let end = snapTo(layer.start + d.dur0 + dt, d.id, e.altKey);
      const maxDur = asset?.kind === 'video' ? asset.duration - layer.trimIn : Infinity;
      end = Math.max(layer.start + 1 / fps, Math.min(layer.start + maxDur, end));
      update(p => mapLayer(p, d.id, l => ({...l, duration: end - l.start})), {coalesce: `trimR-${d.id}`});
    } else if (d.kind === 'kf') {
      const layer = project.layers.find(l => l.id === d.id)!;
      const t = Math.max(0, Math.min(layer.duration, snapFrame(d.t0 + dt)));
      if (Math.abs(t - d.last) > 1e-6) {
        const from = d.last;
        d.last = t;
        update(p => mapLayer(p, d.id, l => moveKeyframes(l, from, t)), {coalesce: `kf-${d.id}`});
        clock.set(layer.start + t, false);
      }
    } else if (d.kind === 'reorder') {
      const idx = Math.max(0, Math.min(project.layers.length - 1, d.idx0 + Math.round((e.clientY - d.y0) / ROW_H)));
      const cur = project.layers.findIndex(l => l.id === d.id);
      if (idx !== cur)
        update(p => {
          const layers = [...p.layers];
          const [m] = layers.splice(cur, 1);
          layers.splice(idx, 0, m);
          return {...p, layers};
        }, {coalesce: `reorder-${d.id}`});
    }
  };

  const onUp = () => {
    if (drag.current && drag.current.kind !== 'scrub') endGesture();
    drag.current = null;
  };

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      setZoom(z => Math.max(1, Math.min(60, z * (e.deltaY < 0 ? 1.15 : 1 / 1.15))));
      setOffset(Math.max(0, time - span / 2));
    } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
      const d = (e.shiftKey ? e.deltaY : e.deltaX) * secPerPx;
      setOffset(o => Math.max(0, Math.min(comp.duration, o + d)));
    }
  };

  const ph = px(time);
  const rowsH = Math.max(ROW_H * project.layers.length, ROW_H * 3);
  const step1 = (dir: number) => clock.set(Math.max(0, Math.min(comp.duration, snapFrame(time + dir / fps))), false);

  return (
    <VStack gap={0} height="100%" style={{minHeight: 0, background: 'var(--color-background-surface)'}}>
      <Toolbar
        label="Transport"
        size="sm"
        dividers={['bottom']}
        startContent={
          <>
            <IconButton label="Go to start (Home)" tooltip="Start · Home" size="sm" variant="ghost" icon={<Icon icon={SkipBack} />} onClick={() => clock.set(0, false)} />
            <IconButton label="Previous frame (,)" tooltip="Back 1 frame · ," size="sm" variant="ghost" icon={<Icon icon={ChevronLeft} />} onClick={() => step1(-1)} />
            <IconButton label={playing ? 'Pause (Space)' : 'Play (Space)'} tooltip={playing ? 'Pause · Space' : 'Play · Space'} size="sm" variant="primary" icon={<Icon icon={playing ? Pause : Play} />} onClick={togglePlay} />
            <IconButton label="Next frame (.)" tooltip="Forward 1 frame · ." size="sm" variant="ghost" icon={<Icon icon={ChevronRight} />} onClick={() => step1(1)} />
            <IconButton label="Go to end (End)" tooltip="End · End" size="sm" variant="ghost" icon={<Icon icon={SkipForward} />} onClick={() => clock.set(comp.duration, false)} />
            <Text type="code" size="sm" hasTabularNumbers>
              {formatTime(time, fps)} / {formatTime(comp.duration, fps)}
            </Text>
            <Text type="supporting" size="sm" color="secondary">
              {comp.width}×{comp.height} · {fps} fps
            </Text>
          </>
        }
        endContent={
          <>
            <Icon icon={ZoomIn} color="secondary" />
            <Slider label="Timeline zoom" isLabelHidden min={1} max={60} step={0.1} value={zoom} onChange={(v: number) => {
              setZoom(v);
              setOffset(Math.max(0, time - (comp.duration * 1.04) / v / 2));
            }} width={160} valueDisplay="none" />
          </>
        }
      />
      <StackItem ref={wrapRef as React.Ref<HTMLElement>} size="fill" style={{minHeight: 0, display: 'flex', flexDirection: 'column'}} onWheel={onWheel}>
        <svg width={width} height={RULER_H} onPointerDown={e => onDown(e, true)} onPointerMove={onMove} onPointerUp={onUp} style={{display: 'block', flexShrink: 0, cursor: 'ew-resize', userSelect: 'none'}}>
          <rect x={0} y={0} width={width} height={RULER_H} fill="var(--color-background-card)" />
          <text x={12} y={17} fontSize={11} fill="var(--color-text-secondary)" fontFamily="var(--font-family-body)">
            Layers ({project.layers.length})
          </text>
          {ticks.map(t => (
            <g key={t.toFixed(4)}>
              <line x1={px(t)} x2={px(t)} y1={RULER_H - 8} y2={RULER_H} stroke="var(--color-border-emphasized)" />
              <text x={px(t) + 3} y={13} fontSize={10} fill="var(--color-text-secondary)" fontFamily="var(--font-family-code)">
                {step < 1 ? formatTime(t, fps) : `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`}
              </text>
            </g>
          ))}
          {comp.duration < v0 + span && <rect x={px(comp.duration)} y={0} width={Math.max(0, width - px(comp.duration))} height={RULER_H} fill="rgba(0,0,0,0.35)" />}
          {ph >= NAME_W && (
            <g pointerEvents="none">
              <path d={`M${ph - 6} 0 H${ph + 6} V${RULER_H - 8} L${ph} ${RULER_H} L${ph - 6} ${RULER_H - 8} Z`} fill="var(--ms-playhead)" />
            </g>
          )}
        </svg>
        <ScrollableArea label="Timeline layers" axis="block" height="100%" style={{flex: 1, minHeight: 0}}>
          <svg width={width} height={rowsH} onPointerDown={e => onDown(e, false)} onPointerMove={onMove} onPointerUp={onUp} style={{display: 'block', userSelect: 'none'}}>
            <defs>
              <clipPath id="tl-track">
                <rect x={NAME_W} y={0} width={TW + 12} height={rowsH} />
              </clipPath>
            </defs>
            {project.layers.map((l, i) => {
              const y = i * ROW_H;
              const sel = l.id === selectedId;
              const preset = getPreset(l.type);
              const x1 = px(l.start), x2 = px(l.start + l.duration);
              const kts = keyframeTimes(l);
              return (
                <g key={l.id} opacity={l.hidden ? 0.45 : 1}>
                  <rect x={0} y={y} width={width} height={ROW_H} fill={sel ? 'var(--color-accent-muted)' : i % 2 ? 'var(--ms-track-alt)' : 'var(--ms-track)'} />
                  <rect data-layer={l.id} data-part="name" x={0} y={y} width={NAME_W} height={ROW_H} fill="transparent" style={{cursor: 'grab'}}>
                    <title>Drag to reorder · click to select</title>
                  </rect>
                  <g data-layer={l.id} data-part="eye" style={{cursor: 'pointer'}}>
                    <rect data-layer={l.id} data-part="eye" x={6} y={y + 6} width={18} height={18} rx={4} fill="transparent" />
                    <circle data-layer={l.id} data-part="eye" cx={15} cy={y + 15} r={l.hidden ? 2 : 4.5} fill={l.hidden ? 'var(--color-text-secondary)' : 'var(--color-text-primary)'} pointerEvents="none" />
                    <title>{l.hidden ? 'Show layer' : 'Hide layer'}</title>
                  </g>
                  <g style={{cursor: 'pointer'}}>
                    <rect data-layer={l.id} data-part="lock" x={26} y={y + 6} width={18} height={18} rx={4} fill={l.locked ? 'var(--color-background-muted)' : 'transparent'} stroke={l.locked ? 'var(--color-text-secondary)' : 'var(--color-border)'} />
                    <text x={35} y={y + 19} textAnchor="middle" fontSize={10} fill="var(--color-text-secondary)" pointerEvents="none">
                      {l.locked ? 'L' : ''}
                    </text>
                    <title>{l.locked ? 'Unlock layer' : 'Lock layer'}</title>
                  </g>
                  <rect x={50} y={y + 10} width={8} height={10} rx={2} fill={clipColor(l)} pointerEvents="none" />
                  <text x={64} y={y + 19.5} fontSize={12} fill={sel ? 'var(--color-text-primary)' : 'var(--color-text-secondary)'} fontWeight={sel ? 600 : 400} fontFamily="var(--font-family-body)" pointerEvents="none">
                    {l.name.length > 24 ? l.name.slice(0, 23) + '…' : l.name}
                  </text>
                  <g clipPath="url(#tl-track)">
                    <rect data-layer={l.id} data-part="body" x={x1} y={y + 4} width={Math.max(2, x2 - x1)} height={ROW_H - 8} rx={5} fill={clipColor(l)} fillOpacity={sel ? 0.95 : 0.6} stroke={sel ? '#fff' : 'none'} strokeWidth={1.5} style={{cursor: l.locked ? 'not-allowed' : 'grab'}}>
                      <title>{`${l.name} · ${preset.name}\n${l.start.toFixed(2)}s → ${(l.start + l.duration).toFixed(2)}s`}</title>
                    </rect>
                    {preset.kind === 'adjust' && preset.category === 'Transitions' && (
                      <line x1={(x1 + x2) / 2} x2={(x1 + x2) / 2} y1={y + 6} y2={y + ROW_H - 6} stroke="#000" strokeOpacity={0.4} strokeDasharray="2 2" pointerEvents="none" />
                    )}
                    <text x={Math.max(x1, NAME_W) + 8} y={y + 19} fontSize={11} fill="#fff" fontFamily="var(--font-family-body)" pointerEvents="none">
                      {x2 - Math.max(x1, NAME_W) > 60 ? preset.name : ''}
                    </text>
                    <rect data-layer={l.id} data-part="left" x={x1 - 3} y={y + 4} width={8} height={ROW_H - 8} fill="transparent" style={{cursor: 'ew-resize'}} />
                    <rect data-layer={l.id} data-part="right" x={x2 - 5} y={y + 4} width={8} height={ROW_H - 8} fill="transparent" style={{cursor: 'ew-resize'}} />
                    {cutTimes(l).map(ct => (
                      <line key={`c${ct}`} x1={px(ct)} x2={px(ct)} y1={y + 5} y2={y + ROW_H - 5} stroke="#000" strokeOpacity={0.55} strokeWidth={1} pointerEvents="none" />
                    ))}
                    {kts.map(kt => {
                      const kx = px(l.start + kt);
                      const r = sel ? 5.5 : 4;
                      return (
                        <path key={kt} data-layer={l.id} data-part="kf" data-kt={String(kt)} d={`M${kx} ${y + ROW_H / 2 - r} L${kx + r} ${y + ROW_H / 2} L${kx} ${y + ROW_H / 2 + r} L${kx - r} ${y + ROW_H / 2} Z`} fill="var(--ms-keyframe)" stroke="#000" strokeWidth={1} style={{cursor: 'ew-resize'}}>
                          <title>Keyframe {kt.toFixed(2)}s — drag to retime</title>
                        </path>
                      );
                    })}
                  </g>
                </g>
              );
            })}
            {project.layers.length === 0 && (
              <text x={NAME_W + 16} y={50} fontSize={12} fill="var(--color-text-secondary)" fontFamily="var(--font-family-body)">
                Import a video or click an animation in the library to add your first layer.
              </text>
            )}
            <line x1={NAME_W} x2={NAME_W} y1={0} y2={rowsH} stroke="var(--color-border)" />
            {comp.duration < v0 + span && <rect x={px(comp.duration)} y={0} width={Math.max(0, width - px(comp.duration))} height={rowsH} fill="rgba(0,0,0,0.35)" pointerEvents="none" />}
            {ph >= NAME_W && <line x1={ph} x2={ph} y1={0} y2={rowsH} stroke="var(--ms-playhead)" strokeWidth={1.5} pointerEvents="none" />}
          </svg>
        </ScrollableArea>
      </StackItem>
    </VStack>
  );
}
