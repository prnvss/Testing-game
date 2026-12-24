import {Play} from 'lucide-react';
import {Button} from '@astryxdesign/core/Button';
import {Icon} from '@astryxdesign/core/Icon';
import {Divider} from '@astryxdesign/core/Divider';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading, Text} from '@astryxdesign/core/Text';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {SelectableCard} from '@astryxdesign/core/SelectableCard';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Selector} from '@astryxdesign/core/Selector';
import {Slider} from '@astryxdesign/core/Slider';
import {Switch} from '@astryxdesign/core/Switch';
import {TextInput} from '@astryxdesign/core/TextInput';
import {wp} from '../api';
import {FONTS, MOTION, type Design, type Look, type Motion} from '../model';
import {LOOKS} from '../templates';
import {ColorField} from './ColorField';
import type {Update} from './useDesign';

const COLORS: [keyof Look, string][] = [['bg', 'Page'], ['surface', 'Panels'], ['text', 'Text'], ['muted', 'Quiet text'], ['line', 'Lines'], ['accent', 'Buttons'], ['onAccent', 'Button text']];
const chip = (background: string) => ({inlineSize: 'var(--spacing-5)', blockSize: 'var(--spacing-5)', borderRadius: 'var(--radius-full)', border: 'var(--border-width) solid var(--color-border)', background});

function contrast(a: string, b: string) {
  const lum = (h: string) => {
    const [r, g, bl] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

const HOVERS = [['', 'Match the style'], ['none', 'Nothing'], ['zoom', 'Photos zoom in'], ['lift', 'Cards lift'], ['tilt', 'Cards tilt towards the pointer'], ['morph', 'Photos morph into a soft shape'], ['shine', 'A shine sweeps across']];
const INTROS = [['none', 'Straight in'], ['wipe', 'Colour wipe with your name'], ['curtain', 'Curtains open']];

export function LookPanel({design, update, onPlay}: {design: Design; update: Update; onPlay: () => void}) {
  const l = design.look;
  const mo = {...MOTION, ...design.motion};
  const move = (part: Partial<Motion>) => update(d => ({...d, motion: {...MOTION, ...d.motion, ...part}}), `motion.${Object.keys(part)[0]}`);
  const set = (part: Partial<Look>) => update(d => ({...d, look: {...d.look, ...part}}), `look.${Object.keys(part)[0]}`);
  const fonts = Object.entries(FONTS).map(([value, f]) => ({value, label: f.label}));
  const weak = contrast(l.text, l.bg) < 4.5 ? 'Text is hard to read on the page colour.' : contrast(l.onAccent, l.accent) < 4.5 ? 'Button text is hard to read on the button colour.' : '';
  return (
    <VStack gap={4}>
      <TextInput label="Store name" value={design.name} onChange={name => update(d => ({...d, name}), 'name')} />
      {!(wp?.mode === 'theme' && wp.woo) && <Selector label="Currency" options={['AUD', 'NZD', 'USD', 'GBP', 'EUR', 'CAD', 'SGD', 'JPY', 'INR']} value={design.currency} onChange={currency => update(d => ({...d, currency}))} />}
      <Divider />
      <Heading level={4}>Start from a look</Heading>
      <Grid columns={2} gap={2}>
        {Object.entries(LOOKS).map(([id, look]) => (
          <SelectableCard key={id} label={`${id === 'remix' ? 'marlow' : id} look`} padding={3} isSelected={JSON.stringify(look) === JSON.stringify(l)} onChange={() => update(d => ({...d, look: {...look}}))}>
            <VStack gap={2}>
              <Text weight="semibold">{id === 'remix' ? 'Marlow' : id[0].toUpperCase() + id.slice(1)}</Text>
              <HStack gap={1} aria-hidden>{[look.bg, look.surface, look.text, look.accent].map((c, i) => <Text key={i} display="block" style={chip(c)}>{' '}</Text>)}</HStack>
            </VStack>
          </SelectableCard>
        ))}
      </Grid>
      <Heading level={4}>Colours</Heading>
      {COLORS.map(([k, label]) => <ColorField key={k} label={label} value={String(l[k])} onChange={v => set({[k]: v})} />)}
      {weak && <Text type="supporting" color="secondary">{weak}</Text>}
      <Heading level={4}>Type</Heading>
      <Selector label="Headings" options={fonts} value={l.display} onChange={display => set({display})} />
      <Selector label="Heading weight" options={[{value: '', label: 'As the font intends'}, {value: '300', label: 'Light'}, {value: '400', label: 'Regular'}, {value: '500', label: 'Medium'}, {value: '600', label: 'Semibold'}, {value: '700', label: 'Bold'}]} value={l.weight ? String(l.weight) : ''} onChange={v => set({weight: Number(v) || undefined})} />
      <Selector label="Store name" options={[{value: '', label: 'Same as headings'}, ...fonts]} value={l.mark ?? ''} onChange={v => set({mark: v || undefined})} />
      <Selector label="Body" options={fonts} value={l.body} onChange={body => set({body})} />
      <Switch label="Headings and buttons in capitals" value={l.caps} onChange={caps => set({caps})} />
      <Heading level={4}>Shape</Heading>
      <Slider label="Corner rounding" min={0} max={36} value={l.radius} valueDisplay="text" onChange={(radius: number) => set({radius})} />
      <SegmentedControl label="Button shape" layout="fill" value={l.button} onChange={v => set({button: v as Look['button']})}>
        <SegmentedControlItem value="square" label="Square" />
        <SegmentedControlItem value="soft" label="Soft" />
        <SegmentedControlItem value="pill" label="Pill" />
      </SegmentedControl>
      <Heading level={4}>Motion</Heading>
      <SegmentedControl label="How much moves" layout="fill" value={mo.level} onChange={v => move({level: v as Motion['level']})}>
        <SegmentedControlItem value="off" label="None" />
        <SegmentedControlItem value="calm" label="Calm" />
        <SegmentedControlItem value="full" label="Full" />
      </SegmentedControl>
      <Text type="supporting" color="secondary">Calm keeps the entrances and drops the scroll scenes. Visitors who ask their device for less motion always get none.</Text>
      <Selector label="When you point at something" options={HOVERS.map(([value, label]) => ({value, label}))} value={mo.hover} onChange={v => move({hover: v as Motion['hover']})} />
      <Selector label="Opening" options={INTROS.map(([value, label]) => ({value, label}))} value={mo.intro} onChange={v => move({intro: v as Motion['intro']})} />
      <Switch label="Round pointer" value={mo.cursor} onChange={cursor => move({cursor})} />
      <HStack><Button label="Play it as a visitor" variant="secondary" size="sm" icon={<Icon icon={Play} size="sm" />} onClick={onPlay} /></HStack>
    </VStack>
  );
}
