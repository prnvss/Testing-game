import {type ReactNode} from 'react';
import {Copy, Crosshair, Diamond, Maximize2, RotateCcw, Trash2} from 'lucide-react';
import {Button} from '@astryxdesign/core/Button';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {Divider} from '@astryxdesign/core/Divider';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {ScrollableArea} from '@astryxdesign/core/ScrollableArea';
import {Selector} from '@astryxdesign/core/Selector';
import {Switch} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {TextInput} from '@astryxdesign/core/TextInput';
import {evalProp, layerBounds} from '../engine/animate';
import {usePausedTime} from '../engine/clock';
import {EASE_OPTIONS} from '../engine/easing';
import {keyframeAt, mapLayer, setKeyframeEase, setPropAt, toggleKeyframe} from '../engine/edit';
import {DEFAULT_ANIM, DEFAULT_STYLE} from '../engine/project';
import type {BehaviourType, BlendMode, EaseName, IntroType, Layer, LayerAnimation, LayerStyle, ParamValue, Project, TransformProp} from '../engine/types';
import {getPreset} from '../presets';
import {LOOKS, NO_LOOK} from '../engine/look';
import {editDuration, segmentIndexAt, segmentStarts} from '../engine/sequence';
import type {ParamSpec} from '../presets/types';

type Update = (fn: (p: Project) => Project, opts?: {coalesce?: string}) => void;

interface Props {
  project: Project;
  layer: Layer | null;
  update: Update;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
}

const INTROS: {value: IntroType; label: string}[] = [
  {value: 'none', label: 'None'},
  {value: 'fade', label: 'Fade'},
  {value: 'rise', label: 'Rise'},
  {value: 'drop', label: 'Drop'},
  {value: 'scaleUp', label: 'Scale up'},
  {value: 'scaleDown', label: 'Scale down'},
  {value: 'blur', label: 'Blur (defocus)'},
  {value: 'slideLeft', label: 'Slide from right'},
  {value: 'slideRight', label: 'Slide from left'},
  {value: 'pop', label: 'Pop (use Spring)'},
  {value: 'spin', label: 'Spin'},
  {value: 'flip', label: 'Flip (3D)'},
];
const BEHAVIOURS: {value: BehaviourType; label: string}[] = [
  {value: 'none', label: 'None'},
  {value: 'float', label: 'Float (hover)'},
  {value: 'push', label: 'Slow push-in'},
  {value: 'pull', label: 'Slow pull-out'},
  {value: 'sway', label: 'Sway'},
  {value: 'spin', label: 'Continuous spin'},
  {value: 'pulse', label: 'Pulse'},
  {value: 'orbit', label: 'Orbit'},
  {value: 'drift', label: 'Drift'},
];
const BLENDS: {value: BlendMode; label: string}[] = [
  {value: 'source-over', label: 'Normal'},
  {value: 'screen', label: 'Screen'},
  {value: 'lighter', label: 'Add (light)'},
  {value: 'overlay', label: 'Overlay'},
  {value: 'soft-light', label: 'Soft light'},
  {value: 'multiply', label: 'Multiply'},
  {value: 'difference', label: 'Difference'},
];
const COMP_PRESETS = [
  {value: '3840x2160', label: '4K UHD 3840×2160'},
  {value: '2560x1440', label: '1440p 2560×1440'},
  {value: '1920x1080', label: '1080p 1920×1080'},
  {value: '1280x720', label: '720p 1280×720'},
  {value: '1080x1920', label: 'Vertical 1080×1920 (Reels/TikTok/Shorts)'},
  {value: '2160x3840', label: 'Vertical 4K 2160×3840'},
  {value: '1080x1080', label: 'Square 1080×1080'},
  {value: '1080x1350', label: 'Portrait 4:5 1080×1350'},
  {value: '4096x2160', label: 'DCI 4K 4096×2160'},
];
const FPS = [23.976, 24, 25, 29.97, 30, 50, 59.94, 60].map(f => ({value: String(f), label: `${f} fps`}));

