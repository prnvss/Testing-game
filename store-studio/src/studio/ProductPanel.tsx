import {useState} from 'react';
import {ArrowDown, ArrowLeft, ArrowUp, Copy, Plus, RefreshCw, Trash2} from 'lucide-react';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Divider} from '@astryxdesign/core/Divider';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Icon} from '@astryxdesign/core/Icon';
import {List, ListItem} from '@astryxdesign/core/List';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Stack';
import {Switch} from '@astryxdesign/core/Switch';
import {Heading, Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Thumbnail} from '@astryxdesign/core/Thumbnail';
import {useToast} from '@astryxdesign/core/Toast';
import {api, wp} from '../api';
import {imageUrl} from '../media';
import {money, newProduct, uid, type Design, type Product} from '../model';
import {ImageField} from './ImageField';
import type {Update} from './useDesign';

interface Props {design: Design; update: Update; selected: string; onSelect: (id: string) => void}

export function ProductPanel({design, update, selected, onSelect}: Props) {
  const toast = useToast();
  const [options, setOptions] = useState<{id: string; text: string} | null>(null);
  const [dots, setDots] = useState<{id: string; text: string} | null>(null);
  const [progress, setProgress] = useState('');
  const p = design.products.find(x => x.id === selected);
  const patch = (id: string, part: Partial<Product>, key = '') => update(d => ({...d, products: d.products.map(x => (x.id === id ? {...x, ...part} : x))}), key);
  const fail = (e: unknown) => toast({type: 'error', body: e instanceof Error ? e.message : 'Something went wrong.'});

  const importAll = async () => {
    try {
      const found = await api.wooProducts();
      if (!found.length) return void toast({body: 'Your WooCommerce catalogue has no published products yet.'});
      const linked = new Map(design.products.filter(x => x.wooId).map(x => [x.wooId, x]));
      const fresh = found.map(f => {
        const old = linked.get(f.wooId);
        return {...newProduct(), ...f, id: old?.id ?? uid(), brand: old?.brand || f.brand || '', word: old?.word ?? '', badge: old?.badge || f.badge || ''};
      });
      // Linked products are refreshed in place; unlinked ones the owner made stay, samples included.
      const byWoo = new Map(fresh.map(f => [f.wooId, f]));
      update(d => ({...d, products: [...d.products.map(x => byWoo.get(x.wooId) ?? x), ...fresh.filter(f => !linked.has(f.wooId))]}));
      toast({body: `${found.length} WooCommerce products are in your store.`});
    } catch (e) {
      fail(e);
    }
  };
  const push = async (list: Product[]) => {
    let done = 0;
    try {
      for (const x of list) {
        setProgress(`Saving ${done + 1} of ${list.length}`);
        const back = await api.pushProduct({...x, image: x.image.startsWith('media:') ? imageUrl(x.image) : x.image});
        patch(x.id, {wooId: back.wooId, variations: back.variations}, 'woo-push');
        done++;
      }
      toast({body: `${done} ${done === 1 ? 'product is' : 'products are'} saved in WooCommerce.`});
    } catch (e) {
      fail(e);
    } finally {
      setProgress('');
    }
  };

  if (p) {
    const at = design.products.indexOf(p);
    const set = (part: Partial<Product>) => patch(p.id, part, `${p.id}.${Object.keys(part)[0]}`);
    const move = (by: number) => update(d => {
      const products = [...d.products];
      [products[at], products[at + by]] = [products[at + by], products[at]];
      return {...d, products};
    });
    return (
      <VStack gap={4}>
        <HStack><Button label="All products" variant="ghost" size="sm" icon={<Icon icon={ArrowLeft} size="sm" />} onClick={() => onSelect('')} /></HStack>
        <Heading level={3}>{p.name || 'Untitled product'}</Heading>
        <HStack gap={1}>
          <Button label="Move up" variant="ghost" size="sm" isIconOnly tooltip="Move up" icon={<Icon icon={ArrowUp} size="sm" />} isDisabled={at === 0} onClick={() => move(-1)} />
          <Button label="Move down" variant="ghost" size="sm" isIconOnly tooltip="Move down" icon={<Icon icon={ArrowDown} size="sm" />} isDisabled={at === design.products.length - 1} onClick={() => move(1)} />
          <Button label="Duplicate product" variant="ghost" size="sm" isIconOnly tooltip="Duplicate" icon={<Icon icon={Copy} size="sm" />} onClick={() => {
            const copy = {...structuredClone(p), id: uid(), name: `${p.name} copy`, wooId: undefined, variations: undefined};
            update(d => ({...d, products: d.products.flatMap(x => (x.id === p.id ? [x, copy] : [x]))}));
            onSelect(copy.id);
          }} />
          <Button label="Delete product" variant="ghost" size="sm" isIconOnly tooltip="Delete" icon={<Icon icon={Trash2} size="sm" />} onClick={() => {
            update(d => ({...d, products: d.products.filter(x => x.id !== p.id)}));
            onSelect('');
            if (p.wooId) toast({body: 'Removed from this design. It is still in WooCommerce.'});
          }} />
        </HStack>
        {wp?.canEditProducts && (
          <Button label={p.wooId ? 'Update in WooCommerce' : 'Save to WooCommerce'} variant="secondary" isLoading={!!progress} onClick={() => push([p])} />
        )}
        <ImageField label="Photo" value={p.image} onChange={image => set({image})} />
        <TextInput label="Name" value={p.name} onChange={name => set({name})} />
        <HStack gap={2}>
          <StackItem size="fill"><NumberInput label="Price" min={0} step={0.01} value={p.price} onChange={price => set({price})} /></StackItem>
          <StackItem size="fill"><NumberInput label="Was (optional)" min={0} step={0.01} value={p.compareAt || null} hasClear onChange={v => set({compareAt: v ?? 0})} /></StackItem>
        </HStack>
        <TextInput label="Category" value={p.category} onChange={category => set({category})} />
        <TextInput label="Short line" value={p.tagline} onChange={tagline => set({tagline})} />
        <TextArea label="Description" rows={4} value={p.description} onChange={description => set({description})} />
        <TextInput
          label="Options"
          description="Sizes, shades and so on, separated by commas."
          value={options?.id === p.id ? options.text : p.options.join(', ')}
          onBlur={() => setOptions(null)}
          onChange={text => {
            setOptions({id: p.id, text});
            set({options: [...new Set(text.split(',').map(x => x.trim()).filter(Boolean))].slice(0, 20), variations: undefined});
          }}
        />
        <TextInput
          label="Colour dots"
          description="Colour codes separated by commas, such as #0a0a0a, #7c1f34. Shown on some product cards."
          value={dots?.id === p.id ? dots.text : (p.swatches ?? []).join(', ')}
          onBlur={() => setDots(null)}
          onChange={text => {
            setDots({id: p.id, text});
            set({swatches: text.split(',').map(x => x.trim()).filter(x => /^#[0-9a-f]{6}$/i.test(x)).slice(0, 8)});
          }}
        />
        <TextInput label="Brand" value={p.brand} onChange={brand => set({brand})} />
        <TextInput label="Badge" placeholder="New, Low stock…" value={p.badge} onChange={badge => set({badge})} />
        <TextInput label="Big word" description="Shown on big-word cards. Left empty, we pick one from the name." value={p.word} onChange={word => set({word})} />
        <Switch label="Sold out" value={p.soldOut} onChange={soldOut => set({soldOut})} />
      </VStack>
    );
  }

  const unsynced = design.products.filter(x => !x.wooId);
  return (
    <VStack gap={3}>
      <Button label="Add product" variant="secondary" icon={<Icon icon={Plus} size="sm" />} onClick={() => {
        const n = newProduct({category: design.products[0]?.category ?? 'New', brand: design.products[0]?.brand ?? ''});
        update(d => ({...d, products: [n, ...d.products]}));
        onSelect(n.id);
      }} />
      {design.products.length ? (
        <List>
          {design.products.map(x => (
            <ListItem
              key={x.id}
              label={x.name}
              description={`${money(x.price, design.currency)}${x.wooId ? ', in WooCommerce' : ''}${x.soldOut ? ', sold out' : ''}`}
              startContent={<Thumbnail src={imageUrl(x.image) || undefined} alt="" />}
              onClick={() => onSelect(x.id)}
            />
          ))}
        </List>
      ) : <EmptyState isCompact title="No products" description="Add one to fill your product sections." />}
      <Divider />
      <Heading level={4}>WooCommerce</Heading>
      {wp?.woo ? (
        <VStack gap={2}>
          <Button label="Bring in WooCommerce products" variant="secondary" icon={<Icon icon={RefreshCw} size="sm" />} clickAction={importAll} />
          {wp.canEditProducts && unsynced.length > 0 && <Button label={progress || `Save ${unsynced.length} to WooCommerce`} variant="secondary" isDisabled={!!progress} onClick={() => push(unsynced)} />}
          <Text type="supporting" color="secondary">{wp.canEditProducts ? 'Linked products use live prices, stock and your real checkout.' : 'Sign in as a shop manager to save products back to WooCommerce.'}</Text>
        </VStack>
      ) : (
        <Banner status="info" title="Connects inside WordPress" description={wp ? 'Install and activate WooCommerce to link real products and take payments.' : 'Once the plugin is on your site, products sync both ways and checkout is real.'} />
      )}
    </VStack>
  );
}
