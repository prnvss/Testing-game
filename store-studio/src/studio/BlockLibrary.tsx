import {useEffect, useState} from 'react';
import {ArrowLeft} from 'lucide-react';
import {AspectRatio} from '@astryxdesign/core/AspectRatio';
import {Button} from '@astryxdesign/core/Button';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Grid} from '@astryxdesign/core/Grid';
import {Icon} from '@astryxdesign/core/Icon';
import {Selector} from '@astryxdesign/core/Selector';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Heading, Text} from '@astryxdesign/core/Text';
import {appUrl, hasShots, loadShots, type Shots} from '../media';
import {FAMILIES, SECTIONS} from '../storefront/sections';
import {DRAG} from '../storefront/storefront';

interface Props {onAdd: (type: string, variant: string) => void; onClose: () => void}

/** Every block from every style, with a picture. Drag one onto the page, or click to add it. */
export function BlockLibrary({onAdd, onClose}: Props) {
  const [type, setType] = useState('*');
  const [family, setFamily] = useState('*');
  const [shots, setShots] = useState<Shots>();
  useEffect(() => {
    if (hasShots) loadShots().then(setShots, () => setShots({}));
  }, []);
  const shot = (name: string) => {
    if (!hasShots) return appUrl(`previews/blocks/${name}`);
    return shots?.[name] && `data:image/jpeg;base64,${shots[name]}`;
  };
  const groups = SECTIONS
    .filter(d => type === '*' || d.type === type)
    .map(d => ({...d, styles: d.styles.filter(s => !s.old && (family === '*' || s.family === family))}))
    .filter(d => d.styles.length);
  return (
    <VStack gap={4}>
      <HStack><Button label="Back to your page" variant="ghost" size="sm" icon={<Icon icon={ArrowLeft} size="sm" />} onClick={onClose} /></HStack>
      <VStack gap={1}>
        <Heading level={3}>Blocks</Heading>
        <Text type="supporting" color="secondary">Drag a block onto the page, or click to add it. Blocks from different styles mix freely and take on your colours and fonts.</Text>
      </VStack>
      <Selector label="From" options={[{value: '*', label: 'Every style'}, ...Object.entries(FAMILIES).map(([f, about]) => ({value: f, label: f, description: about}))]} value={family} onChange={setFamily} />
      <Selector label="Kind" options={[{value: '*', label: 'Every kind'}, ...SECTIONS.map(d => ({value: d.type, label: d.label}))]} value={type} onChange={setType} />
      {!groups.length && <Text color="secondary">That style has no block of this kind. Try another style.</Text>}
      {groups.map(d => (
        <VStack key={d.type} gap={2}>
          <Heading level={4}>{d.label}</Heading>
          <Grid columns={2} gap={2}>
            {d.styles.map(st => (
              <ClickableCard
                key={st.id}
                label={`Add ${d.label}: ${st.label}`}
                padding={0}
                draggable
                onDragStart={e => {
                  e.dataTransfer.setData(DRAG, `new:${d.type}/${st.id}`);
                  e.dataTransfer.effectAllowed = 'copyMove';
                }}
                onClick={() => onAdd(d.type, st.id)}
              >
                <AspectRatio ratio={3 / 2}><img src={shot(`${d.type}-${st.id}.jpg`)} alt="" loading="lazy" draggable={false} style={{objectFit: 'cover', objectPosition: 'top'}} /></AspectRatio>
                <VStack padding={2}><Text weight="semibold" maxLines={1}>{st.label}</Text><Text type="supporting" color="secondary">{st.family}</Text></VStack>
              </ClickableCard>
            ))}
          </Grid>
        </VStack>
      ))}
    </VStack>
  );
}
