import {useCallback, useEffect, useLayoutEffect, useRef, useState, type DragEvent, type PointerEvent as RPointerEvent} from 'react';
import {StackItem} from '@astryxdesign/core/Layout';
import {evalLayerState, evalProp, isActive, layerBounds, layerMatrix} from '../engine/animate';
import {clock} from '../engine/clock';
import {mapLayer, setPropAt} from '../engine/edit';
import type {MediaPool} from '../engine/media';
import {Renderer} from '../engine/render';
import type {Layer, Project} from '../engine/types';
import {getPreset} from '../presets';

export const PRESET_MIME = 'application/x-motion-preset';
export const ASSET_MIME = 'application/x-motion-asset';

interface Props {
  project: Project;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  update: (fn: (p: Project) => Project, opts?: {coalesce?: string}) => void;
  endGesture: () => void;
  pool: MediaPool;
  quality: number;
  showGuides: boolean;
  onDropPreset: (id: string, x: number, y: number) => void;
  onDropAsset: (assetId: string, x: number, y: number) => void;
  onDropFiles: (files: File[]) => void;
}

type Drag =
  | {kind: 'move'; id: string; px: number; py: number; x0: number; y0: number; cx0: number; cy0: number}
  | {kind: 'scale'; id: string; cx: number; cy: number; d0: number; s0: number}
  | {kind: 'rotate'; id: string; cx: number; cy: number; a0: number; r0: number};

function corners(layer: Layer, project: Project, time: number) {
  const st = evalLayerState(layer, time - layer.start, project.comp);
  const {w, h} = layerBounds(layer, project.comp);
  const m = layerMatrix(st);
  const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [0, -h / 2]].map(([x, y]) => m.transformPoint(new DOMPoint(x, y)));
  return {st, pts, m, w, h};
}

