import {useMemo, useRef, useState} from 'react';
import {Clapperboard, Film, Image as ImageIcon, Layers, Search, Shapes, Sparkles, Type, Upload, PanelsTopLeft, ChartColumn, PenTool, Sun, Wand2, Spline} from 'lucide-react';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Icon} from '@astryxdesign/core/Icon';
import {Item} from '@astryxdesign/core/Item';
import {StackItem, VStack} from '@astryxdesign/core/Layout';
import {List} from '@astryxdesign/core/List';
import {ScrollableArea} from '@astryxdesign/core/ScrollableArea';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import type {MediaAsset} from '../engine/types';
import {PRESETS} from '../presets';
import {CATEGORIES, type Category} from '../presets/types';
import {ASSET_MIME, PRESET_MIME} from './Stage';

const CAT_ICON: Record<Category, typeof Type> = {
  'Studio Styles': Clapperboard,
  'Kinetic Type': Type,
  'UI & Glass': PanelsTopLeft,
  'Morph & Shapes': Shapes,
  Data: ChartColumn,
  'Lines & Vectors': PenTool,
  'Backgrounds & Light': Sun,
  Transitions: Spline,
  Effects: Wand2,
  Media: Film,
};

interface Props {
  assets: MediaAsset[];
  onAdd: (presetId: string) => void;
  onAddAsset: (assetId: string) => void;
  onImport: (files: File[]) => void;
  importing: string | null;
}

export function Library({assets, onAdd, onAddAsset, onImport, importing}: Props) {
  const [tab, setTab] = useState('animations');
  const [q, setQ] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    return CATEGORIES.filter(c => c !== 'Media')
      .map(c => ({
        cat: c,
        items: PRESETS.filter(p => p.category === c && (!s || `${p.name} ${p.description} ${p.techniques} ${p.category}`.toLowerCase().includes(s))),
      }))
      .filter(g => g.items.length);
  }, [q]);

  return (
    <VStack gap={0} height="100%" style={{minHeight: 0}}>
      <TabList value={tab} onChange={setTab} layout="fill" hasDivider size="sm">
        <Tab value="animations" label="Animations" icon={<Icon icon={Sparkles} />} />
        <Tab value="media" label={`Media${assets.length ? ` (${assets.length})` : ''}`} icon={<Icon icon={Layers} />} />
      </TabList>
      <input
        ref={fileRef}
        type="file"
        multiple
        hidden
        accept="video/*,image/*,.svg,.mov,.mxf,.mkv,.mp4,.m4v,.webm,.avi"
        onChange={e => {
          if (e.target.files?.length) onImport([...e.target.files]);
          e.target.value = '';
        }}
      />
      {tab === 'animations' ? (
        <>
          <VStack padding={2} gap={1}>
            <TextInput label="Search animations" isLabelHidden size="sm" placeholder={`Search ${PRESETS.length - 3} animations…`} value={q} onChange={setQ} hasClear startIcon={<Icon icon={Search} />} />
            <Text type="supporting" size="xsm" color="secondary">
              Click to add at the playhead, or drag onto the canvas.
            </Text>
          </VStack>
          <ScrollableArea label="Animation library" axis="block" style={{flex: 1, minHeight: 0}}>
            <VStack gap={2} paddingBlockEnd={4}>
              {groups.map(g => (
                <List
                  key={g.cat}
                  density="compact"
                  header={
                    <Text type="label" size="xsm" color="secondary" weight="semibold">
                      {g.cat.toUpperCase()} · {g.items.length}
                    </Text>
                  }>
                  {g.items.map(p => (
                    <Item
                      key={p.id}
                      as="li"
                      density="compact"
                      label={p.name}
                      description={`${p.description} — ${p.techniques}`}
                      descriptionLines={2}
                      startContent={<Icon icon={CAT_ICON[p.category]} color={p.kind === 'adjust' ? 'warning' : 'accent'} />}
                      endContent={p.kind === 'adjust' ? <Badge label="FX" variant="warning" /> : undefined}
                      onClick={() => onAdd(p.id)}
                      draggable
                      onDragStart={e => {
                        e.dataTransfer.setData(PRESET_MIME, p.id);
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                    />
                  ))}
                </List>
              ))}
              {!groups.length && <EmptyState isCompact title="No matches" description="Try “glass”, “counter”, “wipe” or a technique number like #16." />}
            </VStack>
          </ScrollableArea>
        </>
      ) : (
        <VStack gap={2} padding={2} style={{flex: 1, minHeight: 0}}>
          <Button label="Import media…" variant="primary" icon={<Icon icon={Upload} />} onClick={() => fileRef.current?.click()} isLoading={Boolean(importing)} width="100%" />
          <Text type="supporting" size="xsm" color="secondary">
            {importing ?? 'Video (incl. ProRes / DNxHR / HEVC with the server running), images (PNG keeps transparency) and SVG vectors. You can also drop files on the canvas.'}
          </Text>
          <StackItem size="fill" style={{minHeight: 0}}>
            <ScrollableArea label="Imported media" axis="block" height="100%">
              {assets.length ? (
                <List density="compact" hasDividers>
                  {assets.map(a => (
                    <Item
                      key={a.id}
                      as="li"
                      label={a.name}
                      description={`${a.kind === 'video' ? `${a.width}×${a.height} · ${a.fps} fps · ${a.duration.toFixed(1)}s${a.codec ? ` · ${a.codec}` : ''}` : `${Math.round(a.width)}×${Math.round(a.height)} ${a.kind.toUpperCase()}`}${a.proxied ? ' · proxy preview' : ''}`}
                      startContent={<Icon icon={a.kind === 'video' ? Film : a.kind === 'svg' ? PenTool : ImageIcon} color="accent" />}
                      endContent={a.serverId ? <Badge label="original on server" variant="success" /> : undefined}
                      onClick={() => onAddAsset(a.id)}
                      draggable
                      onDragStart={e => e.dataTransfer.setData(ASSET_MIME, a.id)}
                    />
                  ))}
                </List>
              ) : (
                <EmptyState isCompact icon={<Icon icon={Upload} />} title="No media yet" description="Import your footage to start building motion graphics on top of it." />
              )}
            </ScrollableArea>
          </StackItem>
        </VStack>
      )}
    </VStack>
  );
}