function Section({title, children, defaultOpen = true}: {title: string; children: ReactNode; defaultOpen?: boolean}) {
  return (
    <Collapsible
      defaultIsOpen={defaultOpen}
      trigger={
        <Text type="label" size="xsm" weight="semibold" color="secondary">
          {title.toUpperCase()}
        </Text>
      }>
      <VStack gap={2} paddingBlock={1}>
        {children}
      </VStack>
    </Collapsible>
  );
}

function ColorField({label, value, onChange}: {label: string; value: string; onChange: (v: string) => void}) {
  return (
    <TextInput
      label={label}
      size="sm"
      value={value}
      onChange={onChange}
      startIcon={
        <input
          type="color"
          aria-label={`${label} picker`}
          value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'}
          onChange={e => onChange(e.target.value.toUpperCase())}
          style={{width: 'var(--spacing-4)', height: 'var(--spacing-4)', border: 'none', padding: 0, background: 'none', cursor: 'pointer'}}
        />
      }
    />
  );
}

function ParamField({spec, value, onChange}: {spec: ParamSpec; value: ParamValue; onChange: (v: ParamValue) => void}) {
  switch (spec.type) {
    case 'textarea':
      return <TextArea label={spec.label} size="sm" rows={String(value).length > 60 ? 4 : 2} value={String(value)} onChange={onChange} />;
    case 'text':
      return <TextInput label={spec.label} size="sm" value={String(value)} onChange={onChange} />;
    case 'color':
      return <ColorField label={spec.label} value={String(value)} onChange={onChange} />;
    case 'bool':
      return <Switch label={spec.label} size="sm" value={Boolean(value)} onChange={onChange} labelSpacing="spread" />;
    case 'select':
      return <Selector label={spec.label} size="sm" value={String(value)} options={spec.options ?? []} onChange={onChange} />;
    default:
      return <NumberInput label={spec.label} size="sm" value={Number(value)} min={spec.min ?? null} max={spec.max ?? null} step={spec.step ?? 1} onChange={onChange} isWheelEnabled />;
  }
}

const TRANSFORM: {prop: TransformProp; label: string; step: number; units?: string}[] = [
  {prop: 'x', label: 'Position X', step: 1, units: 'px'},
  {prop: 'y', label: 'Position Y', step: 1, units: 'px'},
  {prop: 'scale', label: 'Scale', step: 0.01, units: '×'},
  {prop: 'rotation', label: 'Rotation', step: 0.5, units: '°'},
  {prop: 'opacity', label: 'Opacity', step: 0.01},
];

