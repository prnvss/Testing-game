import {useEffect, useState} from 'react';
import {AspectRatio} from '@astryxdesign/core/AspectRatio';
import {Banner} from '@astryxdesign/core/Banner';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {Grid} from '@astryxdesign/core/Grid';
import {List, ListItem} from '@astryxdesign/core/List';
import {VStack} from '@astryxdesign/core/Stack';
import {Heading, Text} from '@astryxdesign/core/Text';
import {api, wp, type LibraryTheme} from '../api';
import {GetTheme} from './GetTheme';
import {buildLibraryPack} from './pack';

const picture = (t: LibraryTheme) => new URL(`${t.slug}.jpg`, wp?.library?.url ?? new URL('./library/', document.baseURI)).href;
const credit = (t: LibraryTheme) => `Based on ${t.name} ${t.version} by ${t.by}`;

/** Complete WordPress themes to install as they are. They are edited in WordPress, not here. */
export function Library() {
  const [themes, setThemes] = useState<LibraryTheme[]>(wp?.library?.themes ?? []);
  const [open, setOpen] = useState<LibraryTheme | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (wp) return;
    fetch(new URL('./library/index.json', document.baseURI)).then(r => r.ok ? r.json() : []).then(setThemes).catch(() => {});
  }, []);
  if (!themes.length) return null;
  const close = () => {setOpen(null); setError('');};
  return (
    <VStack gap={6}>
      <VStack gap={2} maxWidth={720}>
        <Heading level={2}>WordPress themes</Heading>
        <Text color="secondary">Complete themes with a starter site and our setup screen. You edit these in WordPress instead of here.</Text>
      </VStack>
      <Grid columns={{minWidth: 320, max: 3}} gap={6}>
        {themes.map(t => (
          <ClickableCard key={t.slug} label={`Get ${t.name}`} padding={0} onClick={() => setOpen(t)}>
            <VStack>
              <AspectRatio ratio={4 / 3}><img src={picture(t)} alt={`${t.name} theme`} style={{objectPosition: 'top'}} /></AspectRatio>
              <VStack gap={1} padding={4}>
                <Heading level={3}>{t.name}</Heading>
                <Text>{t.blurb}</Text>
                <Text type="supporting" color="secondary">{t.suits}</Text>
              </VStack>
            </VStack>
          </ClickableCard>
        ))}
      </Grid>
      {open && (
        <Dialog isOpen onOpenChange={o => {if (!o) close();}} width={560} padding={5}>
          <VStack gap={4}>
            <DialogHeader title={open.name} subtitle={open.blurb} onOpenChange={close} />
            {error && <Banner status="error" title={error} />}
            <List listStyle="disc">
              <ListItem label="Ready to install" />
              <ListItem label="Starter pages and products" />
              <ListItem label="A guided setup screen" />
              <ListItem label="A setup guide with pictures" />
            </List>
            <GetTheme onSave={() => api.pickTheme(open.slug)} build={() => buildLibraryPack(open)} onError={setError} />
            <Text type="supporting" color="secondary">Published by TJ Frames x PS Websites. {credit(open)}, under the GNU General Public License.</Text>
          </VStack>
        </Dialog>
      )}
    </VStack>
  );
}