export function Stage({project, selectedId, onSelect, update, endGesture, pool, quality, showGuides, onDropPreset, onDropAsset, onDropFiles}: Props) {
  const wrapRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const projectRef = useRef(project);
  projectRef.current = project;
  const [box, setBox] = useState({w: 800, h: 450});
  const [, setTick] = useState(0);
  const [guides, setGuides] = useState<{x: boolean; y: boolean}>({x: false, y: false});
  const [hover, setHover] = useState<string | null>(null);
  const drag = useRef<Drag | null>(null);
  const {width: CW, height: CH} = project.comp;

  const zoom = Math.min((box.w - 48) / CW, (box.h - 48) / CH);
  const dispW = Math.max(1, CW * zoom), dispH = Math.max(1, CH * zoom);
  const left = (box.w - dispW) / 2, top = (box.h - dispH) / 2;

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({w: e.contentRect.width, h: e.contentRect.height}));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const frameReq = useRef(0);
  const draw = useCallback(() => {
    frameReq.current = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!rendererRef.current || rendererRef.current.canvas !== canvas) rendererRef.current = new Renderer(canvas);
    const p = projectRef.current;
    const dpr = window.devicePixelRatio || 1;
    const scale = Math.min(1, ((box.w - 48) / p.comp.width) * dpr * quality, ((box.h - 48) / p.comp.height) * dpr * quality);
    pool.sync(p.layers, p.assets, clock.time, clock.playing);
    rendererRef.current.render(p, clock.time, {scale: Math.max(0.05, scale), media: (l, a) => pool.frame(l, a)});
  }, [box.w, box.h, quality, pool]);

  const requestDraw = useCallback(() => {
    if (!frameReq.current) frameReq.current = requestAnimationFrame(draw);
  }, [draw]);

  useEffect(() => {
    pool.onFrameReady = requestDraw;
    const unsub = clock.subscribe(() => {
      requestDraw();
      if (!clock.playing) setTick(t => t + 1);
    });
    return unsub;
  }, [pool, requestDraw]);

  useEffect(() => {
    requestDraw();
    // Fonts may finish loading after the first frame.
    document.fonts?.ready.then(requestDraw);
  }, [project, requestDraw, selectedId]);

  const toComp = (e: {clientX: number; clientY: number}) => {
    const r = svgRef.current!.getBoundingClientRect();
    return {x: ((e.clientX - r.left) / r.width) * CW, y: ((e.clientY - r.top) / r.height) * CH};
  };

  const hitTest = (x: number, y: number) => {
    const time = clock.time;
    for (const layer of project.layers) {
      if (layer.hidden || layer.locked || !isActive(layer, time)) continue;
      const preset = getPreset(layer.type);
      if (preset.kind === 'adjust') continue;
      const {m, w, h} = corners(layer, project, time);
      const lp = m.inverse().transformPoint(new DOMPoint(x, y));
      if (Math.abs(lp.x) <= w / 2 && Math.abs(lp.y) <= h / 2) return layer;
    }
    return null;
  };

  const selected = project.layers.find(l => l.id === selectedId) ?? null;
  const time = clock.time;
  const selGeom = selected && !clock.playing && getPreset(selected.type).kind !== 'adjust' && isActive(selected, time) && !selected.hidden ? corners(selected, project, time) : null;
  // Rotation handle sits 30 screen px beyond the top-centre edge, along the layer's up vector.
  const rotPt = (() => {
    if (!selGeom) return null;
    const tc = selGeom.pts[4];
    const len = Math.max(1e-6, Math.hypot(tc.x - selGeom.st.x, tc.y - selGeom.st.y));
    const k = 30 / zoom / len;
    return {x: tc.x + (tc.x - selGeom.st.x) * k, y: tc.y + (tc.y - selGeom.st.y) * k};
  })();
  const hoverLayer = hover && hover !== selectedId ? project.layers.find(l => l.id === hover) : null;
  const hoverGeom = hoverLayer && isActive(hoverLayer, time) ? corners(hoverLayer, project, time) : null;

  const onPointerDown = (e: RPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    const p = toComp(e);
    const role = (e.target as SVGElement).dataset.role;
    if (selected && selGeom && (role === 'scale' || role === 'rotate')) {
      const c = {x: selGeom.st.x, y: selGeom.st.y};
      if (role === 'scale') drag.current = {kind: 'scale', id: selected.id, cx: c.x, cy: c.y, d0: Math.hypot(p.x - c.x, p.y - c.y), s0: evalProp(selected, 'scale', time - selected.start)};
      else drag.current = {kind: 'rotate', id: selected.id, cx: c.x, cy: c.y, a0: Math.atan2(p.y - c.y, p.x - c.x), r0: evalProp(selected, 'rotation', time - selected.start)};
    } else {
      const hit = hitTest(p.x, p.y);
      onSelect(hit?.id ?? null);
      if (hit) {
        const st = evalLayerState(hit, time - hit.start, project.comp);
        drag.current = {kind: 'move', id: hit.id, px: p.x, py: p.y, x0: evalProp(hit, 'x', time - hit.start), y0: evalProp(hit, 'y', time - hit.start), cx0: st.x, cy0: st.y};
      }
    }
    if (drag.current) (e.target as Element).setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: RPointerEvent<SVGSVGElement>) => {
    const p = toComp(e);
    const d = drag.current;
    if (!d) {
      const h = hitTest(p.x, p.y);
      if ((h?.id ?? null) !== hover) setHover(h?.id ?? null);
      return;
    }
    const lt = (l: Layer) => clock.time - l.start;
    if (d.kind === 'move') {
      let dx = p.x - d.px, dy = p.y - d.py;
      const snap = 8 / zoom;
      let gx = false, gy = false;
      if (!e.altKey) {
        if (Math.abs(d.cx0 + dx - CW / 2) < snap) {
          dx = CW / 2 - d.cx0;
          gx = true;
        }
        if (Math.abs(d.cy0 + dy - CH / 2) < snap) {
          dy = CH / 2 - d.cy0;
          gy = true;
        }
      }
      if (e.shiftKey) Math.abs(dx) > Math.abs(dy) ? (dy = 0) : (dx = 0);
      setGuides({x: gx, y: gy});
      update(pr => mapLayer(pr, d.id, l => setPropAt(setPropAt(l, 'x', Math.round((d.x0 + dx) * 10) / 10, lt(l)), 'y', Math.round((d.y0 + dy) * 10) / 10, lt(l))), {coalesce: `move-${d.id}`});
    } else if (d.kind === 'scale') {
      const dist = Math.hypot(p.x - d.cx, p.y - d.cy);
      const s = Math.max(0.01, (d.s0 * dist) / Math.max(1, d.d0));
      update(pr => mapLayer(pr, d.id, l => setPropAt(l, 'scale', Math.round(s * 1000) / 1000, lt(l))), {coalesce: `scale-${d.id}`});
    } else {
      const a = Math.atan2(p.y - d.cy, p.x - d.cx);
      let r = d.r0 + ((a - d.a0) * 180) / Math.PI;
      if (e.shiftKey) r = Math.round(r / 15) * 15;
      update(pr => mapLayer(pr, d.id, l => setPropAt(l, 'rotation', Math.round(r * 10) / 10, lt(l))), {coalesce: `rot-${d.id}`});
    }
  };

  const onPointerUp = () => {
    if (drag.current) endGesture();
    drag.current = null;
    setGuides({x: false, y: false});
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    const pt = svgRef.current ? toComp(e) : {x: CW / 2, y: CH / 2};
    const preset = e.dataTransfer.getData(PRESET_MIME);
    const asset = e.dataTransfer.getData(ASSET_MIME);
    if (preset) onDropPreset(preset, pt.x, pt.y);
    else if (asset) onDropAsset(asset, pt.x, pt.y);
    else if (e.dataTransfer.files.length) onDropFiles([...e.dataTransfer.files]);
  };

  const hs = 6 / zoom; // handle radius in comp px
  const poly = (pts: DOMPoint[]) => pts.slice(0, 4).map(q => `${q.x},${q.y}`).join(' ');

  return (
    <StackItem
      size="fill"
      ref={wrapRef as React.Ref<HTMLElement>}
      onDragOver={e => e.preventDefault()}
      onDrop={onDrop}
      style={{position: 'relative', overflow: 'hidden', minHeight: 0, background: 'var(--ms-stage)'}}>
      <canvas
        ref={canvasRef}
        aria-label="Composition preview"
        style={{position: 'absolute', left, top, width: dispW, height: dispH, background: project.comp.transparent ? 'var(--ms-checker)' : project.comp.background, boxShadow: '0 0 0 1px var(--color-border)'}}
      />
      <svg
        ref={svgRef}
        viewBox={`0 0 ${CW} ${CH}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => !drag.current && setHover(null)}
        style={{position: 'absolute', left, top, width: dispW, height: dispH, overflow: 'visible', touchAction: 'none', cursor: hover ? 'move' : 'default'}}>
        {showGuides && (
          <g pointerEvents="none" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={1 / zoom} strokeDasharray={`${4 / zoom} ${4 / zoom}`}>
            <rect x={CW * 0.05} y={CH * 0.05} width={CW * 0.9} height={CH * 0.9} />
            <rect x={CW * 0.1} y={CH * 0.1} width={CW * 0.8} height={CH * 0.8} />
            <line x1={CW / 2} y1={CH / 2 - 20 / zoom} x2={CW / 2} y2={CH / 2 + 20 / zoom} />
            <line x1={CW / 2 - 20 / zoom} y1={CH / 2} x2={CW / 2 + 20 / zoom} y2={CH / 2} />
          </g>
        )}
        {guides.x && <line x1={CW / 2} y1={0} x2={CW / 2} y2={CH} stroke="var(--ms-keyframe)" strokeWidth={1 / zoom} pointerEvents="none" />}
        {guides.y && <line x1={0} y1={CH / 2} x2={CW} y2={CH / 2} stroke="var(--ms-keyframe)" strokeWidth={1 / zoom} pointerEvents="none" />}
        {hoverGeom && <polygon points={poly(hoverGeom.pts)} fill="none" stroke="var(--ms-selection)" strokeOpacity={0.5} strokeWidth={1 / zoom} pointerEvents="none" />}
        {selGeom && (
          <g>
            <polygon points={poly(selGeom.pts)} fill="none" stroke="var(--ms-selection)" strokeWidth={1.5 / zoom} pointerEvents="none" />
            <line x1={selGeom.pts[4].x} y1={selGeom.pts[4].y} x2={rotPt!.x} y2={rotPt!.y} stroke="var(--ms-selection)" strokeWidth={1.5 / zoom} pointerEvents="none" />
            <circle data-role="rotate" cx={rotPt!.x} cy={rotPt!.y} r={hs} fill="var(--ms-selection)" stroke="#fff" strokeWidth={1.5 / zoom} style={{cursor: 'grab'}}>
              <title>Rotate (Shift snaps to 15°)</title>
            </circle>
            {selGeom.pts.slice(0, 4).map((q, i) => (
              <rect key={i} data-role="scale" x={q.x - hs} y={q.y - hs} width={hs * 2} height={hs * 2} fill="#fff" stroke="var(--ms-selection)" strokeWidth={1.5 / zoom} style={{cursor: i % 2 ? 'nesw-resize' : 'nwse-resize'}}>
                <title>Scale</title>
              </rect>
            ))}
            <circle cx={selGeom.st.x} cy={selGeom.st.y} r={hs * 0.7} fill="none" stroke="#fff" strokeWidth={1.5 / zoom} pointerEvents="none" />
          </g>
        )}
      </svg>
    </StackItem>
  );
}