export function Inspector({project, layer, update, onDelete, onDuplicate}: Props) {
  const time = usePausedTime();
  if (!layer) return <CompSettings project={project} update={update} />;
  const preset = getPreset(layer.type);
  const lt = time - layer.start;
  const set = (fn: (l: Layer) => Layer, key?: string) => update(p => mapLayer(p, layer.id, fn), key ? {coalesce: `${key}-${layer.id}`} : undefined);
  const setAnim = (patch: Partial<LayerAnimation>) => set(l => ({...l, anim: {...l.anim, ...patch}}));
  const setStyle = (patch: Partial<LayerStyle>) => set(l => ({...l, style: {...l.style, ...patch}}), 'style');
  const isAdjust = preset.kind === 'adjust';
  const keyedHere = TRANSFORM.map(t => keyframeAt(layer, t.prop, lt)).find(Boolean);
  const asset = project.assets.find(a => a.id === layer.assetId);

  const visibleParams = preset.params.filter(s => !s.showIf || s.showIf.equals.includes(layer.params[s.showIf.key]));

  return (
    <ScrollableArea label="Inspector" axis="block" height="100%">
      <VStack gap={3} padding={3}>
        <VStack gap={1}>
          <TextInput label="Layer name" size="sm" value={layer.name} onChange={v => set(l => ({...l, name: v}), 'name')} />
          <Text type="supporting" size="xsm" color="secondary">
            {preset.description}
          </Text>
          <Text type="supporting" size="xsm" color="accent">
            {preset.techniques}
          </Text>
        </VStack>
        <HStack gap={1} wrap="wrap">
          <IconButton label="Duplicate (⌘D)" tooltip="Duplicate · ⌘D" size="sm" variant="secondary" icon={<Icon icon={Copy} />} onClick={() => onDuplicate(layer.id)} />
          {!isAdjust && (
            <>
              <IconButton label="Centre in frame" tooltip="Centre in frame" size="sm" variant="secondary" icon={<Icon icon={Crosshair} />} onClick={() => set(l => setPropAt(setPropAt(l, 'x', project.comp.width / 2, lt), 'y', project.comp.height / 2, lt))} />
              <IconButton
                label="Fit to frame"
                tooltip="Fit to frame"
                size="sm"
                variant="secondary"
                icon={<Icon icon={Maximize2} />}
                onClick={() => {
                  const b = layerBounds(layer, project.comp);
                  const s = Math.min(project.comp.width / b.w, project.comp.height / b.h);
                  set(l => setPropAt(setPropAt(setPropAt(l, 'scale', Math.round(s * 1000) / 1000, lt), 'x', project.comp.width / 2, lt), 'y', project.comp.height / 2, lt));
                }}
              />
              <IconButton label="Reset transform" tooltip="Reset transform & keyframes" size="sm" variant="secondary" icon={<Icon icon={RotateCcw} />} onClick={() => set(l => ({...l, keyframes: {}, transform: {x: project.comp.width / 2, y: project.comp.height / 2, scale: l.transform.scale, rotation: 0, opacity: 1}}))} />
            </>
          )}
          <StackItem size="fill" />
          <IconButton label="Delete layer (Delete)" tooltip="Delete · ⌫" size="sm" variant="destructive" icon={<Icon icon={Trash2} />} onClick={() => onDelete(layer.id)} />
        </HStack>

        <Section title="Timing">
          <HStack gap={2}>
            <NumberInput label="Start (s)" size="sm" value={Math.round(layer.start * 1000) / 1000} min={0} step={1 / project.comp.fps} onChange={v => set(l => ({...l, start: Math.max(0, v)}))} />
            <NumberInput label="Duration (s)" size="sm" isDisabled={Boolean(layer.edit?.length)} value={Math.round(layer.duration * 1000) / 1000} min={0.05} step={1 / project.comp.fps} onChange={v => set(l => ({...l, duration: Math.max(0.05, v)}))} />
          </HStack>
          {asset?.kind === 'video' && !layer.edit?.length && (
            <NumberInput label="Source in-point (s)" size="sm" value={Math.round(layer.trimIn * 1000) / 1000} min={0} max={asset.duration} step={1 / project.comp.fps} onChange={v => set(l => ({...l, trimIn: Math.max(0, Math.min(asset.duration - 0.05, v)), duration: Math.min(l.duration, asset.duration - v)}))} />
          )}
          {preset.category === 'Transitions' && preset.id !== 'tr-push' && (
            <Text type="supporting" size="xsm" color="secondary">
              Centre this transition over a cut — it peaks at its midpoint (dashed line on the timeline).
            </Text>
          )}
        </Section>

        {asset?.kind === 'video' && (
          <Section title="Footage: look & framing" defaultOpen={Boolean(layer.edit?.length || layer.look)}>
            <Selector
              label="Colour look"
              size="sm"
              value={layer.look && layer.look.amount > 0 ? layer.look.name : 'none'}
              onChange={v => set(l => ({...l, look: v === 'none' ? undefined : {...(LOOKS.find(k => k.name === v) ?? NO_LOOK)}}))}
              options={[{value: 'none', label: 'None'}, ...LOOKS.map(k => ({value: k.name, label: k.name}))]}
            />
            {layer.look && layer.look.amount > 0 && (
              <HStack gap={2}>
                <NumberInput label="Strength %" size="sm" value={Math.round(layer.look.amount * 100)} min={0} max={100} step={5} onChange={v => set(l => ({...l, look: l.look && {...l.look, amount: Math.max(0, Math.min(1, v / 100))}}), 'lookamt')} />
                <NumberInput label="Grain %" size="sm" value={Math.round(layer.look.grain * 100)} min={0} max={100} step={5} onChange={v => set(l => ({...l, look: l.look && {...l.look, grain: Math.max(0, Math.min(1, v / 100))}}), 'grain')} />
              </HStack>
            )}
            <HStack gap={2}>
              <NumberInput label="Subject X %" size="sm" value={Math.round((layer.focus?.x ?? 0.5) * 100)} min={0} max={100} step={1} onChange={v => set(l => ({...l, focus: {x: v / 100, y: l.focus?.y ?? 0.5}}), 'focus')} />
              <NumberInput label="Subject Y %" size="sm" value={Math.round((layer.focus?.y ?? 0.5) * 100)} min={0} max={100} step={1} onChange={v => set(l => ({...l, focus: {x: l.focus?.x ?? 0.5, y: v / 100}}), 'focus')} />
            </HStack>
            <Text type="supporting" size="xsm" color="secondary">Punch-ins zoom towards the subject point.</Text>
            {layer.edit?.length ? (
              <EditControls layer={layer} lt={lt} set={set} update={update} />
            ) : null}
          </Section>
        )}

        <Section title={isAdjust ? 'Mix' : 'Transform'}>
          {(isAdjust ? TRANSFORM.filter(t => t.prop === 'opacity') : TRANSFORM).map(t => {
            const kf = keyframeAt(layer, t.prop, lt);
            const hasKfs = Boolean(layer.keyframes[t.prop]?.length);
            const v = evalProp(layer, t.prop, lt);
            return (
              <HStack key={t.prop} gap={1} align="end">
                <StackItem size="fill">
                  <NumberInput
                    label={`${t.label}${hasKfs ? ' ◆' : ''}`}
                    size="sm"
                    value={Math.round(v * 1000) / 1000}
                    step={t.step}
                    units={t.units ?? null}
                    min={t.prop === 'opacity' ? 0 : t.prop === 'scale' ? 0 : null}
                    max={t.prop === 'opacity' ? 1 : null}
                    isWheelEnabled
                    onChange={nv => set(l => setPropAt(l, t.prop, nv, lt))}
                  />
                </StackItem>
                <IconButton
                  label={kf ? `Remove ${t.label} keyframe` : `Add ${t.label} keyframe at playhead`}
                  tooltip={kf ? 'Remove keyframe here' : hasKfs ? 'Add keyframe here' : 'Start animating (add keyframe)'}
                  size="sm"
                  variant={kf ? 'primary' : hasKfs ? 'secondary' : 'ghost'}
                  icon={<Icon icon={Diamond} />}
                  onClick={() => set(l => toggleKeyframe(l, t.prop, lt))}
                />
              </HStack>
            );
          })}
          {keyedHere ? (
            <Selector
              label="Ease from this keyframe"
              size="sm"
              value={keyedHere.ease}
              options={EASE_OPTIONS}
              onChange={v => set(l => TRANSFORM.reduce((acc, t) => setKeyframeEase(acc, t.prop, lt, v as EaseName), l))}
            />
          ) : (
            <Text type="supporting" size="xsm" color="secondary">
              ◆ adds a keyframe at the playhead. Once a property has keyframes, dragging the layer on the canvas records new ones automatically.
            </Text>
          )}
        </Section>

        {visibleParams.length > 0 && (
          <Section title="Content">
            {visibleParams.map(spec => (
              <ParamField
                key={spec.key}
                spec={spec}
                value={layer.params[spec.key] ?? spec.default}
                onChange={v => set(l => ({...l, params: {...l.params, [spec.key]: v}}), `param-${spec.key}`)}
              />
            ))}
            <Button label="Reseed randomness" size="sm" variant="ghost" onClick={() => set(l => ({...l, seed: Math.floor(Math.random() * 1e6)}))} />
          </Section>
        )}

        {!isAdjust && (
          <Section title="Animate in / out" defaultOpen={layer.anim.intro !== 'none' || layer.anim.outro !== 'none' || layer.anim.behaviour !== 'none' || preset.kind === 'media'}>
            <HStack gap={2}>
              <StackItem size="fill">
                <Selector label="Intro" size="sm" value={layer.anim.intro} options={INTROS} onChange={v => setAnim({intro: v as IntroType})} />
              </StackItem>
              <NumberInput label="Secs" size="sm" width={72} value={layer.anim.introDur} min={0.05} max={30} step={0.05} onChange={v => setAnim({introDur: v})} />
            </HStack>
            {layer.anim.intro !== 'none' && <Selector label="Intro ease" size="sm" value={layer.anim.introEase} options={EASE_OPTIONS} onChange={v => setAnim({introEase: v as EaseName})} />}
            <HStack gap={2}>
              <StackItem size="fill">
                <Selector label="Outro" size="sm" value={layer.anim.outro} options={INTROS} onChange={v => setAnim({outro: v as IntroType})} />
              </StackItem>
              <NumberInput label="Secs" size="sm" width={72} value={layer.anim.outroDur} min={0.05} max={30} step={0.05} onChange={v => setAnim({outroDur: v})} />
            </HStack>
            {layer.anim.outro !== 'none' && <Selector label="Outro ease" size="sm" value={layer.anim.outroEase} options={EASE_OPTIONS} onChange={v => setAnim({outroEase: v as EaseName})} />}
            <Selector label="Behaviour (while on screen)" size="sm" value={layer.anim.behaviour} options={BEHAVIOURS} onChange={v => setAnim({behaviour: v as BehaviourType})} />
            {layer.anim.behaviour !== 'none' && (
              <HStack gap={2}>
                <NumberInput label="Amount" size="sm" value={layer.anim.behaviourAmount} min={0} max={20} step={0.05} onChange={v => setAnim({behaviourAmount: v})} />
                <NumberInput label="Speed" size="sm" value={layer.anim.behaviourSpeed} min={0} max={20} step={0.05} onChange={v => setAnim({behaviourSpeed: v})} />
              </HStack>
            )}
            <Button label="Clear animation" size="sm" variant="ghost" onClick={() => setAnim({...DEFAULT_ANIM})} />
          </Section>
        )}

        <Section title="Layer style" defaultOpen={false}>
          {!isAdjust && (
            <>
              <Switch label="Soft shadow" size="sm" labelSpacing="spread" value={layer.style.shadow} onChange={v => setStyle({shadow: v})} />
              {layer.style.shadow && (
                <>
                  <ColorField label="Shadow colour" value={layer.style.shadowColor} onChange={v => setStyle({shadowColor: v})} />
                  <HStack gap={2}>
                    <NumberInput label="Blur" size="sm" value={layer.style.shadowBlur} min={0} max={400} onChange={v => setStyle({shadowBlur: v})} />
                    <NumberInput label="Offset Y" size="sm" value={layer.style.shadowY} min={-400} max={400} onChange={v => setStyle({shadowY: v})} />
                  </HStack>
                </>
              )}
              <Switch label="Glow" size="sm" labelSpacing="spread" value={layer.style.glow} onChange={v => setStyle({glow: v})} />
              {layer.style.glow && (
                <HStack gap={2}>
                  <StackItem size="fill">
                    <ColorField label="Glow colour" value={layer.style.glowColor} onChange={v => setStyle({glowColor: v})} />
                  </StackItem>
                  <NumberInput label="Size" size="sm" width={80} value={layer.style.glowSize} min={0} max={400} onChange={v => setStyle({glowSize: v})} />
                </HStack>
              )}
              <Switch label="Floor reflection" size="sm" labelSpacing="spread" value={layer.style.reflection} onChange={v => setStyle({reflection: v})} />
              {layer.style.reflection && <NumberInput label="Reflection strength" size="sm" value={layer.style.reflectionOpacity} min={0} max={1} step={0.01} onChange={v => setStyle({reflectionOpacity: v})} />}
              <Switch label="Motion blur (180° shutter)" size="sm" labelSpacing="spread" value={layer.style.motionBlur} onChange={v => setStyle({motionBlur: v})} />
            </>
          )}
          <Selector label="Blend mode" size="sm" value={layer.style.blend} options={BLENDS} onChange={v => setStyle({blend: v as BlendMode})} />
          <Button label="Reset style" size="sm" variant="ghost" onClick={() => set(l => ({...l, style: {...DEFAULT_STYLE}}))} />
        </Section>
      </VStack>
    </ScrollableArea>
  );
}

