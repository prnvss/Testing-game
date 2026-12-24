import {ArrowDown, ArrowUp, Plus, Trash2} from 'lucide-react';
import {Button} from '@astryxdesign/core/Button';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {Divider} from '@astryxdesign/core/Divider';
import {Icon} from '@astryxdesign/core/Icon';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {Selector} from '@astryxdesign/core/Selector';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Switch} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {TextInput} from '@astryxdesign/core/TextInput';
import {categoriesOf, type Design, type Item, type Value} from '../model';
import type {Field} from '../storefront/sections';
import {ColorField} from './ColorField';
import {ImageField} from './ImageField';
import {LinkField} from './LinkField';

interface Props {field: Field; value: Value | undefined; design: Design; onChange: (v: Value) => void}

export function FieldInput({field, value, design, onChange}: Props) {
  const {label, kind} = field;
  const text = typeof value === 'string' ? value : '';
  switch (kind) {
    case 'long': return <TextArea label={label} rows={2} value={text} onChange={onChange} />;
    case 'image': return <ImageField label={label} value={text} onChange={onChange} />;
    case 'link': return <LinkField label={label} value={text} design={design} onChange={onChange} />;
    case 'toggle': return <Switch label={label} value={value !== false} onChange={onChange} />;
    case 'number': return <NumberInput label={label} min={1} max={48} isIntegerOnly value={Number(value) || 8} onChange={onChange} />;
    case 'choice': return <Selector label={label} options={(field.choices ?? []).map(([v, l]) => ({value: v, label: l}))} value={text || field.choices?.[0][0] || ''} onChange={onChange} />;
    case 'category': return <Selector label={label} options={[{value: '*', label: 'Everything'}, ...categoriesOf(design).map(c => ({value: c, label: c}))]} value={text || '*'} onChange={v => onChange(v === '*' ? '' : v)} />;
    case 'color': return <ColorField label={label} value={text} onChange={onChange} />;
    case 'list': return <ListField field={field} value={value} design={design} onChange={onChange} />;
    default: return <TextInput label={label} value={text} onChange={onChange} />;
  }
}

function ListField({field, value, design, onChange}: Props) {
  const rows: Item[] = Array.isArray(value) ? value : [];
  const name = field.itemName ?? 'Item';
  const put = (i: number, key: string, v: Value) => onChange(rows.map((r, n) => (n === i ? {...r, [key]: String(v)} : r)));
  const move = (i: number, by: number) => {
    const next = [...rows];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };
  const add = () => onChange([...rows, Object.fromEntries((field.item ?? []).map(f => [f.key, f.kind === 'link' ? 'shop' : f.kind === 'choice' ? f.choices![0][0] : f.kind === 'text' && /title|label|text/.test(f.key) ? name : rows.at(-1)?.group && f.key === 'group' ? rows.at(-1)!.group : '']))]);
  return (
    <VStack gap={2}>
      <Text type="label">{field.label}</Text>
      {rows.map((row, i) => (
        <VStack key={i} gap={2}>
          <Collapsible trigger={<Text maxLines={1}>{row.title || row.label || row.text || `${name} ${i + 1}`}</Text>}>
            <VStack gap={3} paddingBlock={2}>
              {(field.item ?? []).map(f => <FieldInput key={f.key} field={f} value={row[f.key]} design={design} onChange={v => put(i, f.key, v)} />)}
              <HStack gap={1}>
                <Button label={`Move ${name.toLowerCase()} up`} variant="ghost" size="sm" isIconOnly icon={<Icon icon={ArrowUp} size="sm" />} isDisabled={i === 0} onClick={() => move(i, -1)} />
                <Button label={`Move ${name.toLowerCase()} down`} variant="ghost" size="sm" isIconOnly icon={<Icon icon={ArrowDown} size="sm" />} isDisabled={i === rows.length - 1} onClick={() => move(i, 1)} />
                <Button label={`Remove ${name.toLowerCase()}`} variant="ghost" size="sm" icon={<Icon icon={Trash2} size="sm" />} onClick={() => onChange(rows.filter((_, n) => n !== i))} />
              </HStack>
            </VStack>
          </Collapsible>
          <Divider />
        </VStack>
      ))}
      <HStack><Button label={`Add ${name.toLowerCase()}`} variant="secondary" size="sm" icon={<Icon icon={Plus} size="sm" />} isDisabled={rows.length >= (field.max ?? 12)} onClick={add} /></HStack>
    </VStack>
  );
}
