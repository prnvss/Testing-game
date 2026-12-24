import {Selector} from '@astryxdesign/core/Selector';
import {VStack} from '@astryxdesign/core/Stack';
import {TextInput} from '@astryxdesign/core/TextInput';
import {categoriesOf, type Design} from '../model';

export function LinkField({label, value, design, onChange}: {label: string; value: string; design: Design; onChange: (v: string) => void}) {
  const options = [
    {value: 'home', label: 'Home page'},
    {value: 'shop', label: 'All products'},
    ...categoriesOf(design).map(c => ({value: `shop:${c}`, label: `Category: ${c}`})),
    ...design.products.map(p => ({value: `product:${p.id}`, label: `Product: ${p.name}`})),
    {value: 'web', label: 'Web address'},
  ];
  const known = options.some(o => o.value === value && value !== 'web');
  const web = !known && /^(https?:|mailto:|tel:|web$)/.test(value);
  return (
    <VStack gap={2}>
      <Selector label={label} options={options} value={known ? value : web ? 'web' : ''} placeholder="Choose a destination" hasSearch onChange={v => onChange(v === 'web' ? 'https://' : v)} />
      {web && <TextInput label="Web address" isLabelHidden placeholder="https://example.com" value={value} onChange={onChange} />}
    </VStack>
  );
}