function CompSettings({project, update}: {project: Project; update: Update}) {
  const c = project.comp;
  const setComp = (patch: Partial<Project['comp']>) => update(p => ({...p, comp: {...p.comp, ...patch}}), {coalesce: 'comp'});
  const sizeKey = `${c.width}x${c.height}`;
  return (
    <ScrollableArea label="Composition settings" axis="block" height="100%">
      <VStack gap={3} padding={3}>
        <VStack gap={1}>
          <Heading level={3}>Composition</Heading>
          <Text type="supporting" size="xsm" color="secondary">
            Nothing selected. Importing a video sets these to match it, so the export keeps the original resolution and frame rate.
          </Text>
        </VStack>
        <TextInput label="Project name" size="sm" value={project.name} onChange={v => update(p => ({...p, name: v}), {coalesce: 'name'})} />
        <Selector
          label="Frame size"
          size="sm"
          value={COMP_PRESETS.some(o => o.value === sizeKey) ? sizeKey : 'custom'}
          options={[...COMP_PRESETS, {value: 'custom', label: `Custom (${c.width}×${c.height})`}]}
          onChange={v => {
            if (v === 'custom') return;
            const [w, h] = v.split('x').map(Number);
            update(p => rescaleComp(p, w, h));
          }}
        />
        <HStack gap={2}>
          <NumberInput label="Width" size="sm" value={c.width} min={16} max={16384} isIntegerOnly onChange={v => update(p => rescaleComp(p, Math.round(v), p.comp.height))} />
          <NumberInput label="Height" size="sm" value={c.height} min={16} max={16384} isIntegerOnly onChange={v => update(p => rescaleComp(p, p.comp.width, Math.round(v)))} />
        </HStack>
        <HStack gap={2}>
          <StackItem size="fill">
            <Selector label="Frame rate" size="sm" value={FPS.some(f => Number(f.value) === c.fps) ? String(c.fps) : String(c.fps)} options={FPS.some(f => Number(f.value) === c.fps) ? FPS : [...FPS, {value: String(c.fps), label: `${c.fps} fps`}]} onChange={v => setComp({fps: Number(v)})} />
          </StackItem>
          <NumberInput label="Duration (s)" size="sm" width={110} value={c.duration} min={0.5} max={36000} step={0.5} onChange={v => setComp({duration: v})} />
        </HStack>
        <ColorField label="Background" value={c.background} onChange={v => setComp({background: v})} />
        <Switch label="Transparent background (alpha)" size="sm" labelSpacing="spread" value={c.transparent} onChange={v => setComp({transparent: v})} description="Export ProRes 4444 XQ to keep transparency for compositing in another editor." />
        <Divider />
        <Heading level={4}>Shortcuts</Heading>
        <Text type="supporting" size="xsm" color="secondary">
          Space play/pause · , . step frame · Home/End · ⌫ delete · ⌘D duplicate · ⌘Z / ⇧⌘Z undo/redo · arrows nudge (⇧ ×10) · ⌘S save project · drag on canvas to move (⇧ lock axis, ⌥ no snap) · corner handles scale · top handle rotates (⇧ 15°)
        </Text>
      </VStack>
    </ScrollableArea>
  );
}

