import {useState} from 'react';
import {ArrowDown, ArrowLeft, ArrowUp, Copy, Eye, EyeOff, GripVertical, Plus, Trash2} from 'lucide-react';
import {Button} from '@astryxdesign/core/Button';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {Divider} from '@astryxdesign/core/Divider';
import {Grid} from '@astryxdesign/core/Grid';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Icon} from '@astryxdesign/core/Icon';
import {List, ListItem} from '@astryxdesign/core/List';
import {Selector} from '@astryxdesign/core/Selector';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Switch} from '@astryxdesign/core/Switch';
import {Heading, Text} from '@astryxdesign/core/Text';
import {uid, type Design, type Section, type Value} from '../model';
import {defOf, FAMILIES, SECTIONS, styleOf} from '../storefront/sections';
import {newSection} from '../templates';
import {ColorField} from './ColorField';
import {FieldInput} from './Fields';
import type {Update} from './useDesign';

interface Props {design: Design; update: Update; selected: string; onSelect: (id: string) => void}

export function SectionPanel({design, update, selected, onSelect}: Props) {
  const [adding, setAdding] = useState(false);
  const [dragged, setDragged] = useState('');
  const section = design.sections.find(s => s.id === selected);
  const patch = (id: string, fn: (s: Section) => Section, key = '') => update(d => ({...d, sections: d.sections.map(s => (s.id === id ? fn(s) : s))}), key);
  const move = (id: string, to: number) => update(d => {
    const from = d.sections.findIndex(s => s.id === id);
    if (from < 0 || to < 0 || to >= d.sections.length || to === from) return d;
    const sections = [...d.sections];
    sections.splice(to, 0, sections.splice(from, 1)[0]);
    return {...d, sections};
  });

  if (section) {
    const def = defOf(section.type)!;
    const at = design.sections.indexOf(section);
    const setProp = (key: string, v: Value) => patch(section.id, s => ({...s, props: {...s.props, [key]: v}}), `${section.id}.${key}`);
    return (
      <VStack gap={4}>
        <HStack><Button label="All sections" variant="ghost" size="sm" icon={<Icon icon={ArrowLeft} size="sm" />} onClick={() => onSelect('')} /></HStack>
        <Heading level={3}>{def.label}</Heading>
        <HStack gap={1}>
          <Button label="Move up" variant="ghost" size="sm" isIconOnly tooltip="Move up" icon={<Icon icon={ArrowUp} size="sm" />} isDisabled={at === 0} onClick={() => move(section.id, at - 1)} />
          <Button label="Move down" variant="ghost" size="sm" isIconOnly tooltip="Move down" icon={<Icon icon={ArrowDown} size="sm" />} isDisabled={at === design.sections.length - 1} onClick={() => move(section.id, at + 1)} />
          <Button label="Duplicate" variant="ghost" size="sm" isIconOnly tooltip="Duplicate" icon={<Icon icon={Copy} size="sm" />} onClick={() => {
            const copy = {...structuredClone(section), id: uid()};
            update(d => ({...d, sections: d.sections.flatMap(s => (s.id === section.id ? [s, copy] : [s]))}));
            onSelect(copy.id);
          }} />
          <Button label={section.hidden ? 'Show' : 'Hide'} variant="ghost" size="sm" isIconOnly tooltip={section.hidden ? 'Show' : 'Hide'} icon={<Icon icon={section.hidden ? EyeOff : Eye} size="sm" />} onClick={() => patch(section.id, s => ({...s, hidden: !s.hidden}))} />
          <Button label="Delete section" variant="ghost" size="sm" isIconOnly tooltip="Delete" icon={<Icon icon={Trash2} size="sm" />} onClick={() => {
            update(d => ({...d, sections: d.sections.filter(s => s.id !== section.id)}));
            onSelect('');
          }} />
        </HStack>
        <Selector
          label="Style"
          description="Your words and images stay when you switch."
          options={def.styles.map(s => ({value: s.id, label: s.label, description: `From ${s.family}`}))}
          value={section.variant}
          onChange={v => patch(section.id, s => ({...s, variant: v}))}
        />
        <Divider />
        {def.fields.filter(f => !f.only || f.only.includes(section.variant)).map(f => (
          <FieldInput key={f.key} field={f} design={design} value={section.props[f.key] ?? def.defaults[f.key]} onChange={v => setProp(f.key, v)} />
        ))}
        <Divider />
        <Switch label="Give this section its own colours" value={!!section.bg} onChange={on => patch(section.id, s => (on ? {...s, bg: design.look.surface, fg: design.look.text} : {...s, bg: undefined, fg: undefined}))} />
        {section.bg && (
          <>
            <ColorField label="Background" value={section.bg} onChange={bg => patch(section.id, s => ({...s, bg}), `${section.id}.bg`)} />
            <ColorField label="Text" value={section.fg ?? design.look.text} onChange={fg => patch(section.id, s => ({...s, fg}), `${section.id}.fg`)} />
          </>
        )}
      </VStack>
    );
  }

  const add = (type: string, variant: string) => {
    const s = newSection(type, variant);
    update(d => {
      const sections = [...d.sections];
      const foot = sections.findIndex(x => x.type === 'footer');
      const at = type === 'announcement' ? 0 : type === 'header' ? sections.findLastIndex(x => x.type === 'announcement') + 1 : foot < 0 ? sections.length : type === 'footer' ? sections.length : foot;
      sections.splice(at, 0, s);
      return {...d, sections};
    });
    setAdding(false);
    onSelect(s.id);
  };

  return (
    <VStack gap={3}>
      <Text type="supporting" color="secondary">Click a section to edit it. Drag to reorder.</Text>
      <List>
        {design.sections.map((s, i) => (
          <ListItem
            key={s.id}
            label={defOf(s.type)?.label ?? s.type}
            description={s.hidden ? 'Hidden' : styleOf(s.type, s.variant)?.label}
            startContent={<Icon icon={GripVertical} size="sm" color="secondary" />}
            onClick={() => onSelect(s.id)}
            draggable
            onDragStart={e => {setDragged(s.id); e.dataTransfer.effectAllowed = 'move';}}
            onDragOver={e => {if (dragged) e.preventDefault();}}
            onDrop={e => {e.preventDefault(); move(dragged, i); setDragged('');}}
            onDragEnd={() => setDragged('')}
          />
        ))}
      </List>
      <Button label="Add section" variant="secondary" icon={<Icon icon={Plus} size="sm" />} onClick={() => setAdding(true)} />
      {adding && <Dialog isOpen onOpenChange={setAdding} width={820} padding={4}>
        <VStack gap={5}>
          <DialogHeader title="Add a section" subtitle="Every style works with every other. Pick what suits, from any family." onOpenChange={setAdding} />
          {SECTIONS.map(d => (
            <VStack key={d.type} gap={2}>
              <Heading level={4}>{d.label}</Heading>
              <Text type="supporting" color="secondary">{d.hint}</Text>
              <Grid columns={{minWidth: 210}} gap={2}>
                {d.styles.map(st => (
                  <ClickableCard key={st.id} label={`Add ${d.label}: ${st.label}`} padding={3} onClick={() => add(d.type, st.id)}>
                    <VStack gap={0.5}><Text weight="semibold">{st.label}</Text><Text type="supporting" color="secondary">{`${st.family}: ${FAMILIES[st.family].toLowerCase()}`}</Text></VStack>
                  </ClickableCard>
                ))}
              </Grid>
            </VStack>
          ))}
        </VStack>
      </Dialog>}
    </VStack>
  );
}
