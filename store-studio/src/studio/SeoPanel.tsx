import {Card} from '@astryxdesign/core/Card';
import {Divider} from '@astryxdesign/core/Divider';
import {VStack} from '@astryxdesign/core/Stack';
import {Heading, Text} from '@astryxdesign/core/Text';
import {TextArea} from '@astryxdesign/core/TextArea';
import {TextInput} from '@astryxdesign/core/TextInput';
import {SEO, type Design, type Seo} from '../model';
import {ImageField} from './ImageField';
import type {Update} from './useDesign';

/** People paste the whole tag Google gives them; keep only the code inside it. */
const code = (v: string) => (/content=["']([^"']+)/.exec(v)?.[1] ?? v).trim();

export function SeoPanel({design, update}: {design: Design; update: Update}) {
  const seo = {...SEO, ...design.seo};
  const set = (part: Partial<Seo>) => update(d => ({...d, seo: {...SEO, ...d.seo, ...part}}), `seo.${Object.keys(part)[0]}`);
  const title = seo.title || design.name;
  const about = seo.description || 'Add a description so people know what you sell before they click.';
  const badId = !!seo.analytics && !/^G-[A-Z0-9]{4,}$/.test(seo.analytics);
  return (
    <VStack gap={4}>
      <Heading level={3}>Search and sharing</Heading>
      <Text type="supporting" color="secondary">What Google and shared links show. These go live with your store.</Text>
      <Card padding={3}>
        <VStack gap={1}>
          <Text type="supporting" color="secondary">yourstore.com</Text>
          <Text weight="semibold" maxLines={1}>{title}</Text>
          <Text type="supporting" color="secondary" maxLines={2}>{about}</Text>
        </VStack>
      </Card>
      <TextInput label="Page title" description={`${title.length} of about 60 characters.`} placeholder={design.name} value={seo.title} onChange={v => set({title: v})} />
      <TextArea label="Description" description={`${seo.description.length} of about 155 characters.`} rows={3} value={seo.description} onChange={v => set({description: v})} />
      <ImageField label="Picture for shared links" value={seo.image} onChange={image => set({image})} />
      <Divider />
      <Heading level={4}>Google</Heading>
      <TextInput label="Search Console code" description="Paste the HTML tag Google gives you. We keep the part we need." value={seo.verify} onChange={v => set({verify: code(v)})} />
      <TextInput label="Analytics ID" description={badId ? 'That should look like G-ABC123XYZ.' : 'Starts with G-. Leave empty to add no tracking.'} value={seo.analytics} onChange={v => set({analytics: v.trim().toUpperCase()})} />
    </VStack>
  );
}