/** Changing the frame size keeps layers in the same relative place. */
function rescaleComp(p: Project, w: number, h: number): Project {
  const sx = w / p.comp.width, sy = h / p.comp.height;
  const s = Math.min(sx, sy);
  return {
    ...p,
    comp: {...p.comp, width: w, height: h},
    layers: p.layers.map(l => {
      const pr = getPreset(l.type);
      if (pr.fullFrame || pr.kind === 'adjust') return {...l, transform: {...l.transform, x: w / 2, y: h / 2}};
      return {
      ...l,
      transform: {...l.transform, x: l.transform.x * sx, y: l.transform.y * sy, scale: l.transform.scale * s},
      keyframes: {
        ...l.keyframes,
        x: l.keyframes.x?.map(k => ({...k, v: k.v * sx})),
        y: l.keyframes.y?.map(k => ({...k, v: k.v * sy})),
        scale: l.keyframes.scale?.map(k => ({...k, v: k.v * s})),
      },
      };
    }),
  };
}

/** Shot list controls for an auto-edited clip: framing strength and ripple delete. */
function EditControls({layer, lt, set, update}: {layer: Layer; lt: number; set: (fn: (l: Layer) => Layer, key?: string) => void; update: Update}) {
  const edit = layer.edit!;
  const i = segmentIndexAt(edit, Math.max(0, Math.min(lt, layer.duration - 1e-4)));
  const seg = edit[i];
  const tightest = Math.max(...edit.map(s => Math.max(s.zoom, s.zoomEnd ?? 0)));
  return (
    <VStack gap={2}>
      <Divider />
      <Text size="sm" weight="semibold">{`Shot ${i + 1} of ${edit.length}`}</Text>
      <HStack gap={2}>
        <NumberInput label="This shot zoom %" size="sm" value={Math.round(seg.zoom * 100)} min={100} max={250} step={1} onChange={v => set(l => ({...l, edit: l.edit!.map((s, k) => (k === i ? {...s, zoom: Math.max(1, v / 100), zoomEnd: s.zoomEnd != null ? Math.max(1, v / 100) + (s.zoomEnd - s.zoom) : undefined} : s))}), 'shotzoom')} />
        <NumberInput label="All punch-ins ×" size="sm" value={Math.round((tightest - 1) * 100)} min={0} max={100} step={1} onChange={v => set(l => {
          const k = (tightest - 1) > 1e-4 ? (v / 100) / (tightest - 1) : 0;
          return {...l, edit: l.edit!.map(s => ({...s, zoom: 1 + (s.zoom - 1) * k, ...(s.zoomEnd != null ? {zoomEnd: 1 + (s.zoomEnd - 1) * k} : {})}))};
        }, 'allzoom')} />
      </HStack>
      <Button
        label="Remove this shot (ripple)"
        size="sm"
        variant="secondary"
        isDisabled={edit.length < 2}
        onClick={() =>
          update(p => {
            const st = segmentStarts(edit);
            const cutStart = layer.start + st[i], d = st[i + 1] - st[i];
            const nextEdit = edit.filter((_, k) => k !== i);
            const layers = p.layers.map(l => {
              if (l.id === layer.id) return {...l, edit: nextEdit, duration: editDuration(nextEdit)};
              if (l.start >= cutStart + d - 1e-6) return {...l, start: l.start - d};
              if (l.start > cutStart) return {...l, start: cutStart};
              return l;
            });
            const auto = p.auto && {...p.auto, editedDuration: p.auto.editedDuration - d, cuts: Math.max(0, p.auto.cuts - 1)};
            const soundtrack = p.soundtrack && {...p.soundtrack, sfx: p.soundtrack.sfx.filter(e => e.t < cutStart || e.t >= cutStart + d).map(e => (e.t >= cutStart + d ? {...e, t: e.t - d} : e))};
            return {...p, layers, auto, soundtrack, comp: {...p.comp, duration: Math.max(0.5, p.comp.duration - d)}};
          })
        }
      />
    </VStack>
  );
}
