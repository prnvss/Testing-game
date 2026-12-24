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
import {FONTS, type Design, type Look} from '../model';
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

export function LookPanel({design, update}: {design: Design; update: Update}) {
  const l = design.look;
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
          <SelectableCard key={id} label={`${id} look`} padding={3} isSelected={JSON.stringify(look) === JSON.stringify(l)} onChange={() => update(d => ({...d, look: {...look}}))}>
            <VStack gap={2}>
              <Text weight="semibold">{id[0].toUpperCase() + id.slice(1)}</Text>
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
      <Selector label="Body" options={fonts} value={l.body} onChange={body => set({body})} />
      <Switch label="Headings and buttons in capitals" value={l.caps} onChange={caps => set({caps})} />
      <Heading level={4}>Shape</Heading>
      <Slider label="Corner rounding" min={0} max={36} value={l.radius} valueDisplay="text" onChange={(radius: number) => set({radius})} />
      <SegmentedControl label="Button shape" layout="fill" value={l.button} onChange={v => set({button: v as Look['button']})}>
        <SegmentedControlItem value="square" label="Square" />
        <SegmentedControlItem value="soft" label="Soft" />
        <SegmentedControlItem value="pill" label="Pill" />
      </SegmentedControl>
    </VStack>
  );
}
