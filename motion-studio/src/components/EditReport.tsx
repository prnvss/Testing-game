import {useMemo, useState} from 'react';
import {Badge} from '@astryxdesign/core/Badge';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Item} from '@astryxdesign/core/Item';
import {StackItem, VStack} from '@astryxdesign/core/Layout';
import {List} from '@astryxdesign/core/List';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {ScrollableArea} from '@astryxdesign/core/ScrollableArea';
import {Selector} from '@astryxdesign/core/Selector';
import {Text} from '@astryxdesign/core/Text';
import {getStyle} from '../auto/styles';
import {clock} from '../engine/clock';
import type {EditDecision, Project} from '../engine/types';

const KIND_LABEL: Record<EditDecision['kind'], string> = {
  cut: 'Cut', filler: 'Filler', retake: 'Retake', pace: 'Pace', punch: 'Framing', push: 'Push', title: 'Title', chapter: 'Chapter', list: 'List', number: 'Number', emphasis: 'Caption', caption: 'Subtitles', cta: 'CTA', look: 'Look', sound: 'Sound', info: 'Info',
};
const GROUPS: Record<string, EditDecision['kind'][] | null> = {
  all: null,
  cuts: ['cut', 'filler', 'retake', 'pace'],
  framing: ['punch', 'push'],
  graphics: ['title', 'chapter', 'list', 'number', 'emphasis', 'caption', 'cta'],
  finish: ['look', 'sound', 'info'],
};

const tc = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

/** Every Auto Edit decision with the reason for it; click to jump there. */
export function EditReport({project}: {project: Project}) {
  const r = project.auto;
  const [group, setGroup] = useState('all');
  const items = useMemo(() => (r ? r.decisions.filter(d => !GROUPS[group] || GROUPS[group]!.includes(d.kind)) : []), [r, group]);
  if (!r) return <EmptyState isCompact title="No auto edit yet" description="Use Auto Edit in the toolbar: every cut, reframe and graphic it makes is explained here." />;
  const st = getStyle(r.style);
  const cpm = r.cuts / Math.max(0.01, r.editedDuration / 60);
  return (
    <VStack gap={0} height="100%" style={{minHeight: 0}}>
      <VStack gap={2} padding={3}>
        <Text weight="semibold">{st.name}</Text>
        <MetadataList>
          <MetadataListItem label="Length"><Text size="sm">{`${tc(r.sourceDuration)} → ${tc(r.editedDuration)} (−${Math.round((1 - r.editedDuration / Math.max(0.01, r.sourceDuration)) * 100)}%)`}</Text></MetadataListItem>
          <MetadataListItem label="Cuts"><Text size="sm">{`${r.cuts} · ${cpm.toFixed(1)}/min · median shot ${r.medianShot.toFixed(1)} s`}</Text></MetadataListItem>
          <MetadataListItem label="Transcript"><Text size="sm">{r.transcript === 'whisper' ? 'whisper.cpp' : r.transcript === 'subtitles' ? 'Subtitle file' : 'None (no text graphics)'}</Text></MetadataListItem>
        </MetadataList>
        <Selector label="Show" size="sm" value={group} onChange={setGroup} options={[
          {value: 'all', label: `All decisions (${r.decisions.length})`},
          {value: 'cuts', label: 'Cuts & pacing'},
          {value: 'framing', label: 'Framing'},
          {value: 'graphics', label: 'Graphics'},
          {value: 'finish', label: 'Look & sound'},
        ]} />
      </VStack>
      <StackItem size="fill" style={{minHeight: 0}}>
        <ScrollableArea label="Edit decisions" axis="block" height="100%">
          <List density="compact" hasDividers>
            {items.map((d, i) => (
              <Item
                key={i}
                as="li"
                density="compact"
                label={d.label}
                description={`${tc(d.t)} · ${d.reason}`}
                descriptionLines={3}
                endContent={<Badge label={KIND_LABEL[d.kind]} variant={d.kind === 'cut' || d.kind === 'filler' || d.kind === 'retake' ? 'neutral' : 'info'} />}
                onClick={() => clock.set(Math.max(0, d.t - 0.5), false)}
              />
            ))}
          </List>
        </ScrollableArea>
      </StackItem>
    </VStack>
  );
}
